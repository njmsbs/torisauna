// ===== Global State =====
let editingNoticeId = null;
let editingProductId = null;
let editingBlogId = null;
let editingCaseId = null;
let editingResourceId = null;
let editingFaqId = null;
let currentInquiryFilter = 'all';
let allInquiries = [];

// ===== Initialize =====
document.addEventListener('DOMContentLoaded', () => {
    loadCompanyInfo();
    loadNoticeList();
    loadProductList();
    loadBlogList();
    loadCaseList();
    loadResourceList();
    loadInquiryList();
    loadFaqList();
    initEventListeners();
    initRichEditors();
    initNoticeEditor();
});

// ===== Event Listeners =====
function initEventListeners() {
    document.getElementById('company-form').addEventListener('submit', handleCompanySubmit);
    document.getElementById('notice-form').addEventListener('submit', handleNoticeSubmit);
    document.getElementById('product-form').addEventListener('submit', handleProductSubmit);
    document.getElementById('blog-form').addEventListener('submit', handleBlogSubmit);
    document.getElementById('case-form').addEventListener('submit', handleCaseSubmit);
    document.getElementById('resource-form').addEventListener('submit', handleResourceSubmit);
}

// ===== Tab Switching =====
function switchTab(tab) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    
    const tabs = document.querySelectorAll('.tab');
    if (tab === 'company') {
        tabs[0].classList.add('active');
        document.getElementById('company-tab').classList.add('active');
    } else if (tab === 'notice') {
        tabs[1].classList.add('active');
        document.getElementById('notice-tab').classList.add('active');
    } else if (tab === 'product') {
        tabs[2].classList.add('active');
        document.getElementById('product-tab').classList.add('active');
    } else if (tab === 'blog') {
        tabs[3].classList.add('active');
        document.getElementById('blog-tab').classList.add('active');
    } else if (tab === 'case') {
        tabs[4].classList.add('active');
        document.getElementById('case-tab').classList.add('active');
    } else if (tab === 'resource') {
        tabs[5].classList.add('active');
        document.getElementById('resource-tab').classList.add('active');
    } else if (tab === 'inquiry') {
        tabs[6].classList.add('active');
        document.getElementById('inquiry-tab').classList.add('active');
    } else if (tab === 'faq') {
        tabs[7].classList.add('active');
        document.getElementById('faq-tab').classList.add('active');
    }
}

// ===== Product Management =====
async function loadProductList() {
    const listEl = document.getElementById('product-list');
    const countEl = document.getElementById('product-count');
    
    try {
        const response = await fetch('tables/products?limit=100&sort=display_order');
        
        if (!response.ok) {
            throw new Error('제품을 불러올 수 없습니다.');
        }

        const data = await response.json();
        const products = data.data || [];
        
        countEl.textContent = products.length;
        
        if (products.length === 0) {
            listEl.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>등록된 제품이 없습니다.</p></div>';
            return;
        }

        listEl.innerHTML = products.map(product => `
            <div class="item-card">
                <h3>${escapeHtml(product.name)} ${product.is_active ? '' : '<span style="color: #999;">(비활성)</span>'}</h3>
                <p><strong>카테고리:</strong> ${escapeHtml(product.category)}</p>
                <p><strong>크기:</strong> ${escapeHtml(product.size || 'N/A')}</p>
                <p><strong>이미지:</strong> ${product.images ? product.images.length : 0}개</p>
                <p><strong>동영상:</strong> ${product.video_url ? '있음' : '없음'}</p>
                <p><strong>순서:</strong> ${product.display_order || 1}</p>
                <div class="item-actions">
                    <button class="btn-edit" onclick="editProduct('${product.id}')">
                        <i class="fas fa-edit"></i> 수정
                    </button>
                    <button class="btn-delete" onclick="deleteProduct('${product.id}', '${escapeHtml(product.name)}')">
                        <i class="fas fa-trash"></i> 삭제
                    </button>
                </div>
            </div>
        `).join('');

    } catch (error) {
        listEl.innerHTML = `<div class="empty-state" style="color: #e74c3c;"><i class="fas fa-exclamation-circle"></i><p>오류: ${error.message}</p></div>`;
    }
}

async function editProduct(productId) {
    try {
        const response = await fetch(`tables/products/${productId}`);
        
        if (!response.ok) {
            throw new Error('제품을 불러올 수 없습니다.');
        }

        const product = await response.json();
        
        // Set editing mode
        editingProductId = productId;
        document.getElementById('product-id').value = productId;
        document.getElementById('product-form-title').textContent = '제품 수정';
        document.getElementById('product-submit-text').textContent = '수정';
        document.getElementById('product-cancel-btn').style.display = 'block';
        
        // Fill form
        document.getElementById('product-name').value = product.name || '';
        document.getElementById('product-category').value = product.category || '1인용';
        setEditorContent('product-description', product.description || '');
        document.getElementById('product-size').value = product.size || '';
        document.getElementById('product-price').value = product.price || '견적 문의';
        document.getElementById('product-video').value = product.video_url || '';
        document.getElementById('product-order').value = product.display_order || 1;
        document.getElementById('product-active').checked = product.is_active !== false;
        
        // Fill features
        if (product.features && Array.isArray(product.features)) {
            document.getElementById('product-features').value = product.features.join('\n');
        } else {
            document.getElementById('product-features').value = '';
        }
        
        // Fill images
        const imagesContainer = document.getElementById('product-images');
        imagesContainer.innerHTML = '';
        const images = product.images || [];
        
        if (images.length === 0) {
            images.push('', '');
        } else if (images.length === 1) {
            images.push('');
        }
        
        images.forEach((img, index) => {
            const inputGroup = document.createElement('div');
            inputGroup.className = 'image-input-group';
            inputGroup.innerHTML = `
                <input type="url" placeholder="이미지 URL ${index + 1} (본문에 [이미지${index + 1}]로 삽입)" value="${img}" ${index < 2 ? 'required' : ''}>
                ${index >= 2 ? '<button type="button" onclick="removeImageInput(this)"><i class="fas fa-times"></i></button>' : ''}
            `;
            imagesContainer.appendChild(inputGroup);
        });
        
        // Scroll to form
        document.getElementById('product-form').scrollIntoView({ behavior: 'smooth' });
        
    } catch (error) {
        alert('제품을 불러오는데 실패했습니다: ' + error.message);
    }
}

