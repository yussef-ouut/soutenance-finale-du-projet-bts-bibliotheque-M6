<?php
require_once __DIR__ . '/../backend/config/database.php';
header('Content-Type: application/json; charset=utf-8');
$db = Database::getInstance()->getConnection();
$reports = $db->query("SELECT * FROM rapports ORDER BY id DESC")->fetchAll(PDO::FETCH_ASSOC);
echo json_encode($reports, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
