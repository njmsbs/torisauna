<?php
require_once 'config.php';

// URL 파라미터 파싱
$requestUri = $_SERVER['REQUEST_URI'];
$scriptName = dirname($_SERVER['SCRIPT_NAME']);

// API 경로 추출
$path = str_replace($scriptName, '', $requestUri);
$path = parse_url($path, PHP_URL_PATH);
$path = trim($path, '/');

// 'tables/' 접두사 제거
if (strpos($path, 'tables/') === 0) {
    $path = substr($path, 7);
}

$segments = explode('/', $path);
$tableName = $segments[0] ?? '';
$recordId = $segments[1] ?? null;

$method = $_SERVER['REQUEST_METHOD'];

// 요청 본문 파싱
$input = json_decode(file_get_contents('php://input'), true);

// 라우팅
try {
    $db = getDB();
    
    switch ($method) {
        case 'GET':
            if ($recordId) {
                // GET /tables/{table}/{id} - 단일 레코드 조회
                getRecord($db, $tableName, $recordId);
            } else {
                // GET /tables/{table} - 레코드 목록 조회 (페이징)
                listRecords($db, $tableName, $_GET);
            }
            break;
            
        case 'POST':
            // POST /tables/{table} - 레코드 생성
            createRecord($db, $tableName, $input);
            break;
            
        case 'PUT':
            // PUT /tables/{table}/{id} - 레코드 전체 수정
            updateRecord($db, $tableName, $recordId, $input, false);
            break;
            
        case 'PATCH':
            // PATCH /tables/{table}/{id} - 레코드 부분 수정
            updateRecord($db, $tableName, $recordId, $input, true);
            break;
            
        case 'DELETE':
            // DELETE /tables/{table}/{id} - 레코드 삭제
            deleteRecord($db, $tableName, $recordId);
            break;
            
        default:
            sendError('Method not allowed', 405);
    }
} catch (Exception $e) {
    sendError($e->getMessage(), 500);
}

// 레코드 목록 조회
function listRecords($db, $table, $params) {
    $page = isset($params['page']) ? max(1, intval($params['page'])) : 1;
    $limit = isset($params['limit']) ? min(100, max(1, intval($params['limit']))) : 100;
    $offset = ($page - 1) * $limit;
    
    $search = $params['search'] ?? '';
    $sort = $params['sort'] ?? 'created_at';
    $order = isset($params['order']) && strtoupper($params['order']) === 'ASC' ? 'ASC' : 'DESC';
    
    // 검색 조건
    $whereClause = "deleted = 0";
    $searchParams = [];
    
    if (!empty($search)) {
        // 간단한 전체 검색 (필요에 따라 수정)
        $whereClause .= " AND (title LIKE :search OR content LIKE :search OR name LIKE :search)";
        $searchParams[':search'] = '%' . $search . '%';
    }
    
    // 전체 개수 조회
    $countStmt = $db->prepare("SELECT COUNT(*) as total FROM `$table` WHERE $whereClause");
    $countStmt->execute($searchParams);
    $total = $countStmt->fetch()['total'];
    
    // 데이터 조회
    $sql = "SELECT * FROM `$table` WHERE $whereClause ORDER BY `$sort` $order LIMIT :limit OFFSET :offset";
    $stmt = $db->prepare($sql);
    
    foreach ($searchParams as $key => $value) {
        $stmt->bindValue($key, $value);
    }
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
    
    $stmt->execute();
    $data = $stmt->fetchAll();
    
    // JSON 배열 필드 디코딩
    $data = array_map('decodeArrayFields', $data);
    
    sendJSON([
        'data' => $data,
        'total' => $total,
        'page' => $page,
        'limit' => $limit,
        'table' => $table
    ]);
}

// 단일 레코드 조회
function getRecord($db, $table, $id) {
    $stmt = $db->prepare("SELECT * FROM `$table` WHERE id = :id AND deleted = 0");
    $stmt->execute([':id' => $id]);
    $record = $stmt->fetch();
    
    if (!$record) {
        sendError('Record not found', 404);
    }
    
    sendJSON(decodeArrayFields($record));
}