async function deleteProduct(productId, productName) {
    if (!confirm(`"${productName}" 제품을 삭제하시겠습니까?`)) {
        return;
    }

    try {
        const response = await fetch(`tables/products/${productId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            showMessage('success', '제품이 삭제되었습니다.', 'product-message');
            loadProductList();
        } else {
            showMessage('error', '삭제에 실패했습니다.', 'product-message');
        }
    } catch (error) {
        showMessage('error', '삭제 중 오류가 발생했습니다: ' + error.message, 'product-message');
    }
}

function resetProductForm() {
    editingProductId = null;
    document.getElementById('product-id').value = '';
    document.getElementById('product-form').reset();
    document.getElementById('product-form-title').textContent = '제품 등록';
    document.getElementById('product-submit-text').textContent = '등록';
    document.getElementById('product-cancel-btn').style.display = 'none';
    document.getElementById('product-active').checked = true;
    
    // Reset images
    const imagesContainer = document.getElementById('product-images');
    imagesContainer.innerHTML = `
        <div class="image-input-group">
            <input type="url" placeholder="이미지 URL 1" required>
        </div>
        <div class="image-input-group">
            <input type="url" placeholder="이미지 URL 2" required>
        </div>
    `;
}

async function handleProductSubmit(e) {
    e.preventDefault();
    
    // Collect images
    const imageInputs = document.querySelectorAll('#product-images input[type="url"]');
    const images = Array.from(imageInputs)
        .map(input => input.value.trim())
        .filter(url => url);
    
    if (images.length < 2) {
        showMessage('error', '최소 2장의 이미지가 필요합니다.', 'product-message');
        return;
    }

    // Collect features
    const featuresText = document.getElementById('product-features').value;
    const features = featuresText ? featuresText.split('\n').map(f => f.trim()).filter(f => f) : [];

    const data = {
        name: document.getElementById('product-name').value,
        category: document.getElementById('product-category').value,
        description: document.getElementById('product-description').value,
        size: document.getElementById('product-size').value,
        price: document.getElementById('product-price').value,
        features: features,
        images: images,
        video_url: document.getElementById('product-video').value.trim(),
        display_order: parseInt(document.getElementById('product-order').value) || 1,
        is_active: document.getElementById('product-active').checked,
        published_date: new Date().toISOString()
    };

    try {
        let response;
        
        if (editingProductId) {
            // Update
            response = await fetch(`tables/products/${editingProductId}`, {
                method: 'PUT',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(data)
            });
        } else {
            // Create
            response = await fetch('tables/products', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(data)
            });
        }

        if (response.ok) {
            showMessage('success', editingProductId ? '제품이 수정되었습니다!' : '제품이 등록되었습니다!', 'product-message');
            resetProductForm();
            loadProductList();
        } else {
            showMessage('error', '저장 중 오류가 발생했습니다.', 'product-message');
        }
    } catch (error) {
        showMessage('error', '저장 중 오류가 발생했습니다: ' + error.message, 'product-message');
    }
}

// ===== Image Input Management =====
function addImageInput(containerId, maxImages = 5) {
    const container = document.getElementById(containerId);
    const inputs = container.querySelectorAll('.image-input-group');
    
    if (inputs.length >= maxImages) {
        alert(`최대 ${maxImages}장까지만 추가할 수 있습니다.`);
        return;
    }

    const newInput = document.createElement('div');
    newInput.className = 'image-input-group';
    
    // For blog images, show placeholder with [이미지N] format
    const placeholderText = containerId === 'blog-images' 
        ? `이미지 URL ${inputs.length + 1} (본문에 [이미지${inputs.length + 1}]로 삽입)`
        : `이미지 URL ${inputs.length + 1}`;
    
    newInput.innerHTML = `
        <input type="url" placeholder="${placeholderText}">
        <button type="button" onclick="removeImageInput(this)">
            <i class="fas fa-times"></i>
        </button>
    `;
    container.appendChild(newInput);
}

function removeImageInput(button) {
    const container = button.closest('.image-inputs');
    const inputs = container.querySelectorAll('.image-input-group');
    
    if (inputs.length <= 2) {
        alert('최소 2장의 이미지가 필요합니다.');
        return;
    }
    
    button.closest('.image-input-group').remove();
}

// ===== Message Display =====
function showMessage(type, message, elementId) {
    const messageEl = document.getElementById(elementId);
    messageEl.className = `message ${type}`;
    messageEl.textContent = message;
    messageEl.style.display = 'block';
    
    setTimeout(() => {
        messageEl.style.display = 'none';
    }, 5000);
}

// ===== Blog Management =====
async function loadBlogList() {
    const listEl = document.getElementById('blog-list');
    const countEl = document.getElementById('blog-count');
    
    try {
        const response = await fetch('tables/blog_posts?limit=100&sort=-published_date');
        
        if (!response.ok) {
            throw new Error('블로그를 불러올 수 없습니다.');
        }

        const data = await response.json();
        const blogs = data.data || [];
        
        countEl.textContent = blogs.length;
        
        if (blogs.length === 0) {
            listEl.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>등록된 블로그가 없습니다.</p></div>';
            return;
        }

        listEl.innerHTML = blogs.map(blog => `
            <div class="item-card">
                <h3>${escapeHtml(blog.title)}</h3>
                <p><strong>카테고리:</strong> ${escapeHtml(blog.category)}</p>
                <p><strong>작성자:</strong> ${escapeHtml(blog.author)}</p>
                <p><strong>이미지:</strong> ${blog.images ? blog.images.length : 0}개</p>
                <p style="color: #999; font-size: 0.85rem;">${formatDate(blog.published_date)}</p>
                <div class="item-actions">
                    <button class="btn-edit" onclick="editBlog('${blog.id}')">
                        <i class="fas fa-edit"></i> 수정
                    </button>
                    <button class="btn-delete" onclick="deleteBlog('${blog.id}', '${escapeHtml(blog.title)}')">
                        <i class="fas fa-trash"></i> 삭제
                    </button>
                </div>
            </div>
        `).join('');

    } catch (error) {
        listEl.innerHTML = `<div class="empty-state" style="color: #e74c3c;"><i class="fas fa-exclamation-circle"></i><p>오류: ${error.message}</p></div>`;
    }
}

async function editBlog(blogId) {
    try {
        const response = await fetch(`tables/blog_posts/${blogId}`);
        
        if (!response.ok) {
            throw new Error('블로그를 불러올 수 없습니다.');
        }

        const blog = await response.json();
        
        // Set editing mode
        editingBlogId = blogId;
        document.getElementById('blog-id').value = blogId;
        document.getElementById('blog-form-title').textContent = '블로그 수정';
        document.getElementById('blog-submit-text').textContent = '수정';
        document.getElementById('blog-cancel-btn').style.display = 'block';
        
        // Fill form
        document.getElementById('blog-title').value = blog.title || '';
        document.getElementById('blog-excerpt').value = blog.excerpt || '';
        setEditorContent('blog-content', blog.content || '');
        document.getElementById('blog-category').value = blog.category || '제품소개';
        document.getElementById('blog-author').value = blog.author || '토리사우나';
        document.getElementById('blog-tags').value = blog.tags ? blog.tags.join(', ') : '';
        
        // Fill images
        const imagesContainer = document.getElementById('blog-images');
        imagesContainer.innerHTML = '';
        const images = blog.images || [];
        
        if (images.length === 0) {
            images.push('', '');
        } else if (images.length === 1) {
            images.push('');
        }
        
        images.forEach((img, index) => {
            const inputGroup = document.createElement('div');
            inputGroup.className = 'image-input-group';
            inputGroup.innerHTML = `
                <input type="url" placeholder="이미지 URL ${index + 1} (본문에 [이미지${index + 1}]로 삽입)" value="${img}" ${index < 2 ? 'required' : ''}>
                ${index >= 2 ? '<button type="button" onclick="removeImageInput(this)"><i class="fas fa-times"></i></button>' : ''}
            `;
            imagesContainer.appendChild(inputGroup);
        });
        
        // Scroll to form
        document.getElementById('blog-form').scrollIntoView({ behavior: 'smooth' });
        
    } catch (error) {
        alert('블로그를 불러오는데 실패했습니다: ' + error.message);
    }
}

async function deleteBlog(blogId, blogTitle) {
    if (!confirm(`"${blogTitle}" 블로그를 삭제하시겠습니까?`)) {
        return;
    }

    try {
        const response = await fetch(`tables/blog_posts/${blogId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            showMessage('success', '블로그가 삭제되었습니다.', 'blog-message');
            loadBlogList();
        } else {
            showMessage('error', '삭제에 실패했습니다.', 'blog-message');
        }
    } catch (error) {
        showMessage('error', '삭제 중 오류가 발생했습니다: ' + error.message, 'blog-message');
    }
}

function resetBlogForm() {
    editingBlogId = null;
    document.getElementById('blog-id').value = '';
    document.getElementById('blog-form').reset();
    document.getElementById('blog-form-title').textContent = '블로그 작성';
    document.getElementById('blog-submit-text').textContent = '등록';
    document.getElementById('blog-cancel-btn').style.display = 'none';
    
    // Reset images
    const imagesContainer = document.getElementById('blog-images');
    imagesContainer.innerHTML = `
        <div class="image-input-group">
            <input type="url" placeholder="이미지 URL 1" required>
        </div>
        <div class="image-input-group">
            <input type="url" placeholder="이미지 URL 2" required>
        </div>
    `;
}

async function handleBlogSubmit(e) {
    e.preventDefault();
    
    // Collect images
    const imageInputs = document.querySelectorAll('#blog-images input[type="url"]');
    const images = Array.from(imageInputs)
        .map(input => input.value.trim())
        .filter(url => url);
    
    if (images.length < 2) {
        showMessage('error', '최소 2장의 이미지가 필요합니다.', 'blog-message');
        return;
    }

    // Collect tags
    const tagsInput = document.getElementById('blog-tags').value;
    const tags = tagsInput ? tagsInput.split(',').map(t => t.trim()) : [];

    const data = {
        title: document.getElementById('blog-title').value,
        excerpt: document.getElementById('blog-excerpt').value,
        content: document.getElementById('blog-content').value,
        category: document.getElementById('blog-category').value,
        author: document.getElementById('blog-author').value,
        images: images,
        tags: tags,
        published_date: new Date().toISOString()
    };

    try {
        let response;
        
        if (editingBlogId) {
            // Update
            response = await fetch(`tables/blog_posts/${editingBlogId}`, {
                method: 'PUT',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(data)
            });
        } else {
            // Create
            response = await fetch('tables/blog_posts', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(data)
            });
        }

        if (response.ok) {
            showMessage('success', editingBlogId ? '블로그가 수정되었습니다!' : '블로그가 등록되었습니다!', 'blog-message');
            resetBlogForm();
            loadBlogList();
        } else {
            showMessage('error', '저장 중 오류가 발생했습니다.', 'blog-message');
        }
    } catch (error) {
        showMessage('error', '저장 중 오류가 발생했습니다: ' + error.message, 'blog-message');
    }
}

