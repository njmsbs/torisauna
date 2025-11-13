<?php
// Railway 데이터베이스 초기화 스크립트
// 배포 후 https://your-app.up.railway.app/init_db.php 접속하여 실행
// 실행 후 반드시 이 파일을 삭제하세요!

error_reporting(E_ALL);
ini_set('display_errors', 1);

// Railway 환경 변수에서 DB 정보 가져오기
$host = getenv('MYSQLHOST') ?: 'localhost';
$port = getenv('MYSQLPORT') ?: '3306';
$user = getenv('MYSQLUSER') ?: 'root';
$pass = getenv('MYSQLPASSWORD') ?: '';
$dbname = getenv('MYSQLDATABASE') ?: 'railway';

echo "<!DOCTYPE html><html><head><meta charset='UTF-8'><title>데이터베이스 초기화</title>";
echo "<style>body{font-family:Arial,sans-serif;max-width:800px;margin:50px auto;padding:20px;} h1{color:#333;} .success{color:green;} .error{color:red;} .warning{color:orange;}</style></head><body>";
echo "<h1>🚂 토리사우나 데이터베이스 초기화</h1><hr>";

try {
    $dsn = "mysql:host=$host;port=$port;dbname=$dbname;charset=utf8mb4";
    $db = new PDO($dsn, $user, $pass);
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "<p class='success'>✅ 데이터베이스 연결 성공!</p>";
    echo "<p>Host: $host:$port</p>";
    echo "<p>Database: $dbname</p><hr>";
} catch (PDOException $e) {
    die("<p class='error'>❌ 데이터베이스 연결 실패: " . $e->getMessage() . "</p></body></html>");
}

// SQL 테이블 생성
$tables = [
    "company_info" => "CREATE TABLE IF NOT EXISTS `company_info` (
        `id` VARCHAR(255) PRIMARY KEY,
        `ceo_name` VARCHAR(255) DEFAULT NULL,
        `ceo_message` TEXT DEFAULT NULL,
        `ceo_image` TEXT DEFAULT NULL,
        `office_address` TEXT DEFAULT NULL,
        `office_images` TEXT DEFAULT NULL,
        `factory_address` TEXT DEFAULT NULL,
        `factory_images` TEXT DEFAULT NULL,
        `created_at` BIGINT DEFAULT 0,
        `updated_at` BIGINT DEFAULT 0,
        `deleted` TINYINT(1) DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
    
    "products" => "CREATE TABLE IF NOT EXISTS `products` (
        `id` VARCHAR(255) PRIMARY KEY,
        `name` VARCHAR(255) NOT NULL,
        `category` VARCHAR(100) DEFAULT NULL,
        `description` TEXT DEFAULT NULL,
        `price` VARCHAR(100) DEFAULT NULL,
        `images` TEXT DEFAULT NULL,
        `specifications` TEXT DEFAULT NULL,
        `display_order` INT DEFAULT 0,
        `is_featured` TINYINT(1) DEFAULT 0,
        `created_at` BIGINT DEFAULT 0,
        `updated_at` BIGINT DEFAULT 0,
        `deleted` TINYINT(1) DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
    
    "blog_posts" => "CREATE TABLE IF NOT EXISTS `blog_posts` (
        `id` VARCHAR(255) PRIMARY KEY,
        `title` VARCHAR(500) NOT NULL,
        `category` VARCHAR(100) DEFAULT NULL,
        `excerpt` TEXT DEFAULT NULL,
        `content` LONGTEXT DEFAULT NULL,
        `author` VARCHAR(255) DEFAULT NULL,
        `images` TEXT DEFAULT NULL,
        `tags` TEXT DEFAULT NULL,
        `published_date` BIGINT DEFAULT 0,
        `views` INT DEFAULT 0,
        `created_at` BIGINT DEFAULT 0,
        `updated_at` BIGINT DEFAULT 0,
        `deleted` TINYINT(1) DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
    
    "case_studies" => "CREATE TABLE IF NOT EXISTS `case_studies` (
        `id` VARCHAR(255) PRIMARY KEY,
        `title` VARCHAR(500) NOT NULL,
        `client` VARCHAR(255) DEFAULT NULL,
        `category` VARCHAR(100) DEFAULT NULL,
        `description` TEXT DEFAULT NULL,
        `challenge` TEXT DEFAULT NULL,
        `solution` TEXT DEFAULT NULL,
        `results` TEXT DEFAULT NULL,
        `images` TEXT DEFAULT NULL,
        `published_date` BIGINT DEFAULT 0,
        `created_at` BIGINT DEFAULT 0,
        `updated_at` BIGINT DEFAULT 0,
        `deleted` TINYINT(1) DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
    
    "resources" => "CREATE TABLE IF NOT EXISTS `resources` (
        `id` VARCHAR(255) PRIMARY KEY,
        `title` VARCHAR(500) NOT NULL,
        `category` VARCHAR(100) DEFAULT NULL,
        `description` TEXT DEFAULT NULL,
        `file_url` TEXT DEFAULT NULL,
        `file_type` VARCHAR(100) DEFAULT NULL,
        `file_size` VARCHAR(100) DEFAULT NULL,
        `downloads` INT DEFAULT 0,
        `published_date` BIGINT DEFAULT 0,
        `created_at` BIGINT DEFAULT 0,
        `updated_at` BIGINT DEFAULT 0,
        `deleted` TINYINT(1) DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
    
    "notices" => "CREATE TABLE IF NOT EXISTS `notices` (
        `id` VARCHAR(255) PRIMARY KEY,
        `title` VARCHAR(500) NOT NULL,
        `content` LONGTEXT DEFAULT NULL,
        `author` VARCHAR(255) DEFAULT NULL,
        `images` TEXT DEFAULT NULL,
        `videos` TEXT DEFAULT NULL,
        `is_pinned` TINYINT(1) DEFAULT 0,
        `views` INT DEFAULT 0,
        `created_at` BIGINT DEFAULT 0,
        `updated_at` BIGINT DEFAULT 0,
        `deleted` TINYINT(1) DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
    
    "inquiries" => "CREATE TABLE IF NOT EXISTS `inquiries` (
        `id` VARCHAR(255) PRIMARY KEY,
        `name` VARCHAR(255) NOT NULL,
        `phone` VARCHAR(50) NOT NULL,
        `email` VARCHAR(255) DEFAULT NULL,
        `company` VARCHAR(255) DEFAULT NULL,
        `message` TEXT NOT NULL,
        `status` VARCHAR(50) DEFAULT 'pending',
        `is_private` TINYINT(1) DEFAULT 0,
        `password` VARCHAR(255) DEFAULT NULL,
        `admin_reply` TEXT DEFAULT NULL,
        `created_at` BIGINT DEFAULT 0,
        `updated_at` BIGINT DEFAULT 0,
        `deleted` TINYINT(1) DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
    
    "faq" => "CREATE TABLE IF NOT EXISTS `faq` (
        `id` VARCHAR(255) PRIMARY KEY,
        `category` VARCHAR(100) DEFAULT NULL,
        `question` TEXT NOT NULL,
        `answer` TEXT NOT NULL,
        `author_name` VARCHAR(255) DEFAULT NULL,
        `author_email` VARCHAR(255) DEFAULT NULL,
        `is_private` TINYINT(1) DEFAULT 0,
        `password` VARCHAR(255) DEFAULT NULL,
        `is_published` TINYINT(1) DEFAULT 1,
        `admin_reply` TEXT DEFAULT NULL,
        `views` INT DEFAULT 0,
        `created_at` BIGINT DEFAULT 0,
        `updated_at` BIGINT DEFAULT 0,
        `deleted` TINYINT(1) DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
];