// 레코드 생성
function createRecord($db, $table, $data) {
    if (!$data) {
        sendError('Invalid input data', 400);
    }
    
    // 시스템 필드 추가
    $data['id'] = generateUUID();
    $data['created_at'] = time() * 1000;
    $data['updated_at'] = time() * 1000;
    $data['deleted'] = 0;
    
    // 배열 필드 인코딩
    $data = encodeArrayFields($data);
    
    // INSERT 쿼리 생성
    $columns = array_keys($data);
    $placeholders = array_map(function($col) { return ":$col"; }, $columns);
    
    $sql = "INSERT INTO `$table` (" . implode(', ', $columns) . ") VALUES (" . implode(', ', $placeholders) . ")";
    
    $stmt = $db->prepare($sql);
    
    foreach ($data as $key => $value) {
        $stmt->bindValue(":$key", $value);
    }
    
    $stmt->execute();
    
    // 생성된 레코드 반환
    getRecord($db, $table, $data['id']);
}

// 레코드 수정
function updateRecord($db, $table, $id, $data, $isPatch) {
    if (!$id || !$data) {
        sendError('Invalid input data', 400);
    }
    
    // 기존 레코드 확인
    $stmt = $db->prepare("SELECT * FROM `$table` WHERE id = :id AND deleted = 0");
    $stmt->execute([':id' => $id]);
    $existing = $stmt->fetch();
    
    if (!$existing) {
        sendError('Record not found', 404);
    }
    
    // PATCH: 기존 데이터와 병합
    if ($isPatch) {
        $data = array_merge($existing, $data);
    }
    
    // 시스템 필드 업데이트
    $data['updated_at'] = time() * 1000;
    unset($data['id']);
    unset($data['created_at']);
    
    // 배열 필드 인코딩
    $data = encodeArrayFields($data);
    
    // UPDATE 쿼리 생성
    $sets = array_map(function($col) { return "`$col` = :$col"; }, array_keys($data));
    $sql = "UPDATE `$table` SET " . implode(', ', $sets) . " WHERE id = :id";
    
    $stmt = $db->prepare($sql);
    $stmt->bindValue(':id', $id);
    
    foreach ($data as $key => $value) {
        $stmt->bindValue(":$key", $value);
    }
    
    $stmt->execute();
    
    // 수정된 레코드 반환
    getRecord($db, $table, $id);
}

// 레코드 삭제 (Soft Delete)
function deleteRecord($db, $table, $id) {
    if (!$id) {
        sendError('Invalid record ID', 400);
    }
    
    $stmt = $db->prepare("UPDATE `$table` SET deleted = 1, updated_at = :updated_at WHERE id = :id");
    $stmt->execute([
        ':id' => $id,
        ':updated_at' => time() * 1000
    ]);
    
    if ($stmt->rowCount() === 0) {
        sendError('Record not found', 404);
    }
    
    http_response_code(204);
    exit();
}

// 배열 필드 디코딩 (JSON → PHP 배열)
function decodeArrayFields($record) {
    $arrayFields = ['images', 'videos', 'office_images', 'factory_images'];
    
    foreach ($arrayFields as $field) {
        if (isset($record[$field]) && is_string($record[$field])) {
            $decoded = json_decode($record[$field], true);
            $record[$field] = $decoded !== null ? $decoded : [];
        }
    }
    
    return $record;
}

// 배열 필드 인코딩 (PHP 배열 → JSON)
function encodeArrayFields($record) {
    $arrayFields = ['images', 'videos', 'office_images', 'factory_images'];
    
    foreach ($arrayFields as $field) {
        if (isset($record[$field]) && is_array($record[$field])) {
            $record[$field] = json_encode($record[$field], JSON_UNESCAPED_UNICODE);
        }
    }
    
    return $record;
}
?>
