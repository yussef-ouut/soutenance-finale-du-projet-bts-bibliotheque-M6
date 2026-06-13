<?php

function handleCors() {
    // Permettre tous les origines en développement
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '*';
    
    // En production, restreindre aux origines autorisées
    $allowedOrigins = [
        'http://localhost:3000',
        'http://localhost:5173',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:5173'
    ];
    
    // CORS Configuration for PFE Hub API
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
    header('Access-Control-Expose-Headers: Authorization');

    // Handle preflight requests
    if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
        header('HTTP/1.1 200 OK');
        exit();
    }
    
    header("Access-Control-Max-Age: 86400");
}
