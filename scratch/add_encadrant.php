<?php
require_once __DIR__ . '/../backend/config/database.php';
require_once __DIR__ . '/../backend/models/User.php';
require_once __DIR__ . '/../backend/utils/Security.php';

$nom = 'Mohammed Bounagi';
$email = 'mohammed.bounagi@pfehub.com';
$password = 'Encadrant2026!';
$role = 'encadrant';

$user = new User();
$user->email = $email;

if ($user->emailExists()) {
    echo json_encode([
        'status' => 'exists',
        'message' => 'Un utilisateur avec cet email existe déjà.',
        'email' => $email,
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    exit(0);
}

$user->nom = $nom;
$user->mot_de_passe = Security::hashPassword($password);
$user->role = $role;

if ($user->create()) {
    echo json_encode([
        'status' => 'created',
        'nom' => $nom,
        'email' => $email,
        'password' => $password,
        'role' => $role,
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
} else {
    echo json_encode(['status' => 'error', 'message' => 'Échec de la création'], JSON_PRETTY_PRINT);
    exit(1);
}
