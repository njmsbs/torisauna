// ===== Global State =====
let currentPage = 1;
let currentCategory = 'all';
let totalPages = 1;
const postsPerPage = 9;
let currentFaqCategory = 'all';
let allFaqs = [];

// ===== Form Inactivity Timer =====
let contactFormTimer = null;
let questionFormTimer = null;
const INACTIVITY_TIMEOUT = 60000; // 1분 (60초)

// ===== DOM Elements =====
const blogGrid = document.getElementById('blogGrid');
const loading = document.getElementById('loading');
const emptyState = document.getElementById('emptyState');
const pagination = document.getElementById('pagination');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const pageInfo = document.getElementById('pageInfo');
const categoryBtns = document.querySelectorAll('.category-btn');
const postModal = document.getElementById('postModal');
const modalBody = document.getElementById('modalBody');
const contactForm = document.getElementById('contactForm');

// ===== Initialize =====
document.addEventListener('DOMContentLoaded', () => {
    loadCompanyInfo();
    loadNotices();
    loadProducts();
    loadBlogPosts();
    loadCaseStudies();
    loadResources();
    loadFAQs();
    loadInquiries();
    initEventListeners();
});

// ===== Event Listeners =====
function initEventListeners() {
    // Category filter
    categoryBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            categoryBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCategory = btn.dataset.category;
            currentPage = 1;
            loadBlogPosts();
        });
    });

    // Pagination
    prevBtn.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            loadBlogPosts();
            scrollToSection('blog');
        }
    });

    nextBtn.addEventListener('click', () => {
        if (currentPage < totalPages) {
            currentPage++;
            loadBlogPosts();
            scrollToSection('blog');
        }
    });

    // Contact form
    contactForm.addEventListener('submit', handleContactSubmit);
    
    // Phone number auto-format
    const phoneInput = contactForm.querySelector('input[name="phone"]');
    if (phoneInput) {
        phoneInput.addEventListener('input', formatPhoneNumber);
    }
    
    // 문의 폼 입력 감지
    const contactFormInputs = contactForm.querySelectorAll('input, textarea, select');
    contactFormInputs.forEach(input => {
        input.addEventListener('input', () => resetContactFormTimer());
        input.addEventListener('change', () => resetContactFormTimer());
    });
    
    // Question form
    const questionForm = document.getElementById('question-form');
    if (questionForm) {
        questionForm.addEventListener('submit', handleQuestionSubmit);
        
        // 질문 폼 입력 감지
        const questionFormInputs = questionForm.querySelectorAll('input, textarea, select');
        questionFormInputs.forEach(input => {
            input.addEventListener('input', () => resetQuestionFormTimer());
            input.addEventListener('change', () => resetQuestionFormTimer());
        });
    }

    // Navigation links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = link.getAttribute('href').substring(1);
            document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            scrollToSection(target);
        });
    });

    // Close modal on escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && postModal.classList.contains('active')) {
            closeModal();
        }
    });
}

// ===== Load Blog Posts =====
async function loadBlogPosts() {
    try {
        showLoading(true);
        
        // Build query parameters
        const params = new URLSearchParams({
            page: currentPage,
            limit: postsPerPage,
            sort: '-published_date'
        });

        // Add category filter if not 'all'
        if (currentCategory !== 'all') {
            params.append('search', currentCategory);
        }

        const response = await fetch(`tables/blog_posts?${params.toString()}`);
        
        if (!response.ok) {
            throw new Error('Failed to fetch blog posts');
        }

        const data = await response.json();
        
        // Filter by category if needed (client-side filtering as backup)
        let posts = data.data || [];
        if (currentCategory !== 'all') {
            posts = posts.filter(post => post.category === currentCategory);
        }

        // Calculate total pages
        totalPages = Math.ceil((data.total || posts.length) / postsPerPage);
        
        renderBlogPosts(posts);
        updatePagination();
        
    } catch (error) {
        console.error('Error loading blog posts:', error);
        showError();
    } finally {
        showLoading(false);
    }
}