// ===== Case Management =====
async function loadCaseList() {
    const listEl = document.getElementById('case-list');
    const countEl = document.getElementById('case-count');
    
    try {
        const response = await fetch('tables/case_studies?limit=100&sort=-published_date');
        
        if (!response.ok) {
            throw new Error('시공사례를 불러올 수 없습니다.');
        }

        const data = await response.json();
        const cases = data.data || [];
        
        countEl.textContent = cases.length;
        
        if (cases.length === 0) {
            listEl.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>등록된 시공사례가 없습니다.</p></div>';
            return;
        }

        listEl.innerHTML = cases.map(caseStudy => `
            <div class="item-card">
                <h3>${escapeHtml(caseStudy.title)}</h3>
                <p><strong>위치:</strong> ${escapeHtml(caseStudy.location)}</p>
                <p><strong>제품:</strong> ${escapeHtml(caseStudy.product_type)}</p>
                <p><strong>이미지:</strong> ${caseStudy.images ? caseStudy.images.length : 0}개</p>
                <p style="color: #999; font-size: 0.85rem;">${caseStudy.install_date || ''}</p>
                <div class="item-actions">
                    <button class="btn-edit" onclick="editCase('${caseStudy.id}')">
                        <i class="fas fa-edit"></i> 수정
                    </button>
                    <button class="btn-delete" onclick="deleteCase('${caseStudy.id}', '${escapeHtml(caseStudy.title)}')">
                        <i class="fas fa-trash"></i> 삭제
                    </button>
                </div>
            </div>
        `).join('');

    } catch (error) {
        listEl.innerHTML = `<div class="empty-state" style="color: #e74c3c;"><i class="fas fa-exclamation-circle"></i><p>오류: ${error.message}</p></div>`;
    }
}

async function editCase(caseId) {
    try {
        const response = await fetch(`tables/case_studies/${caseId}`);
        
        if (!response.ok) {
            throw new Error('시공사례를 불러올 수 없습니다.');
        }

        const caseStudy = await response.json();
        
        // Set editing mode
        editingCaseId = caseId;
        document.getElementById('case-id').value = caseId;
        document.getElementById('case-form-title').textContent = '시공사례 수정';
        document.getElementById('case-submit-text').textContent = '수정';
        document.getElementById('case-cancel-btn').style.display = 'block';
        
        // Fill form
        document.getElementById('case-title').value = caseStudy.title || '';
        document.getElementById('case-location').value = caseStudy.location || '';
        document.getElementById('case-product-type').value = caseStudy.product_type || '1인용';
        setEditorContent('case-description', caseStudy.description || '');
        document.getElementById('case-install-date').value = caseStudy.install_date || '';
        document.getElementById('case-install-duration').value = caseStudy.install_duration || '';
        
        // Fill images
        const imagesContainer = document.getElementById('case-images');
        imagesContainer.innerHTML = '';
        const images = caseStudy.images || [];
        
        if (images.length === 0) {
            images.push('', '');
        } else if (images.length === 1) {
            images.push('');
        }
        
        images.forEach((img, index) => {
            const inputGroup = document.createElement('div');
            inputGroup.className = 'image-input-group';
            inputGroup.innerHTML = `
                <input type="url" placeholder="이미지 URL ${index + 1} (본문에 [이미지${index + 1}]로 삽입)" value="${img}" ${index < 2 ? 'required' : ''}>
                ${index >= 2 ? '<button type="button" onclick="removeImageInput(this)"><i class="fas fa-times"></i></button>' : ''}
            `;
            imagesContainer.appendChild(inputGroup);
        });
        
        // Scroll to form
        document.getElementById('case-form').scrollIntoView({ behavior: 'smooth' });
        
    } catch (error) {
        alert('시공사례를 불러오는데 실패했습니다: ' + error.message);
    }
}

