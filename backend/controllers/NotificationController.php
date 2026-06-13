<?php
require_once __DIR__ . '/../models/Notification.php';
require_once __DIR__ . '/../utils/JwtUtils.php';
require_once __DIR__ . '/../utils/Security.php';

class NotificationController {

    private function requireAuth() {
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);
        if (!$userData) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return false;
        }
        return $userData;
    }

    public function getUserNotifications() {
        $userData = $this->requireAuth();
        if (!$userData) return;

        $userId = $userData->data->id;
        $notification = new Notification();
        $stmt = $notification->getByUser($userId);
        $notifications = $stmt->fetchAll(PDO::FETCH_ASSOC);

        Security::jsonResponse($notifications ?: []);
    }

    public function getUnreadCount() {
        $userData = $this->requireAuth();
        if (!$userData) return;

        $userId = $userData->data->id;
        $notification = new Notification();
        $count = $notification->getUnreadCount($userId);

        Security::jsonResponse(['unread' => $count]);
    }

    public function createNotification() {
        $userData = $this->requireAuth();
        if (!$userData) return;

        $role = $userData->data->role ?? '';
        if (!in_array(strtolower($role), ['admin', 'administrateur', 'encadrant', 'professeur'])) {
            Security::jsonResponse(['message' => 'Accès refusé'], 403);
            return;
        }

        $data = json_decode(file_get_contents("php://input"));
        if (!empty($data->id_user) && !empty($data->message)) {
            $notification = new Notification();
            $notification->id_user = (int)$data->id_user;
            $notification->message = $data->message;
            $notification->type = $data->type ?? 'info';

            if ($notification->create()) {
                Security::jsonResponse(['message' => 'Notification créée']);
            } else {
                Security::jsonResponse(['message' => 'Erreur lors de la création de la notification'], 500);
            }
        } else {
            Security::jsonResponse(['message' => 'Données incomplètes'], 400);
        }
    }

    public function markAsRead() {
        $userData = $this->requireAuth();
        if (!$userData) return;

        $userId = $userData->data->id;
        $data = json_decode(file_get_contents("php://input"));
        $notificationId = isset($data->id) ? (int)$data->id : null;

        $notification = new Notification();
        if ($notification->markAsRead($userId, $notificationId)) {
            Security::jsonResponse(['message' => 'Notifications marquées comme lues']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors de la mise à jour des notifications'], 500);
        }
    }
}
