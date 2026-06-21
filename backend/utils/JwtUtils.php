<?php
/**
 * FICHIER : JwtUtils.php
 * RÔLE : Utilitaire pour la gestion des tokens JWT (JSON Web Token)
 * BUT : Ce fichier contient toutes les méthodes nécessaires pour créer,
 *       valider et décoder des tokens JWT. Les JWT sont utilisés pour
 *       l'authentification sans état (stateless) : après le login,
 *       le serveur génère un token que le frontend envoie à chaque requête
 *       pour prouver son identité. Le token est signé avec HMAC-SHA256.
 */

// Classe utilitaire pour toutes les opérations liées aux JWT
class JwtUtils {

    /**
     * Génère un nouveau token JWT à partir d'un payload (données utilisateur)
     * Structure JWT : Header.Payload.Signature (3 parties séparées par des points)
     * @param array $payload - Les données à inclure dans le token (id, rôle, expiration, etc.)
     * @return string - Le token JWT complet encodé
     */
    public static function generate($payload) {
        // Récupère la clé secrète depuis les variables d'environnement
        // Cette clé est essentielle pour signer et vérifier les tokens
        $secret = $_ENV['JWT_SECRET'] ?? 'change_this_secret_in_production_please_123456789';
        // Crée le header JWT en JSON : type = JWT, algorithme = HMAC-SHA256
        $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
        // Encode le header en Base64URL (remplace les caractères spéciaux pour les URLs)
        $base64UrlHeader = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($header));
        // Encode le payload (données utilisateur) en JSON puis en Base64URL
        $base64UrlPayload = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode(json_encode($payload)));
        // Crée la signature HMAC-SHA256 en combinant header + payload + clé secrète
        // La signature garantit que le token n'a pas été modifié
        $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, $secret, true);
        // Encode la signature en Base64URL
        $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
        // Assemble et retourne le token complet : Header.Payload.Signature
        return $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
    }

    /**
     * Valide un token JWT : vérifie sa structure, son expiration et sa signature
     * @param string $jwt - Le token JWT à valider
     * @return object|false - Le payload décodé si valide, false sinon
     */
    public static function validate($jwt) {
        // Vérifie que le token n'est pas vide
        if (empty($jwt)) {
            // Journalise l'erreur pour le débogage
            error_log("JWT Validate: Token is empty");
            return false;
        }

        // Récupère la clé secrète pour vérifier la signature
        $secret = $_ENV['JWT_SECRET'] ?? 'change_this_secret_in_production_please_123456789';
        // Découpe le token en ses 3 parties : header, payload, signature
        $tokenParts = explode('.', $jwt);
        // Vérifie que le token contient bien exactement 3 parties
        if (count($tokenParts) !== 3) {
            error_log("JWT Validate: Token does not have 3 parts: " . $jwt);
            return false;
        }

        // Extrait chacune des 3 parties du token
        $header = $tokenParts[0];                   // En-tête encodé en Base64URL
        $payload = $tokenParts[1];                   // Données utilisateur encodées en Base64URL
        $signature_provided = $tokenParts[2];        // Signature fournie par le client

        // Décode le payload depuis Base64URL vers Base64 standard
        $base64Payload = str_replace(['-', '_'], ['+', '/'], $payload);
        // Décode le Base64 pour obtenir le JSON brut du payload
        $decodedPayloadJson = base64_decode($base64Payload);
        // Convertit le JSON en objet PHP
        $decodedPayload = json_decode($decodedPayloadJson);

        // Vérifie que le décodage du payload a réussi
        if (!$decodedPayload) {
            error_log("JWT Validate: Failed to decode payload. JSON Error: " . json_last_error_msg());
            error_log("JWT Validate: Payload part: " . $payload);
            return false;
        }

        // Vérifie que le champ 'exp' (expiration) est présent dans le payload
        if (!isset($decodedPayload->exp)) {
            error_log("JWT Validate: Missing exp claim");
            return false;
        }

        // Vérifie que le token n'a pas expiré en comparant avec l'heure actuelle
        if (($decodedPayload->exp - time()) < 0) {
            error_log("JWT Validate: Token expired. Exp: " . $decodedPayload->exp . ", Current: " . time());
            return false;
        }

        // Recalcule la signature à partir du header et du payload reçus
        // On utilise la même clé secrète pour vérifier l'intégrité du token
        $signature = hash_hmac('sha256', $header . '.' . $payload, $secret, true);
        // Encode la signature attendue en Base64URL pour comparaison
        $expectedSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
        
        // Compare la signature recalculée avec celle fournie dans le token
        if ($expectedSignature === $signature_provided) {
            // Les signatures correspondent : le token est authentique et valide
            return $decodedPayload;
        }

        // Les signatures ne correspondent pas : le token a été falsifié ou corrompu
        error_log("JWT Validate: Signature mismatch");
        error_log("JWT Validate: Expected: $expectedSignature");
        error_log("JWT Validate: Provided: $signature_provided");
        return false;
    }

    /**
     * Récupère le token d'authentification depuis différentes sources
     * Essaie plusieurs méthodes pour trouver le token (en-têtes, cookies, URL)
     * @return string|null - Le token JWT brut (sans le préfixe "Bearer") ou null
     */
    public static function getAuthToken() {
        // Variable pour stocker l'en-tête Authorization trouvé
        $authHeader = null;

        // MÉTHODE 1 : Cherche dans les en-têtes HTTP via getallheaders()
        if (function_exists('getallheaders')) {
            // Parcourt tous les en-têtes de la requête
            foreach (getallheaders() as $key => $value) {
                // Cherche l'en-tête 'Authorization' (insensible à la casse)
                if (strtolower($key) === 'authorization') {
                    $authHeader = $value;
                    break;
                }
            }
        }

        // MÉTHODE 2 : Solution de secours via apache_request_headers()
        // Utilisée si getallheaders() n'a pas trouvé le token
        if (!$authHeader && function_exists('apache_request_headers')) {
            foreach (apache_request_headers() as $key => $value) {
                if (strtolower($key) === 'authorization') {
                    $authHeader = $value;
                    break;
                }
            }
        }

        // MÉTHODE 3 : Cherche dans les variables serveur $_SERVER
        // Certains serveurs stockent l'en-tête Authorization dans ces variables
        if (!$authHeader && isset($_SERVER['HTTP_AUTHORIZATION'])) {
            $authHeader = $_SERVER['HTTP_AUTHORIZATION'];
        } elseif (!$authHeader && isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
            // Cas spécial quand Apache redirige la requête (mod_rewrite)
            $authHeader = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
        }

        // MÉTHODE 4 : Solution de secours via les cookies
        // Le token peut être stocké dans un cookie 'auth_token'
        if (!$authHeader && isset($_COOKIE['auth_token'])) {
            $authHeader = $_COOKIE['auth_token'];
        }

        // MÉTHODE 5 : Solution de secours via les paramètres GET de l'URL
        // Ex: /api/resource?token=eyJhbG...
        if (!$authHeader && isset($_GET['token'])) {
            $authHeader = $_GET['token'];
        }

        // Si un en-tête a été trouvé, supprime le préfixe "Bearer " et retourne le token pur
        if ($authHeader) {
            return preg_replace('/^Bearer\s+/i', '', $authHeader);
        }
        // Aucun token trouvé dans aucune source
        return null;
    }

    /**
     * Vérifie simplement si un token JWT est valide (retourne true/false)
     * C'est un raccourci pratique qui utilise validate() en interne
     * @param string $jwt - Le token JWT à vérifier
     * @return bool - true si le token est valide, false sinon
     */
    public static function verify($jwt) {
        return self::validate($jwt) !== false;
    }

    /**
     * Extrait et retourne le payload d'un token JWT sous forme de tableau associatif
     * ATTENTION : cette méthode ne vérifie PAS la signature du token
     * @param string $jwt - Le token JWT dont on veut extraire les données
     * @return array|null - Le payload décodé en tableau associatif ou null si invalide
     */
    public static function getPayload($jwt) {
        // Découpe le token en ses 3 parties
        $tokenParts = explode('.', $jwt);
        // Vérifie que le token a bien 3 parties, sinon retourne null
        if (count($tokenParts) !== 3) return null;
        // Récupère la partie payload (2ème partie, index 1)
        $payload = $tokenParts[1];
        // Décode le payload depuis Base64 et convertit le JSON en tableau associatif
        return json_decode(base64_decode($payload), true);
    }
}