async function deleteCase(caseId, caseTitle) {
    if (!confirm(`"${caseTitle}" 시공사례를 삭제하시겠습니까?`)) {
        return;
    }

    try {
        const response = await fetch(`tables/case_studies/${caseId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            showMessage('success', '시공사례가 삭제되었습니다.', 'case-message');
            loadCaseList();
        } else {
            showMessage('error', '삭제에 실패했습니다.', 'case-message');
        }
    } catch (error) {
        showMessage('error', '삭제 중 오류가 발생했습니다: ' + error.message, 'case-message');
    }
}

function resetCaseForm() {
    editingCaseId = null;
    document.getElementById('case-id').value = '';
    document.getElementById('case-form').reset();
    document.getElementById('case-form-title').textContent = '시공사례 작성';
    document.getElementById('case-submit-text').textContent = '등록';
    document.getElementById('case-cancel-btn').style.display = 'none';
    
    // Reset images
    const imagesContainer = document.getElementById('case-images');
    imagesContainer.innerHTML = `
        <div class="image-input-group">
            <input type="url" placeholder="이미지 URL 1" required>
        </div>
        <div class="image-input-group">
            <input type="url" placeholder="이미지 URL 2" required>
        </div>
    `;
}

async function handleCaseSubmit(e) {
    e.preventDefault();
    
    // Collect images
    const imageInputs = document.querySelectorAll('#case-images input[type="url"]');
    const images = Array.from(imageInputs)
        .map(input => input.value.trim())
        .filter(url => url);
    
    if (images.length < 2) {
        showMessage('error', '최소 2장의 이미지가 필요합니다.', 'case-message');
        return;
    }

    const data = {
        title: document.getElementById('case-title').value,
        location: document.getElementById('case-location').value,
        product_type: document.getElementById('case-product-type').value,
        description: document.getElementById('case-description').value,
        images: images,
        install_date: document.getElementById('case-install-date').value,
        install_duration: document.getElementById('case-install-duration').value,
        published_date: new Date().toISOString()
    };

    try {
        let response;
        
        if (editingCaseId) {
            // Update
            response = await fetch(`tables/case_studies/${editingCaseId}`, {
                method: 'PUT',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(data)
            });
        } else {
            // Create
            response = await fetch('tables/case_studies', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(data)
            });
        }

        if (response.ok) {
            showMessage('success', editingCaseId ? '시공사례가 수정되었습니다!' : '시공사례가 등록되었습니다!', 'case-message');
            resetCaseForm();
            loadCaseList();
        } else {
            showMessage('error', '저장 중 오류가 발생했습니다.', 'case-message');
        }
    } catch (error) {
        showMessage('error', '저장 중 오류가 발생했습니다: ' + error.message, 'case-message');
    }
}

// ===== Utility Functions =====
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(timestamp) {
    if (!timestamp) return '날짜 없음';
    
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}.${month}.${day}`;
}

// ===== Resources Management =====

// Load Resource List
async function loadResourceList() {
    try {
        const response = await fetch('tables/resources?limit=100&sort=-published_date');
        if (!response.ok) throw new Error('Failed to fetch resources');
        
        const data = await response.json();
        const resources = data.data || [];
        
        const listContainer = document.getElementById('resource-list');
        
        if (resources.length === 0) {
            listContainer.innerHTML = '<div class="empty">등록된 자료가 없습니다.</div>';
            return;
        }
        
        listContainer.innerHTML = resources.map(resource => {
            const title = escapeHtml(resource.title);
            const description = resource.description ? escapeHtml(resource.description) : '';
            const category = escapeHtml(resource.category);
            const fileType = escapeHtml(resource.file_type);
            
            return `
                <div class="item-card">
                    <div class="item-header">
                        <h3>${title}</h3>
                        <div class="item-actions">
                            <button onclick="editResource('${resource.id}')" class="btn-edit">
                                <i class="fas fa-edit"></i> 수정
                            </button>
                            <button onclick="deleteResource('${resource.id}', '${title.replace(/'/g, "\\'")}')" class="btn-delete">
                                <i class="fas fa-trash"></i> 삭제
                            </button>
                        </div>
                    </div>
                    <div class="item-meta">
                        <span><i class="fas fa-folder"></i> ${category}</span>
                        <span><i class="fas fa-file"></i> ${fileType}</span>
                        <span><i class="fas fa-download"></i> ${resource.download_count || 0}회</span>
                        <span><i class="fas fa-calendar"></i> ${formatDate(resource.published_date)}</span>
                        ${resource.is_active ? '<span class="badge-active">활성</span>' : '<span class="badge-inactive">비활성</span>'}
                    </div>
                    ${description ? `<p class="item-description">${description}</p>` : ''}
                    <div class="item-url">
                        <i class="fas fa-link"></i> <a href="${resource.file_url}" target="_blank">${resource.file_url}</a>
                    </div>
                </div>
            `;
        }).join('');
        
    } catch (error) {
        console.error('Error loading resources:', error);
        document.getElementById('resource-list').innerHTML = '<div class="error">자료 목록을 불러오는데 실패했습니다.</div>';
    }
}

// Handle Resource Submit
async function handleResourceSubmit(e) {
    e.preventDefault();
    
    const data = {
        title: document.getElementById('resource-title').value.trim(),
        description: document.getElementById('resource-description').value.trim(),
        category: document.getElementById('resource-category').value,
        file_type: document.getElementById('resource-file-type').value,
        file_url: document.getElementById('resource-file-url').value.trim(),
        file_size: document.getElementById('resource-file-size').value.trim(),
        thumbnail_url: document.getElementById('resource-thumbnail').value.trim(),
        is_active: document.getElementById('resource-active').checked,
        download_count: editingResourceId ? undefined : 0,
        published_date: editingResourceId ? undefined : new Date().toISOString()
    };
    
    try {
        let response;
        if (editingResourceId) {
            response = await fetch(`tables/resources/${editingResourceId}`, {
                method: 'PUT',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(data)
            });
        } else {
            response = await fetch('tables/resources', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(data)
            });
        }
        
        if (!response.ok) throw new Error('Failed to save resource');
        
        alert(editingResourceId ? '자료가 수정되었습니다.' : '자료가 등록되었습니다.');
        resetResourceForm();
        loadResourceList();
        
    } catch (error) {
        console.error('Error saving resource:', error);
        alert('자료 저장에 실패했습니다.');
    }
}

// Edit Resource
async function editResource(resourceId) {
    try {
        const response = await fetch(`tables/resources/${resourceId}`);
        if (!response.ok) throw new Error('Failed to fetch resource');
        
        const resource = await response.json();
        
        editingResourceId = resourceId;
        document.getElementById('resource-title').value = resource.title || '';
        setEditorContent('resource-description', resource.description || '');
        document.getElementById('resource-category').value = resource.category || '제품 카탈로그';
        document.getElementById('resource-file-type').value = resource.file_type || 'PDF';
        document.getElementById('resource-file-url').value = resource.file_url || '';
        document.getElementById('resource-file-size').value = resource.file_size || '';
        document.getElementById('resource-thumbnail').value = resource.thumbnail_url || '';
        document.getElementById('resource-active').checked = resource.is_active !== false;
        
        document.getElementById('resource-form-title').textContent = '자료 수정';
        const submitBtn = document.querySelector('#resource-form button[type="submit"]');
        submitBtn.innerHTML = '<i class="fas fa-edit"></i> 수정';
        
        // Scroll to form
        document.getElementById('resource-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
        
    } catch (error) {
        console.error('Error loading resource:', error);
        alert('자료 정보를 불러오는데 실패했습니다.');
    }
}

// Delete Resource
async function deleteResource(resourceId, resourceTitle) {
    if (!confirm(`"${resourceTitle}" 자료를 삭제하시겠습니까?`)) {
        return;
    }
    
    try {
        const response = await fetch(`tables/resources/${resourceId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) throw new Error('Failed to delete resource');
        
        alert('자료가 삭제되었습니다.');
        loadResourceList();
        
    } catch (error) {
        console.error('Error deleting resource:', error);
        alert('자료 삭제에 실패했습니다.');
    }
}

// Reset Resource Form
function resetResourceForm() {
    editingResourceId = null;
    document.getElementById('resource-form').reset();
    document.getElementById('resource-active').checked = true;
    document.getElementById('resource-form-title').textContent = '자료 등록';
    const submitBtn = document.querySelector('#resource-form button[type="submit"]');
    submitBtn.innerHTML = '<i class="fas fa-save"></i> 등록';
}

// ===== Company Info Management =====
async function loadCompanyInfo() {
    try {
        const response = await fetch('tables/company_info?limit=1');
        const result = await response.json();
        const companyInfo = result.data[0];
        
        if (companyInfo) {
            document.getElementById('company-id').value = companyInfo.id;
            document.getElementById('ceo-name').value = companyInfo.ceo_name || '';
            document.getElementById('ceo-image-url').value = companyInfo.ceo_image || '';
            setEditorContent('ceo-message-textarea', companyInfo.ceo_message || '');
            document.getElementById('office-address').value = companyInfo.office_address || '';
            document.getElementById('office-images-text').value = (companyInfo.office_images || []).join('\n');
            document.getElementById('factory-address').value = companyInfo.factory_address || '';
            document.getElementById('factory-images-text').value = (companyInfo.factory_images || []).join('\n');
        }
    } catch (error) {
        console.error('회사정보 로드 오류:', error);
    }
}

async function handleCompanySubmit(e) {
    e.preventDefault();
    
    const companyId = document.getElementById('company-id').value;
    const ceoName = document.getElementById('ceo-name').value;
    const ceoImageUrl = document.getElementById('ceo-image-url').value;
    const ceoMessage = getEditorContent('ceo-message-textarea');
    const officeAddress = document.getElementById('office-address').value;
    const officeImagesText = document.getElementById('office-images-text').value;
    const factoryAddress = document.getElementById('factory-address').value;
    const factoryImagesText = document.getElementById('factory-images-text').value;
    
    // 이미지 URL 배열로 변환
    const officeImages = officeImagesText.split('\n')
        .map(url => url.trim())
        .filter(url => url.length > 0)
        .slice(0, 10);
    
    const factoryImages = factoryImagesText.split('\n')
        .map(url => url.trim())
        .filter(url => url.length > 0)
        .slice(0, 10);
    
    const companyData = {
        id: companyId,
        ceo_name: ceoName,
        ceo_image: ceoImageUrl,
        ceo_message: ceoMessage,
        office_address: officeAddress,
        office_images: officeImages,
        factory_address: factoryAddress,
        factory_images: factoryImages,
        updated_at: Date.now()
    };
    
    try {
        const response = await fetch(`tables/company_info/${companyId}`, {
            method: 'PUT',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(companyData)
        });
        
        if (!response.ok) throw new Error('저장 실패');
        
        showMessage('success', '회사소개가 저장되었습니다.', 'company-message');
        
    } catch (error) {
        console.error('회사소개 저장 오류:', error);
        showMessage('error', '저장 중 오류가 발생했습니다.', 'company-message');
    }
}

// ===== Notice Management =====
async function loadNoticeList() {
    const listEl = document.getElementById('notice-list');
    
    try {
        const response = await fetch('tables/notices?limit=100&sort=-is_pinned,-created_at');
        const result = await response.json();
        const notices = result.data;
        
        if (notices.length === 0) {
            listEl.innerHTML = '<tr><td colspan="6" class="empty-state">등록된 공지사항이 없습니다.</td></tr>';
            return;
        }
        
        listEl.innerHTML = notices.map((notice, index) => {
            const num = notices.length - index;
            const date = new Date(notice.created_at).toLocaleDateString('ko-KR');
            const pinIcon = notice.is_pinned ? '<i class="fas fa-star" style="color: #f39c12;"></i>' : '';
            
            return `
                <tr class="board-row">
                    <td>${notice.is_pinned ? pinIcon : num}</td>
                    <td class="text-left">${notice.title}</td>
                    <td>${notice.is_pinned ? '<i class="fas fa-check" style="color: #27ae60;"></i>' : '-'}</td>
                    <td>${notice.views || 0}</td>
                    <td>${date}</td>
                    <td>
                        <button class="btn-edit" onclick="editNotice('${notice.id}')">
                            <i class="fas fa-edit"></i> 수정
                        </button>
                        <button class="btn-delete" onclick="deleteNotice('${notice.id}')">
                            <i class="fas fa-trash"></i> 삭제
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
        
    } catch (error) {
        console.error('공지사항 목록 로드 오류:', error);
        listEl.innerHTML = '<tr><td colspan="6" class="empty-state">공지사항을 불러올 수 없습니다.</td></tr>';
    }
}

async function handleNoticeSubmit(e) {
    e.preventDefault();
    
    console.log('공지사항 등록 시작...');
    
    const title = document.getElementById('notice-title').value;
    const content = document.getElementById('notice-content').innerHTML;
    const imagesText = document.getElementById('notice-images').value;
    const videosText = document.getElementById('notice-videos').value;
    const isPinned = document.getElementById('notice-pinned').checked;
    
    console.log('제목:', title);
    console.log('내용:', content);
    console.log('상단 고정:', isPinned);
    
    // 이미지 URL 배열로 변환
    const images = imagesText.split('\n')
        .map(url => url.trim())
        .filter(url => url.length > 0)
        .slice(0, 10);
    
    // 동영상 URL 배열로 변환
    const videos = videosText.split('\n')
        .map(url => url.trim())
        .filter(url => url.length > 0)
        .slice(0, 5);
    
    const noticeData = {
        title,
        content,
        images,
        videos,
        is_pinned: isPinned,
        views: editingNoticeId ? undefined : 0,
        created_at: editingNoticeId ? undefined : Date.now(),
        updated_at: Date.now()
    };
    
    console.log('전송할 데이터:', noticeData);
    
    try {
        let response;
        if (editingNoticeId) {
            console.log('수정 모드:', editingNoticeId);
            response = await fetch(`tables/notices/${editingNoticeId}`, {
                method: 'PUT',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(noticeData)
            });
        } else {
            console.log('등록 모드');
            response = await fetch('tables/notices', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(noticeData)
            });
        }
        
        console.log('응답 상태:', response.status);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('서버 응답 오류:', errorText);
            throw new Error('저장 실패: ' + errorText);
        }
        
        showMessage('success', editingNoticeId ? '공지사항이 수정되었습니다.' : '공지사항이 등록되었습니다.', 'notice-message');
        resetNoticeForm();
        loadNoticeList();
        
    } catch (error) {
        console.error('공지사항 저장 오류:', error);
        showMessage('error', '저장 중 오류가 발생했습니다.', 'notice-message');
    }
}

async function editNotice(noticeId) {
    try {
        const response = await fetch(`tables/notices/${noticeId}`);
        const notice = await response.json();
        
        document.getElementById('notice-id').value = notice.id;
        document.getElementById('notice-title').value = notice.title;
        document.getElementById('notice-content').innerHTML = notice.content || '';
        document.getElementById('notice-images').value = (notice.images || []).join('\n');
        document.getElementById('notice-videos').value = (notice.videos || []).join('\n');
        document.getElementById('notice-pinned').checked = notice.is_pinned || false;
        
        editingNoticeId = noticeId;
        document.getElementById('notice-form-title').textContent = '공지사항 수정';
        document.querySelector('#notice-form button[type="submit"]').innerHTML = '<i class="fas fa-save"></i> 수정';
        
        document.getElementById('notice-tab').scrollIntoView({ behavior: 'smooth' });
        
    } catch (error) {
        console.error('공지사항 불러오기 오류:', error);
        alert('공지사항을 불러올 수 없습니다.');
    }
}

async function deleteNotice(noticeId) {
    if (!confirm('이 공지사항을 삭제하시겠습니까?')) return;
    
    try {
        const response = await fetch(`tables/notices/${noticeId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) throw new Error('삭제 실패');
        
        showMessage('success', '공지사항이 삭제되었습니다.', 'notice-message');
        loadNoticeList();
        
    } catch (error) {
        console.error('공지사항 삭제 오류:', error);
        showMessage('error', '삭제 중 오류가 발생했습니다.', 'notice-message');
    }
}

function resetNoticeForm() {
    document.getElementById('notice-form').reset();
    document.getElementById('notice-id').value = '';
    document.getElementById('notice-content').innerHTML = '';
    editingNoticeId = null;
    document.getElementById('notice-form-title').textContent = '공지사항 등록';
    document.querySelector('#notice-form button[type="submit"]').innerHTML = '<i class="fas fa-save"></i> 등록';
}

// ===== Notice Editor Initialization =====
function initNoticeEditor() {
    // 색상 팔레트 생성
    const textColorGrid = document.getElementById('text-notice-color-grid');
    const bgColorGrid = document.getElementById('bg-notice-color-grid');
    
    if (textColorGrid) {
        textColorGrid.innerHTML = createColorSwatches('foreColor');
    }
    if (bgColorGrid) {
        bgColorGrid.innerHTML = createColorSwatches('backColor');
    }
}

// ===== Rich Text Editor Functions =====

function createRichEditor(textareaId, placeholder = '내용을 입력하세요') {
    const textarea = document.getElementById(textareaId);
    if (!textarea) return;
    
    // Create wrapper
    const wrapper = document.createElement('div');
    wrapper.className = 'rich-editor-wrapper';
    
    // Create toolbar
    const toolbar = document.createElement('div');
    toolbar.className = 'editor-toolbar';
    toolbar.innerHTML = `
        <select class="editor-select" onchange="formatText('fontSize', this.value); this.value='';">
            <option value="">글씨 크기</option>
            <option value="1">매우 작게</option>
            <option value="2">작게</option>
            <option value="3">보통</option>
            <option value="4">크게</option>
            <option value="5">매우 크게</option>
            <option value="6">특대</option>
            <option value="7">초특대</option>
        </select>
        
        <div class="editor-divider"></div>
        
        <button type="button" class="editor-btn" onclick="formatText('bold')" title="굵게">
            <i class="fas fa-bold"></i>
        </button>
        <button type="button" class="editor-btn" onclick="formatText('italic')" title="기울임">
            <i class="fas fa-italic"></i>
        </button>
        <button type="button" class="editor-btn" onclick="formatText('underline')" title="밑줄">
            <i class="fas fa-underline"></i>
        </button>
        <button type="button" class="editor-btn" onclick="formatText('strikeThrough')" title="취소선">
            <i class="fas fa-strikethrough"></i>
        </button>
        
        <div class="editor-divider"></div>
        
        <div class="color-palette-wrapper">
            <button type="button" class="color-palette-btn" onmousedown="saveSelection()" onclick="toggleColorPalette('text-${textareaId}')" title="글자 색상">
                <i class="fas fa-palette"></i> 글자 색상
            </button>
            <div id="text-${textareaId}" class="color-palette-dropdown">
                <div class="color-palette-label">글자 색상 선택</div>
                <div class="color-palette-grid">
                    ${createColorSwatches('foreColor')}
                </div>
            </div>
        </div>
        
        <div class="color-palette-wrapper">
            <button type="button" class="color-palette-btn" onmousedown="saveSelection()" onclick="toggleColorPalette('bg-${textareaId}')" title="배경 색상">
                <i class="fas fa-fill-drip"></i> 배경 색상
            </button>
            <div id="bg-${textareaId}" class="color-palette-dropdown">
                <div class="color-palette-label">배경 색상 선택</div>
                <div class="color-palette-grid">
                    ${createColorSwatches('backColor')}
                </div>
            </div>
        </div>
        
        <div class="editor-divider"></div>
        
        <button type="button" class="editor-btn" onclick="formatText('justifyLeft')" title="왼쪽 정렬">
            <i class="fas fa-align-left"></i>
        </button>
        <button type="button" class="editor-btn" onclick="formatText('justifyCenter')" title="가운데 정렬">
            <i class="fas fa-align-center"></i>
        </button>
        <button type="button" class="editor-btn" onclick="formatText('justifyRight')" title="오른쪽 정렬">
            <i class="fas fa-align-right"></i>
        </button>
        
        <div class="editor-divider"></div>
        
        <button type="button" class="editor-btn" onclick="formatText('insertUnorderedList')" title="글머리 기호">
            <i class="fas fa-list-ul"></i>
        </button>
        <button type="button" class="editor-btn" onclick="formatText('insertOrderedList')" title="번호 매기기">
            <i class="fas fa-list-ol"></i>
        </button>
        
        <div class="editor-divider"></div>
        
        <button type="button" class="editor-btn" onclick="formatText('removeFormat')" title="서식 지우기">
            <i class="fas fa-eraser"></i> 서식 지우기
        </button>
    `;
    
    // Create content editable div
    const editor = document.createElement('div');
    editor.className = 'rich-editor-content';
    editor.contentEditable = true;
    editor.setAttribute('data-placeholder', placeholder);
    editor.id = textareaId + '-editor';
    
    // Append elements
    wrapper.appendChild(toolbar);
    wrapper.appendChild(editor);
    
    // Replace textarea with editor
    textarea.style.display = 'none';
    textarea.parentNode.insertBefore(wrapper, textarea);
    
    // Sync editor content to textarea
    editor.addEventListener('input', () => {
        textarea.value = editor.innerHTML;
    });
    
    // Save selection on mouseup and keyup
    editor.addEventListener('mouseup', saveSelection);
    editor.addEventListener('keyup', saveSelection);
    
    // Set initial content if textarea has value
    if (textarea.value) {
        editor.innerHTML = textarea.value;
    }
    
    return editor;
}

// Global variable to store saved selection
let savedSelection = null;

function saveSelection() {
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
        savedSelection = selection.getRangeAt(0).cloneRange();
    }
}

function restoreSelection() {
    if (savedSelection) {
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(savedSelection);
    }
}

function formatText(command, value = null) {
    // Restore selection before applying command
    restoreSelection();
    
    // Ensure the editor is focused
    const activeEditor = document.querySelector('.rich-editor-content:focus');
    if (!activeEditor && savedSelection) {
        // Find the editor that contains the saved selection
        const editors = document.querySelectorAll('.rich-editor-content');
        for (let editor of editors) {
            if (editor.contains(savedSelection.startContainer)) {
                editor.focus();
                break;
            }
        }
    }
    
    // Apply the command
    document.execCommand(command, false, value);
    
    // Save selection again after formatting
    saveSelection();
}

function setEditorContent(textareaId, content) {
    const editor = document.getElementById(textareaId + '-editor');
    const textarea = document.getElementById(textareaId);
    if (editor && textarea) {
        editor.innerHTML = content || '';
        textarea.value = content || '';
    }
}

function getEditorContent(textareaId) {
    const textarea = document.getElementById(textareaId);
    return textarea ? textarea.value : '';
}

// ===== Initialize Rich Editors =====
function initRichEditors() {
    // CEO message
    createRichEditor('ceo-message-textarea', '대표자 인사말을 작성하세요');
    
    // Product description
    createRichEditor('product-description', '제품의 주요 특징과 장점을 설명하세요');
    
    // Blog content
    createRichEditor('blog-content', '블로그 본문 내용을 입력하세요');
    
    // Case description
    createRichEditor('case-description', '시공사례 설명을 입력하세요');
    
    // Resource description
    createRichEditor('resource-description', '자료에 대한 간단한 설명');
}

// ===== Color Palette Functions =====
const colorPalette = [
    // 기본 색상
    '#000000', '#434343', '#666666', '#999999', '#B7B7B7', '#CCCCCC', '#D9D9D9', '#FFFFFF',
    // 빨강 계열
    '#FF0000', '#FF9900', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#9900FF', '#FF00FF',
    // 파스텔
    '#FFE6E6', '#FFE6CC', '#FFFFCC', '#E6FFCC', '#CCFFFF', '#CCE5FF', '#E6CCFF', '#FFCCFF',
    // 진한 색
    '#CC0000', '#CC6600', '#CCCC00', '#00CC00', '#00CCCC', '#0000CC', '#6600CC', '#CC00CC',
    // 더 진한 색
    '#990000', '#994C00', '#999900', '#009900', '#009999', '#000099', '#4C0099', '#990099',
    // 토리사우나 브랜드 색상
    '#FF6B35', '#004E89', '#F77F00', '#28A745', '#E74C3C', '#3498DB', '#9B59B6', '#1ABC9C'
];

function createColorSwatches(command) {
    return colorPalette.map(color => 
        `<div class="color-swatch" 
              style="background-color: ${color};" 
              onclick="applyColor('${command}', '${color}')"
              title="${color}">
         </div>`
    ).join('');
}

function toggleColorPalette(paletteId) {
    // Save current selection before opening palette
    saveSelection();
    
    // Close all other palettes
    document.querySelectorAll('.color-palette-dropdown').forEach(dropdown => {
        if (dropdown.id !== paletteId) {
            dropdown.classList.remove('show');
        }
    });
    
    // Toggle current palette
    const palette = document.getElementById(paletteId);
    if (palette) {
        palette.classList.toggle('show');
    }
}

function applyColor(command, color) {
    // Apply color with saved selection
    formatText(command, color);
    
    // Close all palettes
    document.querySelectorAll('.color-palette-dropdown').forEach(dropdown => {
        dropdown.classList.remove('show');
    });
    
    // Focus back to editor
    const activeEditor = document.querySelector('.rich-editor-content:focus') || 
                         document.querySelector('.rich-editor-content');
    if (activeEditor) {
        activeEditor.focus();
    }
}

// Close color palettes when clicking outside
document.addEventListener('click', (e) => {
    if (!e.target.closest('.color-palette-wrapper')) {
        document.querySelectorAll('.color-palette-dropdown').forEach(dropdown => {
            dropdown.classList.remove('show');
        });
    }
});

// ===== Inquiry Management =====
async function loadInquiryList() {
    const listEl = document.getElementById('inquiry-list');
    const countEl = document.getElementById('inquiry-count');
    
    try {
        const response = await fetch('tables/inquiries?limit=100&sort=-created_at');
        
        if (!response.ok) {
            throw new Error('문의 로드 실패');
        }
        
        const result = await response.json();
        allInquiries = result.data;
        
        countEl.textContent = allInquiries.length;
        renderInquiryList();
        
    } catch (error) {
        console.error('문의 로드 오류:', error);
        listEl.innerHTML = '<div class="empty-state">문의를 불러올 수 없습니다.</div>';
    }
}

function renderInquiryList() {
    const listEl = document.getElementById('inquiry-list');
    
    let filteredInquiries = allInquiries;
    if (currentInquiryFilter !== 'all') {
        filteredInquiries = allInquiries.filter(inq => inq.status === currentInquiryFilter);
    }
    
    if (filteredInquiries.length === 0) {
        listEl.innerHTML = '<tr><td colspan="8" class="empty-state">문의가 없습니다.</td></tr>';
        return;
    }
    
    listEl.innerHTML = filteredInquiries.map((inquiry, index) => {
        const statusColor = inquiry.status === '미확인' ? '#e74c3c' : 
                           inquiry.status === '확인완료' ? '#f39c12' : '#27ae60';
        const date = new Date(inquiry.created_at).toLocaleDateString('ko-KR');
        const lockIcon = inquiry.is_locked ? '<i class="fas fa-lock" style="color: #e74c3c;"></i>' : '<i class="fas fa-lock-open" style="color: #27ae60;"></i>';
        const num = allInquiries.length - allInquiries.indexOf(inquiry);
        
        return `
            <tr class="board-row ${inquiry.is_locked ? 'locked-row' : ''}" onclick="toggleInquiryDetail('${inquiry.id}')">
                <td>${num}</td>
                <td><span class="category-badge">${escapeHtml(inquiry.product || '일반')}</span></td>
                <td class="text-left">
                    ${inquiry.is_locked ? '<i class="fas fa-lock" style="color: #e74c3c; margin-right: 0.5rem;"></i>' : ''}
                    <strong>${escapeHtml(inquiry.name)}</strong>님의 문의
                </td>
                <td>${escapeHtml(inquiry.name)}</td>
                <td><span class="status-badge" style="background: ${statusColor};">${escapeHtml(inquiry.status)}</span></td>
                <td>${lockIcon}</td>
                <td>${date}</td>
                <td>
                    <button onclick="event.stopPropagation(); openInquiryReplyModal('${inquiry.id}')" class="btn-sm btn-primary" title="${inquiry.admin_reply ? '답변 수정' : '답변 작성'}">
                        <i class="fas fa-reply"></i>
                    </button>
                    <button onclick="event.stopPropagation(); toggleInquiryLock('${inquiry.id}', ${!inquiry.is_locked})" class="btn-sm ${inquiry.is_locked ? 'btn-warning' : 'btn-secondary'}" title="${inquiry.is_locked ? '잠금 해제' : '잠금'}">
                        <i class="fas fa-${inquiry.is_locked ? 'unlock' : 'lock'}"></i>
                    </button>
                    <button onclick="event.stopPropagation(); deleteInquiry('${inquiry.id}')" class="btn-sm btn-danger" title="삭제">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
            <tr id="inquiry-detail-${inquiry.id}" class="detail-row" style="display: none;">
                <td colspan="8">
                    <div class="detail-content">
                        <div class="detail-section">
                            <div class="detail-header">
                                <i class="fas fa-info-circle"></i> 문의자 정보
                            </div>
                            <div class="detail-body">
                                <p><strong>이름:</strong> ${escapeHtml(inquiry.name)}</p>
                                <p><strong>연락처:</strong> ${escapeHtml(inquiry.phone)}</p>
                                <p><strong>이메일:</strong> ${escapeHtml(inquiry.email)}</p>
                                <p><strong>제품:</strong> ${escapeHtml(inquiry.product || '일반문의')}</p>
                                <p><strong>등록일:</strong> ${new Date(inquiry.created_at).toLocaleString('ko-KR')}</p>
                            </div>
                        </div>
                        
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
                                <i class="fas fa-exclamation-triangle"></i> 답변 대기 중
                            </div>
                        `}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function filterInquiries(status) {
    currentInquiryFilter = status;
    
    // Update button styles
    document.querySelectorAll('[id^="filter-"]').forEach(btn => {
        btn.style.opacity = '0.6';
    });
    document.getElementById('filter-' + status).style.opacity = '1';
    
    renderInquiryList();
}

function openInquiryReplyModal(inquiryId) {
    const inquiry = allInquiries.find(i => i.id === inquiryId);
    if (!inquiry) return;
    
    const reply = prompt(`${inquiry.name}님께 보낼 답변을 입력하세요:\n\n문의내용: ${inquiry.message}`, inquiry.admin_reply || '');
    
    if (reply !== null) {
        updateInquiryReply(inquiryId, reply);
    }
}

async function updateInquiryReply(inquiryId, reply) {
    try {
        const response = await fetch(`tables/inquiries/${inquiryId}`, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                admin_reply: reply,
                status: '답변완료'
            })
        });
        
        if (!response.ok) {
            throw new Error('답변 저장 실패');
        }
        
        alert('답변이 저장되었습니다.');
        loadInquiryList();
        
    } catch (error) {
        alert('답변 저장 중 오류가 발생했습니다: ' + error.message);
    }
}

async function updateInquiryStatus(inquiryId, status) {
    try {
        const response = await fetch(`tables/inquiries/${inquiryId}`, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({status})
        });
        
        if (!response.ok) {
            throw new Error('상태 업데이트 실패');
        }
        
        loadInquiryList();
        
    } catch (error) {
        alert('상태 업데이트 중 오류가 발생했습니다: ' + error.message);
    }
}

function toggleInquiryDetail(inquiryId) {
    const detailRow = document.getElementById('inquiry-detail-' + inquiryId);
    if (detailRow) {
        if (detailRow.style.display === 'none') {
            // Close all other details
            document.querySelectorAll('.detail-row').forEach(row => {
                row.style.display = 'none';
            });
            detailRow.style.display = 'table-row';
        } else {
            detailRow.style.display = 'none';
        }
    }
}

async function toggleInquiryLock(inquiryId, lock) {
    try {
        const response = await fetch(`tables/inquiries/${inquiryId}`, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({is_locked: lock})
        });
        
        if (!response.ok) {
            throw new Error('잠금 상태 변경 실패');
        }
        
        loadInquiryList();
        
    } catch (error) {
        alert('잠금 상태 변경 중 오류가 발생했습니다: ' + error.message);
    }
}

async function deleteInquiry(inquiryId) {
    if (!confirm('이 문의를 삭제하시겠습니까?')) {
        return;
    }
    
    try {
        const response = await fetch(`tables/inquiries/${inquiryId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            throw new Error('문의 삭제 실패');
        }
        
        alert('문의가 삭제되었습니다.');
        loadInquiryList();
        
    } catch (error) {
        alert('문의 삭제 중 오류가 발생했습니다: ' + error.message);
    }
}

// ===== Q&A Management =====
let currentFaqFilter = 'all';
let allQuestions = [];

async function loadFaqList() {
    const listEl = document.getElementById('faq-list');
    const countEl = document.getElementById('faq-count');
    
    try {
        const response = await fetch('tables/faq?limit=100&sort=-created_at');
        
        if (!response.ok) {
            throw new Error('질문 로드 실패');
        }
        
        const result = await response.json();
        allQuestions = result.data;
        
        countEl.textContent = allQuestions.length;
        renderFaqList();
        
    } catch (error) {
        console.error('질문 로드 오류:', error);
        listEl.innerHTML = '<div class="empty-state">질문을 불러올 수 없습니다.</div>';
    }
}

function renderFaqList() {
    const listEl = document.getElementById('faq-list');
    
    let filteredQuestions = allQuestions;
    if (currentFaqFilter !== 'all') {
        filteredQuestions = allQuestions.filter(q => q.status === currentFaqFilter);
    }
    
    if (filteredQuestions.length === 0) {
        listEl.innerHTML = '<tr><td colspan="8" class="empty-state">해당 상태의 질문이 없습니다.</td></tr>';
        return;
    }
    
    listEl.innerHTML = filteredQuestions.map((faq, index) => {
        const statusColor = faq.status === '미답변' ? '#e74c3c' : '#27ae60';
        const publishColor = faq.is_published ? '#27ae60' : '#95a5a6';
        const questionDate = new Date(faq.created_at).toLocaleDateString('ko-KR');
        const lockIcon = faq.is_locked ? '<i class="fas fa-lock" style="color: #e74c3c;"></i>' : '<i class="fas fa-lock-open" style="color: #27ae60;"></i>';
        const num = allQuestions.length - allQuestions.indexOf(faq);
        
        return `
            <tr class="board-row ${faq.is_locked ? 'locked-row' : ''}" onclick="toggleFaqDetail('${faq.id}')">
                <td>${num}</td>
                <td><span class="category-badge">${escapeHtml(faq.category || '기타')}</span></td>
                <td class="text-left">
                    ${faq.is_locked ? '<i class="fas fa-lock" style="color: #e74c3c; margin-right: 0.5rem;"></i>' : ''}
                    ${escapeHtml(faq.question)}
                </td>
                <td>${escapeHtml(faq.customer_name || '익명')}</td>
                <td><span class="status-badge" style="background: ${statusColor};">${escapeHtml(faq.status)}</span></td>
                <td>${lockIcon}</td>
                <td>${questionDate}</td>
                <td>
                    <button onclick="event.stopPropagation(); answerQuestion('${faq.id}')" class="btn-sm btn-primary" title="${faq.answer ? '답변 수정' : '답변 작성'}">
                        <i class="fas fa-reply"></i>
                    </button>
                    <button onclick="event.stopPropagation(); toggleFaqLock('${faq.id}', ${!faq.is_locked})" class="btn-sm ${faq.is_locked ? 'btn-warning' : 'btn-secondary'}" title="${faq.is_locked ? '잠금 해제' : '잠금'}">
                        <i class="fas fa-${faq.is_locked ? 'unlock' : 'lock'}"></i>
                    </button>
                    <button onclick="event.stopPropagation(); togglePublishQuestion('${faq.id}', ${!faq.is_published})" class="btn-sm ${faq.is_published ? 'btn-secondary' : 'btn-success'}" title="${faq.is_published ? '비공개' : '공개'}">
                        <i class="fas fa-${faq.is_published ? 'eye-slash' : 'eye'}"></i>
                    </button>
                    <button onclick="event.stopPropagation(); deleteQuestion('${faq.id}', '${escapeHtml(faq.question)}')" class="btn-sm btn-danger" title="삭제">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
            <tr id="faq-detail-${faq.id}" class="detail-row" style="display: none;">
                <td colspan="8">
                    <div class="detail-content">
                        <div class="detail-section">
                            <div class="detail-header">
                                <i class="fas fa-info-circle"></i> 질문자 정보
                            </div>
                            <div class="detail-body">
                                <p><strong>이름:</strong> ${escapeHtml(faq.customer_name || '익명')}</p>
                                <p><strong>이메일:</strong> ${escapeHtml(faq.customer_email || '이메일 없음')}</p>
                                <p><strong>카테고리:</strong> ${escapeHtml(faq.category || '기타')}</p>
                                <p><strong>등록일:</strong> ${new Date(faq.created_at).toLocaleString('ko-KR')}</p>
                                <p><strong>공개 상태:</strong> ${faq.is_published ? '공개' : '비공개'}</p>
                                <p><strong>조회수:</strong> ${faq.views || 0}회</p>
                            </div>
                        </div>
                        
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
                                    ${faq.answered_at ? `<span style="margin-left: auto; font-weight: normal; font-size: 0.9rem;">${new Date(faq.answered_at).toLocaleString('ko-KR')}</span>` : ''}
                                </div>
                                <div class="detail-body">
                                    ${escapeHtml(faq.answer).replace(/\n/g, '<br>')}
                                </div>
                            </div>
                        ` : `
                            <div class="detail-section no-answer">
                                <i class="fas fa-exclamation-triangle"></i> 답변 대기 중
                            </div>
                        `}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function filterFaqByStatus(status) {
    currentFaqFilter = status;
    
    // Update button styles
    document.querySelectorAll('[id^="faq-filter-"]').forEach(btn => {
        btn.style.opacity = '0.6';
    });
    document.getElementById('faq-filter-' + status).style.opacity = '1';
    
    renderFaqList();
}

function toggleFaqDetail(faqId) {
    const detailRow = document.getElementById('faq-detail-' + faqId);
    if (detailRow) {
        if (detailRow.style.display === 'none') {
            // Close all other details
            document.querySelectorAll('.detail-row').forEach(row => {
                row.style.display = 'none';
            });
            detailRow.style.display = 'table-row';
        } else {
            detailRow.style.display = 'none';
        }
    }
}

async function toggleFaqLock(faqId, lock) {
    try {
        const response = await fetch(`tables/faq/${faqId}`, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({is_locked: lock})
        });
        
        if (!response.ok) {
            throw new Error('잠금 상태 변경 실패');
        }
        
        loadFaqList();
        
    } catch (error) {
        alert('잠금 상태 변경 중 오류가 발생했습니다: ' + error.message);
    }
}

function answerQuestion(faqId) {
    const question = allQuestions.find(q => q.id === faqId);
    if (!question) return;
    
    const currentAnswer = question.answer || '';
    const answer = prompt(
        `질문: ${question.question}\n\n질문자: ${question.customer_name}\n이메일: ${question.customer_email}\n\n답변 내용을 입력하세요:`,
        currentAnswer
    );
    
    if (answer !== null && answer.trim() !== '') {
        updateQuestionAnswer(faqId, answer.trim());
    }
}

async function updateQuestionAnswer(faqId, answer) {
    try {
        const response = await fetch(`tables/faq/${faqId}`, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                answer: answer,
                status: '답변완료',
                answered_at: Date.now()
            })
        });
        
        if (!response.ok) {
            throw new Error('답변 저장 실패');
        }
        
        alert('답변이 저장되었습니다.');
        loadFaqList();
        
    } catch (error) {
        alert('답변 저장 중 오류가 발생했습니다: ' + error.message);
    }
}

async function toggleFaqLock(faqId, lock) {
    try {
        const response = await fetch(`tables/faq/${faqId}`, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({is_locked: lock})
        });
        
        if (!response.ok) {
            throw new Error('잠금 상태 변경 실패');
        }
        
        loadFaqList();
        
    } catch (error) {
        alert('잠금 상태 변경 중 오류가 발생했습니다: ' + error.message);
    }
}

async function togglePublishQuestion(faqId, publish) {
    try {
        const response = await fetch(`tables/faq/${faqId}`, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                is_published: publish
            })
        });
        
        if (!response.ok) {
            throw new Error('공개 상태 변경 실패');
        }
        
        loadFaqList();
        
    } catch (error) {
        alert('공개 상태 변경 중 오류가 발생했습니다: ' + error.message);
    }
}

async function deleteQuestion(faqId, question) {
    if (!confirm(`"${question}" 질문을 삭제하시겠습니까?`)) {
        return;
    }
    
    try {
        const response = await fetch(`tables/faq/${faqId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            throw new Error('질문 삭제 실패');
        }
        
        alert('질문이 삭제되었습니다.');
        loadFaqList();
        
    } catch (error) {
        alert('질문 삭제 중 오류가 발생했습니다: ' + error.message);
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
