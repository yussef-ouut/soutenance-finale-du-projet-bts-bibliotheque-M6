<?php
require_once __DIR__ . '/../backend/config/database.php';
header('Content-Type: application/json; charset=utf-8');
$db = Database::getInstance()->getConnection();
try {
    $count = $db->query("SELECT COUNT(*) as c FROM rapports")->fetch()['c'];
    $cols = $db->query("SHOW COLUMNS FROM rapports")->fetchAll(PDO::FETCH_COLUMN);
    $reports = $db->query("SELECT * FROM rapports ORDER BY id DESC LIMIT 10")->fetchAll(PDO::FETCH_ASSOC);
    $uploadDir = __DIR__ . '/../backend/uploads/reports/';
    $files = file_exists($uploadDir) ? array_values(array_diff(scandir($uploadDir), ['.', '..'])) : [];
    echo json_encode(compact('count', 'cols', 'reports', 'files'), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
