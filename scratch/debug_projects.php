<?php
require_once __DIR__ . '/../backend/config/database.php';

header('Content-Type: application/json; charset=utf-8');

$db = Database::getInstance()->getConnection();

$projects = $db->query("SELECT id, titre, etat, visibilite, id_etudiant, created_at FROM projets ORDER BY id DESC LIMIT 20")->fetchAll(PDO::FETCH_ASSOC);
$users = $db->query("SELECT id, nom, email, role FROM utilisateurs ORDER BY id DESC LIMIT 10")->fetchAll(PDO::FETCH_ASSOC);

echo json_encode(['projects' => $projects, 'users' => $users], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
