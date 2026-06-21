<?php
/**
 * FICHIER : BaseController.php
 * RÔLE : Contrôleur de base (parent) dont héritent les autres contrôleurs
 * BUT : Fournit des méthodes communes à tous les contrôleurs enfants :
 *       - Authentification JWT (vérification du token)
 *       - Envoi de réponses JSON standardisées
 *       Ce pattern évite la duplication de code dans chaque contrôleur.
 */

// Classe de base pour tous les contrôleurs de l'application
class BaseController {

    /**
     * Méthode d'authentification par token JWT
     * Vérifie que la requête HTTP contient un token JWT valide
     * Retourne les données utilisateur si le token est valide, sinon renvoie une erreur 401
     */
    protected function authenticate() {
        // Récupérer le token JWT depuis l'en-tête Authorization de la requête HTTP
        $jwt = JwtUtils::getAuthToken();
        // Valider le token et extraire les données de l'utilisateur (id, nom, rôle, etc.)
        $userData = JwtUtils::validate($jwt);
        // Si le token est invalide ou absent, renvoyer une erreur 401 (Non autorisé)
        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            exit; // Arrêter l'exécution du script pour empêcher tout accès non autorisé
        }
        // Retourner les données de l'utilisateur authentifié au contrôleur enfant
        return $userData;
    }

    /**
     * Méthode utilitaire pour envoyer une réponse JSON au client (navigateur/frontend React)
     * Utilise la classe Security pour formater et envoyer la réponse de manière sécurisée
     */
    protected function respond($data, $code = 200) {
        // Envoyer la réponse JSON avec le code HTTP approprié (200 par défaut = succès)
        Security::jsonResponse($data, $code);
    }
}
?>
