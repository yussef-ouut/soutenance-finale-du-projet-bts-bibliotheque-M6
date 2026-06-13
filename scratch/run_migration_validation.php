<?php
require_once __DIR__ . '/../backend/config/database.php';

header('Content-Type: application/json; charset=utf-8');

try {
    $db = Database::getInstance()->getConnection();

    $db->exec("ALTER TABLE projets MODIFY etat ENUM('en_attente', 'valide', 'refuse', 'en_cours', 'termine') DEFAULT 'en_attente'");

    $fixed = $db->exec("UPDATE projets SET etat = 'en_attente' WHERE etat = '' OR etat IS NULL OR etat = 'en_cours' AND visibilite = 'prive'");

    $pending = $db->query("SELECT id, titre, etat, visibilite FROM projets WHERE etat IN ('en_attente', 'attente', 'en_cours') OR etat = ''")->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'status' => 'ok',
        'message' => 'Migration appliquée',
        'rows_updated' => $fixed,
        'pending_projects' => $pending,
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()], JSON_PRETTY_PRINT);
}
