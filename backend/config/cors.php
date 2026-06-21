<?php
/**
 * FICHIER : cors.php
 * RÔLE : Configuration des règles CORS (Cross-Origin Resource Sharing)
 * BUT : Ce fichier permet au frontend React (sur un autre port/domaine) de
 *       communiquer avec l'API PHP. Sans CORS, le navigateur bloquerait
 *       toutes les requêtes entre le frontend et le backend car ils sont
 *       sur des origines différentes (ex: localhost:5173 → localhost/api).
 */

// Fonction qui configure et applique les en-têtes CORS sur chaque requête
function handleCors() {
    // Récupère l'origine de la requête (le domaine du frontend) ou '*' par défaut
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '*';
    
    // Liste des origines autorisées à accéder à l'API (ports de développement React/Vite)
    $allowedOrigins = [
        'http://localhost:3000',     // React avec Create React App (port par défaut)
        'http://localhost:5173',     // React avec Vite (port par défaut)
        'http://127.0.0.1:3000',    // Même chose mais avec l'adresse IP au lieu de localhost
        'http://127.0.0.1:5173'     // Même chose pour Vite avec adresse IP
    ];
    
    // Envoie l'en-tête qui autorise l'origine du frontend à accéder à l'API
    header('Access-Control-Allow-Origin: ' . $origin);
    // Définit les méthodes HTTP autorisées pour les requêtes cross-origin
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    // Définit les en-têtes HTTP que le frontend peut envoyer dans ses requêtes
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
    // Permet au frontend de lire l'en-tête Authorization dans les réponses
    header('Access-Control-Expose-Headers: Authorization');

    // Gestion des requêtes "preflight" (OPTIONS)
    // Le navigateur envoie automatiquement une requête OPTIONS avant certaines requêtes
    // pour vérifier si le serveur autorise la requête réelle
    if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
        // Répond 200 OK pour confirmer que la requête est autorisée
        header('HTTP/1.1 200 OK');
        // Arrête l'exécution car la requête preflight ne nécessite pas de traitement
        exit();
    }
    
    // Met en cache la réponse CORS pendant 24h (86400 secondes)
    // Cela évite au navigateur de renvoyer des requêtes preflight à chaque fois
    header("Access-Control-Max-Age: 86400");
}