// ===== Render Blog Posts =====
function renderBlogPosts(posts) {
    if (!posts || posts.length === 0) {
        blogGrid.innerHTML = '';
        emptyState.style.display = 'block';
        pagination.style.display = 'none';
        return;
    }

    emptyState.style.display = 'none';
    pagination.style.display = 'flex';

    blogGrid.innerHTML = posts.map(post => {
        const firstImage = Array.isArray(post.images) && post.images.length > 0 
            ? post.images[0] 
            : (post.image_url || 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=600');
        
        return `
        <article class="blog-card" onclick="openPost('${post.id}')">
            <img src="${firstImage}" 
                 alt="${escapeHtml(post.title)}" 
                 class="blog-card-image"
                 onerror="this.src='https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=600'">
            <div class="blog-card-content">
                <span class="blog-card-category">${escapeHtml(post.category)}</span>
                <h3 class="blog-card-title">${escapeHtml(post.title)}</h3>
                <p class="blog-card-excerpt">${escapeHtml(post.excerpt)}</p>
                <div class="blog-card-meta">
                    <span class="blog-card-author">
                        <i class="fas fa-user"></i> ${escapeHtml(post.author)}
                    </span>
                    <span class="blog-card-date">
                        <i class="fas fa-calendar"></i> ${formatDate(post.published_date)}
                    </span>
                </div>
            </div>
        </article>
        `;
    }).join('');
}

// ===== Open Post Modal =====
async function openPost(postId) {
    try {
        const response = await fetch(`tables/blog_posts/${postId}`);
        
        if (!response.ok) {
            throw new Error('Failed to fetch post');
        }

        const post = await response.json();
        renderPostModal(post);
        postModal.classList.add('active');
        document.body.style.overflow = 'hidden';
        
    } catch (error) {
        console.error('Error loading post:', error);
        alert('포스트를 불러오는데 실패했습니다.');
    }
}

// ===== Render Post Modal =====
function renderPostModal(post) {
    const tagsHtml = post.tags && post.tags.length > 0 
        ? `<div class="modal-tags">
                ${post.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}
           </div>`
        : '';

    // Handle images array
    const images = Array.isArray(post.images) && post.images.length > 0 
        ? post.images 
        : [post.image_url || 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800'];

    // Naver Blog style: Process content with embedded images
    let content = post.content || '';
    
    // Replace [이미지1], [이미지2] etc with actual images
    images.forEach((img, index) => {
        const placeholder = `[이미지${index + 1}]`;
        const imgHtml = `<div class="blog-image-container">
            <img src="${img}" 
                 alt="${escapeHtml(post.title)} 이미지 ${index + 1}" 
                 class="blog-inline-image"
                 onerror="this.src='https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800'">
        </div>`;
        content = content.replace(placeholder, imgHtml);
    });

    modalBody.innerHTML = `
        <div class="modal-header blog-style">
            <span class="modal-category">${escapeHtml(post.category)}</span>
            <h1 class="modal-title">${escapeHtml(post.title)}</h1>
            <div class="modal-meta">
                <span><i class="fas fa-user"></i> ${escapeHtml(post.author)}</span>
                <span><i class="fas fa-calendar"></i> ${formatDate(post.published_date)}</span>
            </div>
        </div>
        <div class="modal-content-text blog-content">
            ${formatContentWithImages(content)}
        </div>
        ${tagsHtml}
    `;
}

// ===== Format Content with Embedded Images (Naver Blog Style) =====
function formatContentWithImages(content) {
    if (!content) return '';
    
    // Split by image containers to preserve them
    const parts = content.split(/(<div class="blog-image-container">.*?<\/div>)/);
    
    return parts.map(part => {
        // If it's an image container, return as is
        if (part.includes('blog-image-container')) {
            return part;
        }
        
        // Check if content contains HTML tags (rich text)
        if (/<[a-z][\s\S]*>/i.test(part)) {
            // Return HTML as is for rich text content
            return part;
        }
        
        // Otherwise, format plain text as paragraphs
        return part
            .split('\n\n')
            .filter(p => p.trim())
            .map(p => `<p>${escapeHtml(p.trim()).replace(/\n/g, '<br>')}</p>`)
            .join('');
    }).join('');
}

// ===== Close Modal =====
function closeModal() {
    postModal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

// ===== Update Pagination =====
function updatePagination() {
    pageInfo.textContent = `${currentPage} / ${totalPages}`;
    prevBtn.disabled = currentPage === 1;
    nextBtn.disabled = currentPage === totalPages;
}

// ===== Loading State =====
function showLoading(show) {
    loading.style.display = show ? 'block' : 'none';
    blogGrid.style.display = show ? 'none' : 'grid';
}

// ===== Error State =====
function showError() {
    blogGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
            <i class="fas fa-exclamation-triangle"></i>
            <p>블로그 포스트를 불러오는데 실패했습니다.</p>
            <button class="btn btn-primary" onclick="loadBlogPosts()">다시 시도</button>
        </div>
    `;
}

// ===== Handle Contact Form =====
async function handleContactSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(contactForm);
    const phone = formData.get('phone');
    const isPublic = formData.get('is_public') === 'true';
    const password = formData.get('password') || '';
    
    // 전화번호 유효성 검사
    const phonePattern = /^[0-9]{2,3}-[0-9]{3,4}-[0-9]{4}$/;
    if (!phonePattern.test(phone)) {
        alert('올바른 전화번호 형식을 입력해주세요.\n예: 010-1234-5678 또는 02-1234-5678');
        return;
    }
    
    // 비공개 글인데 비밀번호가 없으면 오류
    if (!isPublic && !password) {
        alert('비공개 글은 비밀번호를 입력해야 합니다.');
        return;
    }
    
    const inquiryData = {
        name: formData.get('name'),
        phone: formData.get('phone'),
        email: formData.get('email'),
        product: formData.get('product'),
        message: formData.get('message'),
        status: '미확인',
        admin_reply: '',
        is_public: isPublic,
        password: password,
        created_at: Date.now()
    };
    
    try {
        const response = await fetch('tables/inquiries', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(inquiryData)
        });
        
        if (!response.ok) {
            throw new Error('문의 접수에 실패했습니다.');
        }
        
        alert('문의가 성공적으로 접수되었습니다. 빠른 시일 내에 답변드리겠습니다.');
        contactForm.reset();
        togglePasswordField('contact'); // 비밀번호 필드 숨기기
        clearFormTimers(); // 타이머 제거
        loadInquiries(); // 문의 목록 새로고침
        
    } catch (error) {
        console.error('문의 접수 오류:', error);
        alert('문의 접수 중 오류가 발생했습니다. 전화(032-361-0521) 또는 이메일(wecns@naver.com)로 문의해주세요.');
    }
}

// ===== FAQ Board Functions =====
async function loadFAQs() {
    const faqList = document.getElementById('faq-list');
    
    try {
        const response = await fetch('tables/faq?limit=100&sort=-created_at');
        
        if (!response.ok) {
            throw new Error('Q&A 로드 실패');
        }
        
        const result = await response.json();
        // 모든 질문 표시 (공개/비공개 여부는 비밀번호로 제어)
        allFaqs = result.data;
        
        renderFAQBoard();
        
    } catch (error) {
        console.error('Q&A 로드 오류:', error);
        faqList.innerHTML = '<tr><td colspan="6" class="empty-state">Q&A를 불러올 수 없습니다.</td></tr>';
    }
}

function renderFAQBoard() {
    const faqList = document.getElementById('faq-list');
    
    let filteredFaqs = allFaqs;
    if (currentFaqCategory !== 'all') {
        filteredFaqs = allFaqs.filter(faq => faq.category === currentFaqCategory);
    }
    
    if (filteredFaqs.length === 0) {
        faqList.innerHTML = '<tr><td colspan="6" class="empty-state">등록된 질문이 없습니다.</td></tr>';
        return;
    }
    
    faqList.innerHTML = filteredFaqs.map((faq, index) => {
        const num = filteredFaqs.length - index;
        const questionDate = new Date(faq.created_at).toLocaleDateString('ko-KR');
        const statusColor = faq.status === '미답변' ? '#e74c3c' : '#27ae60';
        const isPrivate = !faq.is_public;
        const lockIcon = isPrivate ? '<i class="fas fa-lock" style="color: #e74c3c; margin-right: 0.5rem;"></i>' : '';
        
        return `
            <tr class="board-row ${isPrivate ? 'private-row' : ''}" onclick="viewFaqDetail('${faq.id}', ${isPrivate})">
                <td>${num}</td>
                <td><span class="category-badge">${escapeHtml(faq.category || '기타')}</span></td>
                <td class="text-left">
                    ${lockIcon}${escapeHtml(faq.question)}
                </td>
                <td>${escapeHtml(faq.customer_name || '익명')}</td>
                <td><span class="status-badge" style="background: ${statusColor};">${escapeHtml(faq.status)}</span></td>
                <td>${questionDate}</td>
            </tr>
            <tr id="faq-detail-${faq.id}" class="detail-row" style="display: none;">
                <td colspan="6">
                    <div class="detail-content">
                        <div class="detail-section">
                            <div class="detail-header question-header">
                                <i class="fas fa-question-circle"></i> 질문 내용
                            </div>
                            <div class="detail-body">
                                ${escapeHtml(faq.question)}
                            </div>
                        </div>
                        ${faq.answer ? `
                            <div class="detail-section">
                                <div class="detail-header answer-header">
                                    <i class="fas fa-user-shield"></i> 관리자 답변
                                </div>
                                <div class="detail-body">
                                    ${escapeHtml(faq.answer).replace(/\n/g, '<br>')}
                                </div>
                            </div>
                        ` : `
                            <div class="detail-section no-answer">
                                <i class="fas fa-exclamation-triangle"></i> 아직 답변이 등록되지 않았습니다.
                            </div>
                        `}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function renderFAQs() {
    renderFAQBoard();
}

function renderFAQsOld() {
    const faqList = document.getElementById('faq-list');
    
    let filteredFaqs = allFaqs;
    if (currentFaqCategory !== 'all') {
        filteredFaqs = allFaqs.filter(faq => faq.category === currentFaqCategory);
    }
    
    if (filteredFaqs.length === 0) {
        faqList.innerHTML = '<div class="empty-state">해당 카테고리에 질문이 없습니다.</div>';
        return;
    }
    
    faqList.innerHTML = filteredFaqs.map(faq => {
        const questionDate = new Date(faq.created_at).toLocaleDateString('ko-KR');
        const answerDate = faq.answered_at ? new Date(faq.answered_at).toLocaleDateString('ko-KR') : '';
        
        return `
            <div class="faq-item">
                <div class="faq-question" onclick="toggleFAQ(this)">
                    <div class="faq-question-content">
                        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
                            <span class="faq-category-badge">${escapeHtml(faq.category || '기타')}</span>
                            <span class="faq-status-badge answered">답변완료</span>
                        </div>
                        <h3><i class="fas fa-question-circle" style="color: var(--secondary-color); margin-right: 0.5rem;"></i>${escapeHtml(faq.question)}</h3>
                        <p class="faq-meta">
                            <span>${escapeHtml(faq.customer_name || '익명')}</span> · 
                            <span>${questionDate}</span>
                        </p>
                    </div>
                    <i class="fas fa-chevron-down faq-icon"></i>
                </div>
                <div class="faq-answer">
                    <div class="answer-header">
                        <i class="fas fa-user-shield"></i>
                        <strong>관리자 답변</strong>
                        ${answerDate ? `<span class="answer-date">${answerDate}</span>` : ''}
                    </div>
                    <div class="answer-content">
                        ${faq.answer || '<p>답변 준비 중입니다.</p>'}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function filterFAQ(category) {
    currentFaqCategory = category;
    
    // Update active button
    document.querySelectorAll('.faq-category-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.category === category) {
            btn.classList.add('active');
        }
    });
    
    renderFAQs();
}

function toggleFAQ(element) {
    const faqItem = element.parentElement;
    const isActive = faqItem.classList.contains('active');
    
    // Close all FAQ items
    document.querySelectorAll('.faq-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Open clicked item if it wasn't active
    if (!isActive) {
        faqItem.classList.add('active');
    }
}

function toggleQuestionForm() {
    const formWrapper = document.getElementById('question-form-wrapper');
    const showBtn = document.getElementById('show-question-form-btn');
    
    if (formWrapper.style.display === 'none') {
        formWrapper.style.display = 'block';
        showBtn.style.display = 'none';
        formWrapper.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
        formWrapper.style.display = 'none';
        showBtn.style.display = 'inline-block';
        document.getElementById('question-form').reset();
    }
}

async function handleQuestionSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const customerEmail = formData.get('customer_email');
    const isPublic = formData.get('is_public') === 'true';
    const password = formData.get('password') || '';
    
    // 이메일 유효성 검사
    const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailPattern.test(customerEmail)) {
        alert('올바른 이메일 주소를 입력해주세요.\n예: example@email.com');
        return;
    }
    
    // 비공개 글인데 비밀번호가 없으면 오류
    if (!isPublic && !password) {
        alert('비공개 글은 비밀번호를 입력해야 합니다.');
        return;
    }
    
    const questionData = {
        customer_name: formData.get('customer_name'),
        customer_email: formData.get('customer_email'),
        category: formData.get('category'),
        question: formData.get('question'),
        answer: '',
        status: '미답변',
        is_public: isPublic,
        password: password,
        is_published: true,  // 질문 등록 시 바로 공개
        views: 0,
        created_at: Date.now(),
        answered_at: null
    };
    
    try {
        const response = await fetch('tables/faq', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(questionData)
        });
        
        if (!response.ok) {
            throw new Error('질문 등록에 실패했습니다.');
        }
        
        alert('질문이 성공적으로 등록되었습니다.\n관리자가 확인 후 답변을 드리겠습니다.');
        e.target.reset();
        toggleQuestionForm();
        togglePasswordField('faq'); // 비밀번호 필드 숨기기
        loadFAQs(); // FAQ 목록 새로고침
        
    } catch (error) {
        console.error('질문 등록 오류:', error);
        alert('질문 등록 중 오류가 발생했습니다. 다시 시도해주세요.');
    }
}

// ===== Form Inactivity Management =====
function resetContactFormTimer() {
    // 기존 타이머 제거
    if (contactFormTimer) {
        clearTimeout(contactFormTimer);
    }
    
    // 새 타이머 시작
    contactFormTimer = setTimeout(() => {
        const contactForm = document.getElementById('contactForm');
        if (contactForm) {
            const hasContent = Array.from(contactForm.elements).some(element => {
                if (element.type === 'radio' || element.type === 'submit' || element.type === 'button') {
                    return false;
                }
                return element.value && element.value.trim() !== '';
            });
            
            if (hasContent) {
                if (confirm('1분간 입력이 없어 작성 중인 내용이 초기화됩니다.\n계속 작성하시겠습니까?')) {
                    // 계속 작성하기 선택
                    resetContactFormTimer();
                } else {
                    // 폼 초기화
                    contactForm.reset();
                    togglePasswordField('contact');
                    alert('작성 내용이 초기화되었습니다.');
                }
            }
        }
        contactFormTimer = null;
    }, INACTIVITY_TIMEOUT);
}

function resetQuestionFormTimer() {
    // 기존 타이머 제거
    if (questionFormTimer) {
        clearTimeout(questionFormTimer);
    }
    
    // 새 타이머 시작
    questionFormTimer = setTimeout(() => {
        const questionForm = document.getElementById('question-form');
        if (questionForm) {
            const hasContent = Array.from(questionForm.elements).some(element => {
                if (element.type === 'radio' || element.type === 'submit' || element.type === 'button') {
                    return false;
                }
                return element.value && element.value.trim() !== '';
            });
            
            if (hasContent) {
                if (confirm('1분간 입력이 없어 작성 중인 내용이 초기화됩니다.\n계속 작성하시겠습니까?')) {
                    // 계속 작성하기 선택
                    resetQuestionFormTimer();
                } else {
                    // 폼 초기화
                    questionForm.reset();
                    togglePasswordField('faq');
                    alert('작성 내용이 초기화되었습니다.');
                }
            }
        }
        questionFormTimer = null;
    }, INACTIVITY_TIMEOUT);
}

function clearFormTimers() {
    if (contactFormTimer) {
        clearTimeout(contactFormTimer);
        contactFormTimer = null;
    }
    if (questionFormTimer) {
        clearTimeout(questionFormTimer);
        questionFormTimer = null;
    }
}

// ===== Phone Number Auto-Format =====
function formatPhoneNumber(e) {
    let value = e.target.value.replace(/[^0-9]/g, ''); // 숫자만 남기기
    let formatted = '';
    
    if (value.length <= 3) {
        formatted = value;
    } else if (value.length <= 7) {
        // 010-1234 또는 02-123
        if (value.startsWith('02')) {
            formatted = value.substring(0, 2) + '-' + value.substring(2);
        } else {
            formatted = value.substring(0, 3) + '-' + value.substring(3);
        }
    } else if (value.length <= 11) {
        // 010-1234-5678 또는 02-1234-5678
        if (value.startsWith('02')) {
            formatted = value.substring(0, 2) + '-' + value.substring(2, 6) + '-' + value.substring(6);
        } else {
            formatted = value.substring(0, 3) + '-' + value.substring(3, 7) + '-' + value.substring(7);
        }
    } else {
        // 최대 길이 제한
        value = value.substring(0, 11);
        if (value.startsWith('02')) {
            formatted = value.substring(0, 2) + '-' + value.substring(2, 6) + '-' + value.substring(6);
        } else {
            formatted = value.substring(0, 3) + '-' + value.substring(3, 7) + '-' + value.substring(7);
        }
    }
    
    e.target.value = formatted;
}

// ===== Password Field Toggle =====
function togglePasswordField(formType) {
    const passwordGroup = document.getElementById(formType + '-password-group');
    const isPublicRadio = document.querySelector(`input[name="is_public"][value="false"]:checked`);
    
    if (passwordGroup) {
        if (isPublicRadio) {
            passwordGroup.style.display = 'block';
            const passwordInput = passwordGroup.querySelector('input[type="password"]');
            if (passwordInput) {
                passwordInput.required = true;
            }
        } else {
            passwordGroup.style.display = 'none';
            const passwordInput = passwordGroup.querySelector('input[type="password"]');
            if (passwordInput) {
                passwordInput.required = false;
                passwordInput.value = '';
            }
        }
    }
}

// ===== Utility Functions =====
function scrollToSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
        const headerHeight = document.querySelector('.header').offsetHeight;
        const targetPosition = section.offsetTop - headerHeight;
        window.scrollTo({
            top: targetPosition,
            behavior: 'smooth'
        });
    }
}

function formatDate(timestamp) {
    if (!timestamp) return '날짜 없음';
    
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}.${month}.${day}`;
}

function formatContent(content) {
    if (!content) return '';
    
    // Check if content contains HTML tags (rich text)
    if (/<[a-z][\s\S]*>/i.test(content)) {
        // Return HTML as is for rich text content
        return content;
    }
    
    // Convert plain text line breaks to paragraphs
    return content
        .split('\n\n')
        .filter(p => p.trim())
        .map(p => `<p>${escapeHtml(p.trim()).replace(/\n/g, '<br>')}</p>`)
        .join('');
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ===== Company Info Functions =====
async function loadCompanyInfo() {
    try {
        const response = await fetch('tables/company_info?limit=1');
        
        if (!response.ok) {
            throw new Error('회사정보 로드 실패');
        }
        
        const result = await response.json();
        const companyInfo = result.data[0];
        
        if (!companyInfo) {
            console.warn('회사정보가 없습니다.');
            return;
        }
        
        // 대표자 인사말 렌더링
        renderCEOMessage(companyInfo);
        
        // 오시는 길 렌더링
        renderLocations(companyInfo);
        
    } catch (error) {
        console.error('회사정보 로드 오류:', error);
    }
}

function renderCEOMessage(companyInfo) {
    const container = document.getElementById('ceo-message-container');
    
    if (!container) return;
    
    let html = '<div class="ceo-message-content">';
    
    // CEO 이미지가 있으면 추가
    if (companyInfo.ceo_image) {
        html = '<div class="ceo-image-wrapper"><img src="' + companyInfo.ceo_image + '" alt="대표자" class="ceo-image"></div>' + html;
    }
    
    // CEO 메시지
    html += companyInfo.ceo_message || '<p>대표자 인사말을 준비 중입니다.</p>';
    html += '</div>';
    
    container.innerHTML = html;
}

function renderLocations(companyInfo) {
    // 사무실 주소
    const officeAddressEl = document.getElementById('office-address');
    if (officeAddressEl && companyInfo.office_address) {
        officeAddressEl.innerHTML = `
            <i class="fas fa-map-marker-alt"></i>
            <span>${escapeHtml(companyInfo.office_address)}</span>
        `;
    }
    
    // 사무실 이미지
    const officeImagesEl = document.getElementById('office-images');
    if (officeImagesEl) {
        if (companyInfo.office_images && companyInfo.office_images.length > 0) {
            officeImagesEl.innerHTML = companyInfo.office_images.map(imageUrl => `
                <div class="location-image">
                    <img src="${imageUrl}" alt="본사 사무실" onclick="openImageModal('${imageUrl}')">
                </div>
            `).join('');
        } else {
            officeImagesEl.innerHTML = '<div class="no-images">등록된 이미지가 없습니다.</div>';
        }
    }
    
    // 공장 주소
    const factoryAddressEl = document.getElementById('factory-address');
    if (factoryAddressEl && companyInfo.factory_address) {
        factoryAddressEl.innerHTML = `
            <i class="fas fa-map-marker-alt"></i>
            <span>${escapeHtml(companyInfo.factory_address)}</span>
        `;
    }
    
    // 공장 이미지
    const factoryImagesEl = document.getElementById('factory-images');
    if (factoryImagesEl) {
        if (companyInfo.factory_images && companyInfo.factory_images.length > 0) {
            factoryImagesEl.innerHTML = companyInfo.factory_images.map(imageUrl => `
                <div class="location-image">
                    <img src="${imageUrl}" alt="공장" onclick="openImageModal('${imageUrl}')">
                </div>
            `).join('');
        } else {
            factoryImagesEl.innerHTML = '<div class="no-images">등록된 이미지가 없습니다.</div>';
        }
    }
}

function openImageModal(imageUrl) {
    // 간단한 이미지 모달
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.9);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        cursor: pointer;
    `;
    
    const img = document.createElement('img');
    img.src = imageUrl;
    img.style.cssText = 'max-width: 90%; max-height: 90%; border-radius: 8px;';
    
    modal.appendChild(img);
    modal.onclick = () => modal.remove();
    document.body.appendChild(modal);
}

// ===== Notice Board Functions =====
async function loadNotices() {
    const noticesList = document.getElementById('notices-list');
    
    if (!noticesList) return;
    
    try {
        const response = await fetch('tables/notices?limit=100&sort=-is_pinned,-created_at');
        
        if (!response.ok) {
            throw new Error('공지사항 로드 실패');
        }
        
        const result = await response.json();
        const notices = result.data;
        
        if (notices.length === 0) {
            noticesList.innerHTML = '<tr><td colspan="4" class="empty-state">등록된 공지사항이 없습니다.</td></tr>';
            return;
        }
        
        noticesList.innerHTML = notices.map((notice, index) => {
            const num = notices.length - index;
            const noticeDate = new Date(notice.created_at).toLocaleDateString('ko-KR');
            const pinIcon = notice.is_pinned ? '<i class="fas fa-thumbtack" style="color: #e74c3c; margin-right: 0.5rem;"></i>' : '';
            
            return `
                <tr class="board-row ${notice.is_pinned ? 'pinned-row' : ''}" onclick="openNoticeModal('${notice.id}')">
                    <td>${notice.is_pinned ? '<i class="fas fa-star" style="color: #f39c12;"></i>' : num}</td>
                    <td class="text-left">
                        ${pinIcon}${escapeHtml(notice.title)}
                    </td>
                    <td>${notice.views || 0}</td>
                    <td>${noticeDate}</td>
                </tr>
            `;
        }).join('');
        
    } catch (error) {
        console.error('공지사항 로드 오류:', error);
        noticesList.innerHTML = '<tr><td colspan="4" class="empty-state">공지사항을 불러올 수 없습니다.</td></tr>';
    }
}

async function openNoticeModal(noticeId) {
    try {
        // 조회수 증가
        await fetch(`tables/notices/${noticeId}`, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                views: await getNoticeViews(noticeId) + 1
            })
        });
        
        // 공지사항 데이터 가져오기
        const response = await fetch(`tables/notices/${noticeId}`);
        const notice = await response.json();
        
        // 모달에 내용 표시
        const modal = document.getElementById('notice-modal');
        const modalTitle = document.getElementById('notice-modal-title');
        const modalContent = document.getElementById('notice-modal-content');
        
        modalTitle.textContent = notice.title;
        
        let contentHtml = `
            <div class="notice-meta">
                <span><i class="fas fa-calendar-alt"></i> ${new Date(notice.created_at).toLocaleDateString('ko-KR')}</span>
                <span><i class="fas fa-eye"></i> 조회수: ${notice.views || 0}</span>
            </div>
            <div class="notice-content-body">
                ${notice.content || ''}
            </div>
        `;
        
        // 이미지 추가
        if (notice.images && notice.images.length > 0) {
            contentHtml += '<div class="notice-images">';
            notice.images.forEach(imageUrl => {
                if (imageUrl.trim()) {
                    contentHtml += `<img src="${imageUrl}" alt="공지사항 이미지" class="notice-image">`;
                }
            });
            contentHtml += '</div>';
        }
        
        // 동영상 추가
        if (notice.videos && notice.videos.length > 0) {
            contentHtml += '<div class="notice-videos">';
            notice.videos.forEach(videoUrl => {
                if (videoUrl.trim()) {
                    if (videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be')) {
                        // YouTube 임베드
                        let embedUrl = videoUrl;
                        if (videoUrl.includes('watch?v=')) {
                            embedUrl = videoUrl.replace('watch?v=', 'embed/');
                        } else if (videoUrl.includes('youtu.be/')) {
                            embedUrl = videoUrl.replace('youtu.be/', 'youtube.com/embed/');
                        }
                        contentHtml += `<iframe src="${embedUrl}" class="notice-video" frameborder="0" allowfullscreen></iframe>`;
                    } else {
                        // 직접 비디오
                        contentHtml += `<video controls playsinline webkit-playsinline class="notice-video"><source src="${videoUrl}" type="video/mp4"></video>`;
                    }
                }
            });
            contentHtml += '</div>';
        }
        
        modalContent.innerHTML = contentHtml;
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
        
        // 목록 새로고침 (조회수 업데이트)
        loadNotices();
        
    } catch (error) {
        console.error('공지사항 상세보기 오류:', error);
        alert('공지사항을 불러올 수 없습니다.');
    }
}

async function getNoticeViews(noticeId) {
    try {
        const response = await fetch(`tables/notices/${noticeId}`);
        const notice = await response.json();
        return notice.views || 0;
    } catch {
        return 0;
    }
}

function closeNoticeModal() {
    const modal = document.getElementById('notice-modal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

// ===== Inquiry Board Functions =====
async function loadInquiries() {
    const inquiryList = document.getElementById('inquiry-list');
    
    if (!inquiryList) return; // 페이지에 요소가 없으면 리턴
    
    try {
        const response = await fetch('tables/inquiries?limit=100&sort=-created_at');
        
        if (!response.ok) {
            throw new Error('문의 로드 실패');
        }
        
        const result = await response.json();
        const inquiries = result.data;
        
        if (inquiries.length === 0) {
            inquiryList.innerHTML = '<tr><td colspan="6" class="empty-state">등록된 문의가 없습니다.</td></tr>';
            return;
        }
        
        inquiryList.innerHTML = inquiries.map((inquiry, index) => {
            const num = inquiries.length - index;
            const inquiryDate = new Date(inquiry.created_at).toLocaleDateString('ko-KR');
            const statusColor = inquiry.status === '미확인' ? '#e74c3c' : 
                               inquiry.status === '확인완료' ? '#f39c12' : '#27ae60';
            const isPrivate = !inquiry.is_public;
            const lockIcon = isPrivate ? '<i class="fas fa-lock" style="color: #e74c3c; margin-right: 0.5rem;"></i>' : '';
            
            return `
                <tr class="board-row ${isPrivate ? 'private-row' : ''}" onclick="viewInquiryDetail('${inquiry.id}', ${isPrivate})">
                    <td>${num}</td>
                    <td><span class="category-badge">${escapeHtml(inquiry.product || '일반')}</span></td>
                    <td class="text-left">
                        ${lockIcon}${escapeHtml(inquiry.name)}님의 문의
                    </td>
                    <td>${escapeHtml(inquiry.name)}</td>
                    <td><span class="status-badge" style="background: ${statusColor};">${escapeHtml(inquiry.status)}</span></td>
                    <td>${inquiryDate}</td>
                </tr>
                <tr id="inquiry-detail-${inquiry.id}" class="detail-row" style="display: none;">
                    <td colspan="6">
                        <div class="detail-content">
                            <div class="detail-section">
                                <div class="detail-header question-header">
                                    <i class="fas fa-question-circle"></i> 문의 내용
                                </div>
                                <div class="detail-body">
                                    ${escapeHtml(inquiry.message).replace(/\n/g, '<br>')}
                                </div>
                            </div>
                            ${inquiry.admin_reply ? `
                                <div class="detail-section">
                                    <div class="detail-header answer-header">
                                        <i class="fas fa-user-shield"></i> 관리자 답변
                                    </div>
                                    <div class="detail-body">
                                        ${escapeHtml(inquiry.admin_reply).replace(/\n/g, '<br>')}
                                    </div>
                                </div>
                            ` : `
                                <div class="detail-section no-answer">
                                    <i class="fas fa-exclamation-triangle"></i> 아직 답변이 등록되지 않았습니다.
                                </div>
                            `}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
        
    } catch (error) {
        console.error('문의 로드 오류:', error);
        inquiryList.innerHTML = '<tr><td colspan="6" class="empty-state">문의를 불러올 수 없습니다.</td></tr>';
    }
}

// ===== View Detail Functions =====
function viewFaqDetail(faqId, isPrivate) {
    const detailRow = document.getElementById('faq-detail-' + faqId);
    const isCurrentlyVisible = detailRow && detailRow.style.display === 'table-row';
    
    // 이미 열려있으면 비밀번호 없이 바로 닫기
    if (isCurrentlyVisible) {
        detailRow.style.display = 'none';
        return;
    }
    
    // 닫혀있는 경우에만 비밀번호 체크
    if (isPrivate) {
        showPasswordModal('faq', faqId);
    } else {
        toggleFaqDetail(faqId);
    }
}

function viewInquiryDetail(inquiryId, isPrivate) {
    const detailRow = document.getElementById('inquiry-detail-' + inquiryId);
    const isCurrentlyVisible = detailRow && detailRow.style.display === 'table-row';
    
    // 이미 열려있으면 비밀번호 없이 바로 닫기
    if (isCurrentlyVisible) {
        detailRow.style.display = 'none';
        return;
    }
    
    // 닫혀있는 경우에만 비밀번호 체크
    if (isPrivate) {
        showPasswordModal('inquiry', inquiryId);
    } else {
        toggleInquiryDetail(inquiryId);
    }
}

function toggleFaqDetail(faqId) {
    const detailRow = document.getElementById('faq-detail-' + faqId);
    if (detailRow) {
        const isCurrentlyVisible = detailRow.style.display === 'table-row';
        
        // Close all detail rows
        document.querySelectorAll('.detail-row').forEach(row => {
            row.style.display = 'none';
        });
        
        // If it was hidden, show it; if it was visible, keep it closed
        if (!isCurrentlyVisible) {
            detailRow.style.display = 'table-row';
        }
    }
}

function toggleInquiryDetail(inquiryId) {
    const detailRow = document.getElementById('inquiry-detail-' + inquiryId);
    if (detailRow) {
        const isCurrentlyVisible = detailRow.style.display === 'table-row';
        
        // Close all detail rows
        document.querySelectorAll('.detail-row').forEach(row => {
            row.style.display = 'none';
        });
        
        // If it was hidden, show it; if it was visible, keep it closed
        if (!isCurrentlyVisible) {
            detailRow.style.display = 'table-row';
        }
    }
}

// ===== Password Modal =====
function showPasswordModal(type, itemId) {
    const modal = document.createElement('div');
    modal.className = 'password-modal';
    modal.innerHTML = `
        <div class="password-modal-content">
            <h3><i class="fas fa-lock"></i> 비밀글 확인</h3>
            <p>이 글은 비공개 글입니다.<br>비밀번호를 입력해주세요.</p>
            <input type="password" id="password-input" placeholder="비밀번호 입력" autofocus>
            <div class="password-modal-buttons">
                <button class="btn-confirm" onclick="checkPassword('${type}', '${itemId}')">확인</button>
                <button class="btn-cancel" onclick="closePasswordModal()">취소</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Enter키로 확인
    document.getElementById('password-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            checkPassword(type, itemId);
        }
    });
    
    // 모달 외부 클릭시 닫기
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closePasswordModal();
        }
    });
}

function closePasswordModal() {
    const modal = document.querySelector('.password-modal');
    if (modal) {
        modal.remove();
    }
}

async function checkPassword(type, itemId) {
    const passwordInput = document.getElementById('password-input');
    const password = passwordInput.value;
    
    if (!password) {
        alert('비밀번호를 입력해주세요.');
        return;
    }
    
    try {
        const tableName = type === 'faq' ? 'faq' : 'inquiries';
        const response = await fetch(`tables/${tableName}/${itemId}`);
        
        if (!response.ok) {
            throw new Error('데이터 로드 실패');
        }
        
        const item = await response.json();
        
        if (item.password === password) {
            closePasswordModal();
            if (type === 'faq') {
                toggleFaqDetail(itemId);
            } else {
                toggleInquiryDetail(itemId);
            }
        } else {
            alert('비밀번호가 일치하지 않습니다.');
            passwordInput.value = '';
            passwordInput.focus();
        }
        
    } catch (error) {
        console.error('비밀번호 확인 오류:', error);
        alert('오류가 발생했습니다. 다시 시도해주세요.');
    }
}

// ===== Smooth Scroll for All Links =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = this.getAttribute('href').substring(1);
        if (target) {
            scrollToSection(target);
        }
    });
});

// ===== Header Scroll Effect =====
let lastScroll = 0;
const header = document.querySelector('.header');

window.addEventListener('scroll', () => {
    const currentScroll = window.pageYOffset;
    
    if (currentScroll > 100) {
        header.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.1)';
    } else {
        header.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.1)';
    }
    
    lastScroll = currentScroll;
});

// ===== Mobile Menu Toggle (for future enhancement) =====
const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', () => {
        // This can be enhanced to show a mobile menu
        alert('모바일 메뉴 기능은 추후 추가될 예정입니다.');
    });
}

// ===== Image Slider (for products, cases, and modal) =====
function changeSlide(sliderId, direction) {
    const slider = document.querySelector(`[data-slider="${sliderId}"]`);
    if (!slider) return;
    
    // Support multiple image class names
    const images = slider.querySelectorAll('.product-image, .case-image, .modal-image');
    const dots = slider.querySelectorAll('.dot');
    let currentIndex = 0;
    
    // Find current active image
    images.forEach((img, index) => {
        if (img.classList.contains('active')) {
            currentIndex = index;
        }
    });
    
    // Remove active class
    images[currentIndex].classList.remove('active');
    if (dots.length > 0) dots[currentIndex].classList.remove('active');
    
    // Calculate new index
    currentIndex = currentIndex + direction;
    if (currentIndex >= images.length) currentIndex = 0;
    if (currentIndex < 0) currentIndex = images.length - 1;
    
    // Add active class to new image
    images[currentIndex].classList.add('active');
    if (dots.length > 0) dots[currentIndex].classList.add('active');
}

function goToSlide(sliderId, index) {
    const slider = document.querySelector(`[data-slider="${sliderId}"]`);
    if (!slider) return;
    
    // Support multiple image class names
    const images = slider.querySelectorAll('.product-image, .case-image, .modal-image');
    const dots = slider.querySelectorAll('.dot');
    
    // Remove all active classes
    images.forEach(img => img.classList.remove('active'));
    dots.forEach(dot => dot.classList.remove('active'));
    
    // Add active class to selected image
    images[index].classList.add('active');
    dots[index].classList.add('active');
}

// ===== Load Case Studies =====
async function loadCaseStudies() {
    try {
        const response = await fetch('tables/case_studies?limit=100&sort=-published_date');
        
        if (!response.ok) {
            console.error('Failed to fetch case studies');
            return;
        }

        const data = await response.json();
        const cases = data.data || [];
        
        if (cases.length === 0) {
            console.log('No case studies found');
            return;
        }

        renderCaseStudies(cases);
        
    } catch (error) {
        console.error('Error loading case studies:', error);
    }
}

// ===== Render Case Studies =====
function renderCaseStudies(cases) {
    const casesContainer = document.getElementById('cases');
    if (!casesContainer) return;

    // Find the cases grid container
    let casesGrid = casesContainer.querySelector('.cases-grid');
    if (!casesGrid) {
        console.log('Cases grid not found');
        return;
    }

    // Keep existing hardcoded cases and append dynamic ones
    const existingCards = casesGrid.querySelectorAll('.case-card');
    const dynamicHTML = cases.map((caseStudy, caseIndex) => {
        const images = Array.isArray(caseStudy.images) && caseStudy.images.length > 0 
            ? caseStudy.images 
            : ['https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800'];

        const sliderId = `case-dynamic-${caseIndex + 1}`;

        return `
            <div class="case-card">
                <div class="case-image-slider" data-slider="${sliderId}">
                    ${images.map((img, imgIndex) => `
                        <div class="case-image ${imgIndex === 0 ? 'active' : ''}">
                            <img src="${img}" alt="${escapeHtml(caseStudy.title)} ${imgIndex + 1}">
                        </div>
                    `).join('')}
                    <button class="slider-btn prev" onclick="changeSlide('${sliderId}', -1)">
                        <i class="fas fa-chevron-left"></i>
                    </button>
                    <button class="slider-btn next" onclick="changeSlide('${sliderId}', 1)">
                        <i class="fas fa-chevron-right"></i>
                    </button>
                    <div class="slider-dots">
                        ${images.map((_, imgIndex) => `
                            <span class="dot ${imgIndex === 0 ? 'active' : ''}" onclick="goToSlide('${sliderId}', ${imgIndex})"></span>
                        `).join('')}
                    </div>
                </div>
                <div class="case-content">
                    <div class="case-header">
                        <span class="case-badge">${escapeHtml(caseStudy.product_type)}</span>
                        <h3 class="case-title">${escapeHtml(caseStudy.title)}</h3>
                    </div>
                    <p class="case-location"><i class="fas fa-map-marker-alt"></i> ${escapeHtml(caseStudy.location)}</p>
                    <div class="case-desc">${formatContent(caseStudy.description || '')}</div>
                    <div class="case-meta">
                        <span><i class="fas fa-calendar"></i> ${escapeHtml(caseStudy.install_date)}</span>
                        <span><i class="fas fa-clock"></i> 시공기간: ${escapeHtml(caseStudy.install_duration)}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    // Append dynamic cases to existing ones
    if (dynamicHTML) {
        casesGrid.insertAdjacentHTML('beforeend', dynamicHTML);
    }
}

// ===== Load Products =====
async function loadProducts() {
    try {
        const response = await fetch('tables/products?limit=100&sort=display_order');
        
        if (!response.ok) {
            console.error('Failed to fetch products');
            return;
        }

        const data = await response.json();
        const products = (data.data || []).filter(p => p.is_active !== false);
        
        if (products.length === 0) {
            console.log('No products found');
            return;
        }

        renderProducts(products);
        
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

// ===== Render Products =====
function renderProducts(products) {
    const productsContainer = document.querySelector('.products-section .products-grid');
    if (!productsContainer) return;

    // Clear existing products
    productsContainer.innerHTML = '';

    products.forEach((product, index) => {
        const images = Array.isArray(product.images) && product.images.length > 0 
            ? product.images 
            : ['https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=600'];

        const sliderId = `product-${index + 1}`;
        const features = Array.isArray(product.features) ? product.features : [];

        const productCard = `
            <div class="product-card">
                <div class="product-badge">${escapeHtml(product.category)}</div>
                <div class="product-image-slider" data-slider="${sliderId}">
                    ${images.map((img, imgIndex) => `
                        <div class="product-image ${imgIndex === 0 ? 'active' : ''}">
                            <img src="${img}" 
                                 alt="${escapeHtml(product.name)} ${imgIndex + 1}" 
                                 onerror="this.src='https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=600'">
                        </div>
                    `).join('')}
                    ${images.length > 1 ? `
                        <button class="slider-btn prev" onclick="changeSlide('${sliderId}', -1)">
                            <i class="fas fa-chevron-left"></i>
                        </button>
                        <button class="slider-btn next" onclick="changeSlide('${sliderId}', 1)">
                            <i class="fas fa-chevron-right"></i>
                        </button>
                        <div class="slider-dots">
                            ${images.map((_, imgIndex) => `
                                <span class="dot ${imgIndex === 0 ? 'active' : ''}" onclick="goToSlide('${sliderId}', ${imgIndex})"></span>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
                <div class="product-content">
                    <h3 class="product-title">${escapeHtml(product.name)}</h3>
                    <p class="product-description">${escapeHtml(product.description)}</p>
                    ${product.size ? `<p class="product-size"><strong>크기:</strong> ${escapeHtml(product.size)}</p>` : ''}
                    ${features.length > 0 ? `
                        <ul class="product-features">
                            ${features.slice(0, 5).map(f => `<li><i class="fas fa-check-circle"></i> ${escapeHtml(f)}</li>`).join('')}
                        </ul>
                    ` : ''}
                    <div class="product-footer">
                        <span class="product-price">${escapeHtml(product.price || '견적 문의')}</span>
                        <button class="btn btn-sm btn-primary" onclick="openProductModal('${product.id}')">
                            <i class="fas fa-info-circle"></i> 상세보기
                        </button>
                    </div>
                </div>
            </div>
        `;

        productsContainer.insertAdjacentHTML('beforeend', productCard);
    });
}

// ===== Open Product Modal =====
async function openProductModal(productId) {
    try {
        const response = await fetch(`tables/products/${productId}`);
        
        if (!response.ok) {
            throw new Error('제품 정보를 불러올 수 없습니다.');
        }

        const product = await response.json();
        renderProductModal(product);
        
    } catch (error) {
        console.error('Error loading product:', error);
        alert('제품 정보를 불러오는데 실패했습니다.');
    }
}

// ===== Render Product Modal =====
function renderProductModal(product) {
    const images = Array.isArray(product.images) && product.images.length > 0 
        ? product.images 
        : ['https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800'];
    
    const features = Array.isArray(product.features) ? product.features : [];
    
    // Create modal if doesn't exist
    let modal = document.getElementById('productModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'productModal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-overlay" onclick="closeProductModal()"></div>
            <div class="modal-content">
                <button class="modal-close" onclick="closeProductModal()">
                    <i class="fas fa-times"></i>
                </button>
                <div class="modal-body" id="productModalBody"></div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    
    const modalBody = document.getElementById('productModalBody');
    
    // Image slider HTML
    const imagesHTML = images.length > 1 
        ? `<div class="modal-image-slider" data-slider="product-modal">
                ${images.map((img, index) => `
                    <img src="${img}" 
                         alt="${escapeHtml(product.name)} ${index + 1}" 
                         class="modal-image ${index === 0 ? 'active' : ''}"
                         onerror="this.src='https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800'">
                `).join('')}
                <button class="slider-btn prev" onclick="changeSlide('product-modal', -1)">
                    <i class="fas fa-chevron-left"></i>
                </button>
                <button class="slider-btn next" onclick="changeSlide('product-modal', 1)">
                    <i class="fas fa-chevron-right"></i>
                </button>
                <div class="slider-dots">
                    ${images.map((_, index) => `
                        <span class="dot ${index === 0 ? 'active' : ''}" onclick="goToSlide('product-modal', ${index})"></span>
                    `).join('')}
                </div>
           </div>`
        : `<img src="${images[0]}" 
                 alt="${escapeHtml(product.name)}" 
                 class="modal-image"
                 onerror="this.src='https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800'">`;
    
    // Video HTML
    const videoHTML = product.video_url ? `
        <div class="product-video">
            <h3>제품 소개 영상</h3>
            <div class="video-container">
                ${getVideoEmbed(product.video_url)}
            </div>
        </div>
    ` : '';
    
    modalBody.innerHTML = `
        <div class="modal-header">
            ${imagesHTML}
            <span class="modal-category">${escapeHtml(product.category)}</span>
            <h1 class="modal-title">${escapeHtml(product.name)}</h1>
            ${product.size ? `<p class="product-modal-size"><i class="fas fa-ruler-combined"></i> 크기: ${escapeHtml(product.size)}</p>` : ''}
            <p class="product-modal-price"><i class="fas fa-tag"></i> ${escapeHtml(product.price || '견적 문의')}</p>
        </div>
        <div class="modal-content-text">
            <h3>제품 설명</h3>
            <div>${formatContent(product.description || '')}</div>
            
            ${features.length > 0 ? `
                <h3 style="margin-top: 2rem;">주요 특징</h3>
                <ul class="modal-features">
                    ${features.map(f => `<li><i class="fas fa-check-circle"></i> ${escapeHtml(f)}</li>`).join('')}
                </ul>
            ` : ''}
        </div>
        ${videoHTML}
        <div style="text-align: center; margin-top: 2rem;">
            <button class="btn btn-primary" onclick="scrollToSection('contact'); closeProductModal();" style="padding: 1rem 2rem; font-size: 1.1rem;">
                <i class="fas fa-phone"></i> 구매 문의하기
            </button>
        </div>
    `;
    
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// ===== Get Video Embed =====
function getVideoEmbed(url) {
    if (!url) return '';
    
    // URL 정리 (공백 제거)
    url = url.trim();
    
    // YouTube - 다양한 형식 지원
    const youtubePatterns = [
        // 표준 watch URL: https://www.youtube.com/watch?v=VIDEO_ID
        /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/i,
        // 짧은 URL: https://youtu.be/VIDEO_ID
        /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/i,
        // 임베드 URL: https://www.youtube.com/embed/VIDEO_ID
        /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/i,
        // 모바일 URL: https://m.youtube.com/watch?v=VIDEO_ID
        /(?:m\.youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/i,
        // Shorts URL: https://www.youtube.com/shorts/VIDEO_ID
        /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/i,
        // v 파라미터가 있는 모든 경우
        /[?&]v=([a-zA-Z0-9_-]{11})/i
    ];
    
    for (const pattern of youtubePatterns) {
        const match = url.match(pattern);
        if (match && match[1]) {
            const videoId = match[1];
            return `<iframe width="100%" height="450" src="https://www.youtube.com/embed/${videoId}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
        }
    }
    
    // Vimeo
    const vimeoRegex = /vimeo\.com\/(\d+)/i;
    const vimeoMatch = url.match(vimeoRegex);
    if (vimeoMatch) {
        return `<iframe src="https://player.vimeo.com/video/${vimeoMatch[1]}" width="100%" height="450" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    }
    
    // Default video tag
    return `<video controls playsinline webkit-playsinline style="width: 100%; max-height: 450px;"><source src="${url}" type="video/mp4">브라우저가 동영상을 지원하지 않습니다.</video>`;
}

// ===== Close Product Modal =====
function closeProductModal() {
    const modal = document.getElementById('productModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

// Auto-advance slider every 4 seconds
setInterval(() => {
    const sliders = document.querySelectorAll('.product-image-slider, .case-image-slider');
    sliders.forEach(slider => {
        const sliderId = slider.getAttribute('data-slider');
        if (sliderId) {
            changeSlide(sliderId, 1);
        }
    });
}, 4000);

// ===== Resources Section =====
let currentResourcesPage = 1;
let currentResourcesCategory = 'all';
let totalResourcesPages = 1;
const resourcesPerPage = 10;

// ===== Load Resources =====
async function loadResources() {
    try {
        const params = new URLSearchParams({
            page: currentResourcesPage,
            limit: resourcesPerPage,
            sort: '-published_date'
        });

        // Add category filter
        if (currentResourcesCategory !== 'all') {
            params.append('search', currentResourcesCategory);
        }

        const response = await fetch(`tables/resources?${params.toString()}`);
        
        if (!response.ok) {
            throw new Error('Failed to fetch resources');
        }

        const data = await response.json();
        
        // Filter by category (client-side backup)
        let resources = (data.data || []).filter(r => r.is_active !== false);
        if (currentResourcesCategory !== 'all') {
            resources = resources.filter(r => r.category === currentResourcesCategory);
        }

        // Calculate total pages
        totalResourcesPages = Math.ceil((data.total || resources.length) / resourcesPerPage);
        
        renderResources(resources);
        updateResourcesPagination();
        
    } catch (error) {
        console.error('Error loading resources:', error);
        showResourcesError();
    }
}

// ===== Render Resources =====
function renderResources(resources) {
    const tableBody = document.getElementById('resourcesTableBody');
    const emptyState = document.getElementById('resourcesEmptyState');
    const pagination = document.getElementById('resourcesPagination');

    if (!resources || resources.length === 0) {
        tableBody.innerHTML = '';
        emptyState.style.display = 'block';
        pagination.style.display = 'none';
        return;
    }

    emptyState.style.display = 'none';
    pagination.style.display = 'flex';

    tableBody.innerHTML = resources.map(resource => {
        const fileIcon = getFileTypeIcon(resource.file_type);
        const formattedDate = formatDate(resource.published_date);
        
        return `
            <tr>
                <td>
                    <div class="file-type-icon ${fileIcon.class}">
                        <i class="${fileIcon.icon}"></i>
                    </div>
                </td>
                <td>
                    <div class="resource-title">${escapeHtml(resource.title)}</div>
                    ${resource.description ? `<div class="resource-description">${formatContent(resource.description)}</div>` : ''}
                </td>
                <td>
                    <span class="resource-category">${escapeHtml(resource.category)}</span>
                </td>
                <td>
                    <span class="resource-size">${escapeHtml(resource.file_size || '-')}</span>
                </td>
                <td>
                    <span class="resource-date">${formattedDate}</span>
                </td>
                <td>
                    <a href="${resource.file_url}" 
                       target="_blank" 
                       rel="noopener noreferrer" 
                       class="btn-download"
                       onclick="incrementDownloadCount('${resource.id}')">
                        <i class="fas fa-download"></i> 다운로드
                    </a>
                </td>
            </tr>
        `;
    }).join('');
}

// ===== Get File Type Icon =====
function getFileTypeIcon(fileType) {
    const icons = {
        'PDF': { icon: 'fas fa-file-pdf', class: 'pdf' },
        'Word': { icon: 'fas fa-file-word', class: 'word' },
        'Excel': { icon: 'fas fa-file-excel', class: 'excel' },
        'PPT': { icon: 'fas fa-file-powerpoint', class: 'ppt' },
        'HWP': { icon: 'fas fa-file-alt', class: 'hwp' },
        'Image': { icon: 'fas fa-file-image', class: 'image' },
        'Video': { icon: 'fas fa-file-video', class: 'video' },
        'ZIP': { icon: 'fas fa-file-archive', class: 'zip' }
    };
    
    return icons[fileType] || { icon: 'fas fa-file', class: 'other' };
}

// ===== Increment Download Count =====
async function incrementDownloadCount(resourceId) {
    try {
        const response = await fetch(`tables/resources/${resourceId}`);
        if (response.ok) {
            const resource = await response.json();
            const newCount = (resource.download_count || 0) + 1;
            
            await fetch(`tables/resources/${resourceId}`, {
                method: 'PATCH',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ download_count: newCount })
            });
        }
    } catch (error) {
        console.error('Error updating download count:', error);
    }
}

// ===== Update Resources Pagination =====
function updateResourcesPagination() {
    const pageInfo = document.getElementById('resourcesPageInfo');
    const prevBtn = document.getElementById('resourcesPrevBtn');
    const nextBtn = document.getElementById('resourcesNextBtn');
    
    if (pageInfo) pageInfo.textContent = `${currentResourcesPage} / ${totalResourcesPages}`;
    if (prevBtn) prevBtn.disabled = currentResourcesPage === 1;
    if (nextBtn) nextBtn.disabled = currentResourcesPage === totalResourcesPages;
}

// ===== Show Resources Error =====
function showResourcesError() {
    const tableBody = document.getElementById('resourcesTableBody');
    tableBody.innerHTML = `
        <tr>
            <td colspan="6" style="text-align: center; padding: 3rem;">
                <i class="fas fa-exclamation-triangle" style="font-size: 2rem; color: var(--primary-color); margin-bottom: 1rem;"></i>
                <p style="color: var(--gray-color);">자료를 불러오는데 실패했습니다.</p>
                <button class="btn btn-primary" onclick="loadResources()" style="margin-top: 1rem;">다시 시도</button>
            </td>
        </tr>
    `;
}

// ===== Resources Event Listeners =====
document.addEventListener('DOMContentLoaded', () => {
    // Category filter
    const categoryBtns = document.querySelectorAll('.category-btn-resource');
    categoryBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            categoryBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentResourcesCategory = btn.dataset.category;
            currentResourcesPage = 1;
            loadResources();
        });
    });

    // Search
    const searchInput = document.getElementById('resourceSearch');
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                const searchTerm = e.target.value.toLowerCase().trim();
                filterResources(searchTerm);
            }, 300);
        });
    }

    // Pagination
    const prevBtn = document.getElementById('resourcesPrevBtn');
    const nextBtn = document.getElementById('resourcesNextBtn');
    
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (currentResourcesPage > 1) {
                currentResourcesPage--;
                loadResources();
                scrollToSection('resources');
            }
        });
    }
    
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            if (currentResourcesPage < totalResourcesPages) {
                currentResourcesPage++;
                loadResources();
                scrollToSection('resources');
            }
        });
    }
});

// ===== Filter Resources (Search) =====
function filterResources(searchTerm) {
    const rows = document.querySelectorAll('#resourcesTableBody tr');
    let visibleCount = 0;
    
    rows.forEach(row => {
        const title = row.querySelector('.resource-title')?.textContent.toLowerCase() || '';
        const description = row.querySelector('.resource-description')?.textContent.toLowerCase() || '';
        const category = row.querySelector('.resource-category')?.textContent.toLowerCase() || '';
        
        if (title.includes(searchTerm) || description.includes(searchTerm) || category.includes(searchTerm)) {
            row.style.display = '';
            visibleCount++;
        } else {
            row.style.display = 'none';
        }
    });
    
    // Show/hide empty state
    const emptyState = document.getElementById('resourcesEmptyState');
    const tableContainer = document.querySelector('.resources-table-container');
    if (visibleCount === 0) {
        tableContainer.style.display = 'none';
        emptyState.style.display = 'block';
        emptyState.innerHTML = `
            <i class="fas fa-search"></i>
            <p>"${searchTerm}" 검색 결과가 없습니다.</p>
        `;
    } else {
        tableContainer.style.display = 'block';
        emptyState.style.display = 'none';
    }
}