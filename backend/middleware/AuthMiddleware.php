<?php
/**
 * FICHIER : AuthMiddleware.php
 * RÔLE : Middleware d'authentification et d'autorisation
 * BUT : Ce fichier intercepte les requêtes API pour vérifier que l'utilisateur
 *       est authentifié (via un token JWT valide) et qu'il a les permissions
 *       nécessaires pour accéder à la ressource demandée. Il gère aussi
 *       la limitation du nombre de requêtes (rate limiting) et la journalisation
 *       des activités des utilisateurs.
 */

// Inclusion de la classe utilitaire pour la gestion des tokens JWT
require_once __DIR__ . '/../utils/JwtUtils.php';
// Inclusion de la classe utilitaire pour les réponses JSON sécurisées
require_once __DIR__ . '/../utils/Security.php';

// Classe middleware qui protège les routes de l'API
class AuthMiddleware {
    
    /**
     * Méthode d'authentification : vérifie que le token JWT est présent et valide
     * Retourne les données du payload JWT si le token est correct
     */
    public static function authenticate() {
        // Récupère tous les en-têtes HTTP de la requête
        $headers = getallheaders();
        // Extrait le token depuis l'en-tête Authorization (ex: "Bearer eyJhbG...")
        $token = $headers['Authorization'] ?? '';
        // Supprime le préfixe "Bearer " pour ne garder que le token pur
        $token = str_replace('Bearer ', '', $token);
        
        // Si aucun token n'est fourni, renvoie une erreur 401 (Non autorisé)
        if (empty($token)) {
            Security::jsonResponse(['message' => 'Token requis'], 401);
            exit;
        }
        
        // Vérifie la validité du token (signature, expiration, etc.)
        if (!JwtUtils::verify($token)) {
            // Si le token est invalide ou expiré, renvoie une erreur 401
            Security::jsonResponse(['message' => 'Token invalide'], 401);
            exit;
        }
        
        // Token valide : retourne les données contenues dans le payload du JWT
        return JwtUtils::getPayload($token);
    }
    
    /**
     * Méthode d'autorisation : vérifie que l'utilisateur a le rôle requis
     * @param string $requiredRole - Le rôle nécessaire (ex: 'professeur', 'etudiant')
     * Les administrateurs ont accès à tout par défaut
     */
    public static function authorize($requiredRole) {
        // D'abord, authentifie l'utilisateur et récupère ses données
        $payload = self::authenticate();
        // Extrait le rôle de l'utilisateur depuis le payload du token
        $userRole = $payload['data']['role'] ?? '';
        
        // Vérifie si le rôle correspond OU si l'utilisateur est administrateur
        // Les administrateurs ont un accès total à toutes les ressources
        if ($userRole !== $requiredRole && $userRole !== 'administrateur') {
            // Si le rôle ne correspond pas, renvoie une erreur 403 (Interdit)
            Security::jsonResponse(['message' => 'Permissions insuffisantes'], 403);
            exit;
        }
        
        // Autorisation accordée : retourne les données du payload
        return $payload;
    }
    
    /**
     * Méthode de limitation de requêtes (Rate Limiting)
     * Empêche un utilisateur d'envoyer trop de requêtes en peu de temps
     * @param int $maxRequests - Nombre maximum de requêtes autorisées (défaut: 100)
     * @param int $windowMinutes - Fenêtre de temps en minutes (défaut: 60 min = 1h)
     */
    public static function rateLimit($maxRequests = 100, $windowMinutes = 60) {
        // Récupère l'adresse IP du client pour l'identifier
        $clientIp = $_SERVER['REMOTE_ADDR'];
        // Crée une clé unique en session basée sur l'IP du client
        $key = "rate_limit_" . $clientIp;
        
        // Si c'est la première requête de ce client, initialise le compteur
        if (!isset($_SESSION[$key])) {
            $_SESSION[$key] = ['count' => 0, 'start' => time()];
        }
        
        // Récupère les données de limitation pour ce client
        $data = $_SESSION[$key];
        // Calcule le temps écoulé depuis le début de la fenêtre
        $elapsed = time() - $data['start'];
        
        // Si la fenêtre de temps est dépassée, on réinitialise le compteur
        if ($elapsed > $windowMinutes * 60) {
            $_SESSION[$key] = ['count' => 1, 'start' => time()];
        } else {
            // Sinon, on incrémente le compteur de requêtes
            $_SESSION[$key]['count']++;
            
            // Si le nombre maximum de requêtes est dépassé, on bloque
            if ($_SESSION[$key]['count'] > $maxRequests) {
                // Renvoie une erreur 429 (Trop de requêtes)
                Security::jsonResponse(['message' => 'Trop de requêtes'], 429);
                exit;
            }
        }
    }
    
    /**
     * Méthode de journalisation des activités utilisateur
     * Enregistre les actions effectuées pour la traçabilité et la sécurité
     * @param string $action - L'action effectuée (ex: 'création projet', 'suppression')
     * @param string|null $resource - La ressource concernée (ex: 'projet', 'rapport')
     */
    public static function logActivity($action, $resource = null) {
        // Authentifie l'utilisateur pour récupérer ses informations
        $payload = self::authenticate();
        // Extrait l'identifiant de l'utilisateur depuis le payload
        $userId = $payload['data']['id'];
        // Extrait le rôle de l'utilisateur depuis le payload
        $userRole = $payload['data']['role'];
        
        // Construit l'entrée de journal avec toutes les informations pertinentes
        $logEntry = [
            'timestamp' => date('Y-m-d H:i:s'),    // Date et heure de l'action
            'user_id' => $userId,                    // ID de l'utilisateur
            'role' => $userRole,                     // Rôle de l'utilisateur
            'action' => $action,                     // Action effectuée
            'resource' => $resource,                 // Ressource concernée
            'ip' => $_SERVER['REMOTE_ADDR']          // Adresse IP du client
        ];
        
        // Écrit l'entrée dans le journal d'erreurs PHP (fichier de log du serveur)
        error_log("ACTIVITY: " . json_encode($logEntry));
    }
}