echo "<h2>테이블 생성 중...</h2>";
$success = 0;
foreach ($tables as $name => $sql) {
    try {
        $db->exec($sql);
        echo "<p class='success'>✅ $name 테이블 생성 성공</p>";
        $success++;
    } catch (PDOException $e) {
        echo "<p class='warning'>⚠️ $name 테이블: " . $e->getMessage() . "</p>";
    }
}

// 초기 데이터
echo "<hr><h2>초기 데이터 삽입 중...</h2>";
$initData = "INSERT INTO `company_info` (`id`, `ceo_name`, `ceo_message`, `office_address`, `factory_address`, `office_images`, `factory_images`, `created_at`, `updated_at`, `deleted`) 
VALUES ('default', '남종명', '<h2 style=\"color: #2c3e50; margin-bottom: 1rem;\">토리사우나를 방문해 주셔서 감사합니다</h2><p style=\"line-height: 1.8; color: #555; margin-bottom: 1rem;\">저희 토리사우나는 2010년 설립 이래, 대한민국 최고의 프리미엄 사우나 부스 제조 전문 기업으로 성장해 왔습니다.</p><p style=\"line-height: 1.8; color: #555; margin-bottom: 1rem;\">고객 여러분의 건강과 웰빙을 최우선으로 생각하며, 최고 품질의 제품과 서비스를 제공하기 위해 끊임없이 노력하고 있습니다.</p><p style=\"line-height: 1.8; color: #555; margin-bottom: 1rem;\">앞으로도 혁신적인 기술과 세심한 품질 관리로 고객 여러분께 최상의 가치를 전달하겠습니다.</p><p style=\"line-height: 1.8; color: #555; margin-top: 2rem; font-weight: 600;\">토리사우나 대표이사 남종명</p>', '인천광역시 부평구 장제로 45 현대더로프트 103동 905호', '인천광역시 서구 원석로 90번길 7', '[]', '[]', " . (time() * 1000) . ", " . (time() * 1000) . ", 0)
ON DUPLICATE KEY UPDATE `ceo_name` = '남종명'";

try {
    $db->exec($initData);
    echo "<p class='success'>✅ 회사 정보 초기 데이터 삽입 성공</p>";
} catch (PDOException $e) {
    echo "<p class='warning'>⚠️ 초기 데이터: " . $e->getMessage() . "</p>";
}

// 테이블 목록 확인
echo "<hr><h2>생성된 테이블 목록:</h2><ul>";
$stmt = $db->query("SHOW TABLES");
while ($row = $stmt->fetch(PDO::FETCH_NUM)) {
    echo "<li>✅ " . $row[0] . "</li>";
}
echo "</ul>";

echo "<hr><h1 class='success'>🎉 데이터베이스 초기화 완료!</h1>";
echo "<p><strong>성공:</strong> $success개 테이블 생성</p>";
echo "<p class='error'><strong>⚠️ 보안 주의:</strong> 이 파일(init_db.php)을 반드시 삭제하세요!</p>";
echo "<p>Railway 대시보드에서 또는 Git 저장소에서 이 파일을 삭제해주세요.</p>";
echo "</body></html>";
?>
