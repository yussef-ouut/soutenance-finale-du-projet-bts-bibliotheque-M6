<?php
/**
 * FICHIER : NotificationController.php
 * RÔLE : Contrôleur des Notifications en temps réel
 * BUT : Gère le système de notifications de la plateforme :
 *       - Récupérer les notifications d'un utilisateur (getUserNotifications)
 *       - Compter les notifications non lues (getUnreadCount)
 *       - Créer une nouvelle notification (createNotification) - réservé aux admins/encadrants
 *       - Marquer les notifications comme lues (markAsRead)
 *       Les notifications informent les utilisateurs des événements importants
 *       (validation de projet, nouveau rapport déposé, message reçu, etc.)
 */

// Inclusion du modèle Notification pour les opérations sur la table 'notifications'
require_once __DIR__ . '/../models/Notification.php';
// Inclusion de l'utilitaire JWT pour l'authentification
require_once __DIR__ . '/../utils/JwtUtils.php';
// Inclusion de l'utilitaire de sécurité pour les réponses JSON
require_once __DIR__ . '/../utils/Security.php';

// Classe contrôleur pour la gestion des notifications
class NotificationController {

    /**
     * Méthode privée d'authentification réutilisée par toutes les méthodes du contrôleur
     * Vérifie le token JWT et retourne les données utilisateur, ou false si non autorisé
     */
    private function requireAuth() {
        // Récupérer le token JWT depuis l'en-tête de la requête
        $jwt = JwtUtils::getAuthToken();
        // Valider le token et récupérer les données utilisateur
        $userData = JwtUtils::validate($jwt);
        // Si le token est invalide ou absent
        if (!$userData) {
            // Renvoyer une erreur 401 (Non autorisé)
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return false;
        }
        // Retourner les données de l'utilisateur authentifié
        return $userData;
    }

    /**
     * Récupérer toutes les notifications de l'utilisateur connecté
     * Triées par date décroissante (les plus récentes en premier)
     */
    public function getUserNotifications() {
        // Vérifier l'authentification de l'utilisateur
        $userData = $this->requireAuth();
        // Si non authentifié, arrêter l'exécution
        if (!$userData) return;

        // Récupérer l'ID de l'utilisateur connecté
        $userId = $userData->data->id;
        // Créer une instance du modèle Notification
        $notification = new Notification();
        // Lire toutes les notifications de cet utilisateur
        $stmt = $notification->getByUser($userId);
        // Récupérer toutes les notifications sous forme de tableau
        $notifications = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Renvoyer les notifications en JSON (ou un tableau vide si aucune)
        Security::jsonResponse($notifications ?: []);
    }

    /**
     * Compter le nombre de notifications non lues de l'utilisateur connecté
     * Utilisé par le badge de notification dans le frontend React
     */
    public function getUnreadCount() {
        // Vérifier l'authentification
        $userData = $this->requireAuth();
        if (!$userData) return;

        // Récupérer l'ID de l'utilisateur
        $userId = $userData->data->id;
        // Créer une instance du modèle Notification
        $notification = new Notification();
        // Compter les notifications non lues
        $count = $notification->getUnreadCount($userId);

        // Renvoyer le nombre de notifications non lues
        Security::jsonResponse(['unread' => $count]);
    }

    /**
     * Créer une nouvelle notification manuellement
     * Réservé aux administrateurs, encadrants et professeurs
     */
    public function createNotification() {
        // Vérifier l'authentification
        $userData = $this->requireAuth();
        if (!$userData) return;

        // Récupérer le rôle de l'utilisateur
        $role = $userData->data->role ?? '';
        // Vérifier que l'utilisateur a les droits nécessaires (admin, encadrant ou professeur)
        if (!in_array(strtolower($role), ['admin', 'administrateur', 'encadrant', 'professeur'])) {
            // Si l'utilisateur n'a pas les droits, renvoyer une erreur 403
            Security::jsonResponse(['message' => 'Accès refusé'], 403);
            return;
        }

        // Lire les données JSON de la requête (id_user, message, type)
        $data = json_decode(file_get_contents("php://input"));
        // Vérifier que l'ID du destinataire et le message sont fournis
        if (!empty($data->id_user) && !empty($data->message)) {
            // Créer une instance du modèle Notification
            $notification = new Notification();
            // Assigner l'ID de l'utilisateur destinataire
            $notification->id_user = (int)$data->id_user;
            // Assigner le contenu du message
            $notification->message = $data->message;
            // Assigner le type de notification (info, success, error, warning)
            $notification->type = $data->type ?? 'info';

            // Tenter de créer la notification en base de données
            if ($notification->create()) {
                Security::jsonResponse(['message' => 'Notification créée']);
            } else {
                Security::jsonResponse(['message' => 'Erreur lors de la création de la notification'], 500);
            }
        } else {
            // Si des données obligatoires manquent
            Security::jsonResponse(['message' => 'Données incomplètes'], 400);
        }
    }

    /**
     * Marquer une ou toutes les notifications comme lues
     * Si un ID est fourni, marque cette notification ; sinon, marque toutes les notifications
     */
    public function markAsRead() {
        // Vérifier l'authentification
        $userData = $this->requireAuth();
        if (!$userData) return;

        // Récupérer l'ID de l'utilisateur connecté
        $userId = $userData->data->id;
        // Lire les données JSON (optionnel : ID d'une notification spécifique)
        $data = json_decode(file_get_contents("php://input"));
        // Récupérer l'ID de la notification spécifique (null = marquer toutes)
        $notificationId = isset($data->id) ? (int)$data->id : null;

        // Créer une instance du modèle Notification
        $notification = new Notification();
        // Marquer comme lu(es) : une notification spécifique ou toutes
        if ($notification->markAsRead($userId, $notificationId)) {
            Security::jsonResponse(['message' => 'Notifications marquées comme lues']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors de la mise à jour des notifications'], 500);
        }
    }
}
