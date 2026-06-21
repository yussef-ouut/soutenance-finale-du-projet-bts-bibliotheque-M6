<?php
/**
 * FICHIER : Security.php
 * RÔLE : Utilitaire de sécurité pour l'application
 * BUT : Ce fichier fournit des méthodes statiques pour sécuriser les données :
 *       - Nettoyage des entrées utilisateur (protection contre XSS)
 *       - Hachage et vérification des mots de passe (bcrypt)
 *       - Envoi de réponses JSON standardisées avec code HTTP
 *       Ces fonctions sont utilisées dans toute l'application pour garantir
 *       la sécurité des données et la cohérence des réponses API.
 */

// Classe utilitaire regroupant les fonctions de sécurité
class Security {
    
    /**
     * Nettoie une entrée utilisateur pour prévenir les attaques XSS
     * Applique 3 niveaux de nettoyage sur la donnée reçue
     * @param string $data - La donnée brute saisie par l'utilisateur
     * @return string - La donnée nettoyée et sécurisée
     */
    public static function sanitizeInput($data) {
        // Supprime les espaces en début et fin de chaîne
        $data = trim($data);
        // Supprime les antislashs ajoutés automatiquement (magic quotes)
        $data = stripslashes($data);
        // Convertit les caractères spéciaux HTML en entités (empêche l'injection XSS)
        // Ex: <script> devient &lt;script&gt;
        $data = htmlspecialchars($data);
        // Retourne la donnée nettoyée
        return $data;
    }

    /**
     * Hache un mot de passe en clair avec l'algorithme bcrypt
     * Le hachage est irréversible : on ne peut pas retrouver le mot de passe original
     * @param string $password - Le mot de passe en clair à hacher
     * @return string - Le hash bcrypt du mot de passe (environ 60 caractères)
     */
    public static function hashPassword($password) {
        // Utilise password_hash() avec bcrypt : algorithme sécurisé recommandé par PHP
        return password_hash($password, PASSWORD_BCRYPT);
    }

    /**
     * Vérifie si un mot de passe en clair correspond à un hash bcrypt stocké
     * Utilisée lors de la connexion pour comparer le mot de passe saisi avec celui en BDD
     * @param string $password - Le mot de passe en clair saisi par l'utilisateur
     * @param string $hash - Le hash bcrypt stocké en base de données
     * @return bool - true si le mot de passe correspond, false sinon
     */
    public static function verifyPassword($password, $hash) {
        // Compare le mot de passe en clair avec le hash de manière sécurisée
        return password_verify($password, $hash);
    }

    /**
     * Envoie une réponse JSON standardisée au client avec le code HTTP approprié
     * Cette méthode est utilisée dans tous les contrôleurs pour uniformiser les réponses API
     * @param mixed $data - Les données à envoyer en JSON (tableau ou objet)
     * @param int $status - Le code HTTP de la réponse (200=OK, 401=Non autorisé, etc.)
     */
    public static function jsonResponse($data, $status = 200) {
        // Définit le type de contenu de la réponse en JSON avec encodage UTF-8
        header('Content-Type: application/json; charset=utf-8');
        // Définit le code de statut HTTP de la réponse
        http_response_code($status);
        // Encode les données PHP en chaîne JSON
        $json = json_encode($data);
        // Vérifie si l'encodage JSON a échoué (données mal formées)
        if ($json === false) {
            // En cas d'échec, crée une réponse d'erreur de secours avec les détails
            $json = json_encode(['error' => 'JSON encoding failed', 'original_data' => var_export($data, true)]);
        }
        // Envoie la réponse JSON au client
        echo $json;
        // Arrête l'exécution du script après l'envoi de la réponse
        exit;
    }
}
