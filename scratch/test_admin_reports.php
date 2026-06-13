<?php
require_once __DIR__ . '/../backend/config/database.php';
require_once __DIR__ . '/../backend/models/Report.php';
require_once __DIR__ . '/../backend/utils/JwtUtils.php';

header('Content-Type: application/json; charset=utf-8');

$db = Database::getInstance()->getConnection();

// Seed un rapport test si la table est vide
$count = (int) $db->query('SELECT COUNT(*) FROM rapports')->fetchColumn();
if ($count === 0) {
    $student = $db->query("SELECT id FROM utilisateurs WHERE role = 'etudiant' LIMIT 1")->fetchColumn();
    $project = $db->query('SELECT id FROM projets LIMIT 1')->fetchColumn();
    if ($student && $project) {
        $stmt = $db->prepare("INSERT INTO rapports (titre, type, date_depot, statut, id_projet, id_etudiant, chemin_fichier) VALUES (?, 'projet', CURDATE(), 'en_attente', ?, ?, ?)");
        $stmt->execute(['Rapport test admin', $project, $student, '/uploads/reports/test_sample.pdf']);
    }
}

$report = new Report();
$rows = $report->readAllForAdmin()->fetchAll(PDO::FETCH_ASSOC);

echo json_encode([
    'count' => count($rows),
    'reports' => $rows,
], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
