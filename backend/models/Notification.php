<?php
require_once __DIR__ . '/../config/database.php';

class Notification {
    private $conn;
    private $table = 'notifications';

    public $id;
    public $id_user;
    public $message;
    public $type;
    public $read_at;
    public $created_at;

    public function __construct() {
        $database = Database::getInstance();
        $this->conn = $database->getConnection();
    }

    public function getByUser($userId) {
        $query = 'SELECT * FROM ' . $this->table . ' 
                  WHERE id_user = :id_user 
                  ORDER BY created_at DESC 
                  LIMIT 50';
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id_user', $userId, PDO::PARAM_INT);
        $stmt->execute();
        return $stmt;
    }

    public function getUnreadCount($userId) {
        $query = 'SELECT COUNT(*) as unread FROM ' . $this->table . ' 
                  WHERE id_user = :id_user AND read_at IS NULL';
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id_user', $userId, PDO::PARAM_INT);
        $stmt->execute();
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return (int)($row['unread'] ?? 0);
    }

    public function create() {
        $query = 'INSERT INTO ' . $this->table . ' 
                  SET id_user = :id_user, message = :message, type = :type';

        $stmt = $this->conn->prepare($query);

        $this->message = strip_tags($this->message);
        $this->type = $this->type ?? 'info';

        $stmt->bindParam(':id_user', $this->id_user, PDO::PARAM_INT);
        $stmt->bindParam(':message', $this->message);
        $stmt->bindParam(':type', $this->type);

        return $stmt->execute();
    }

    /**
     * Helper: send a notification to a specific user in one call.
     */
    public static function sendTo($userId, $message, $type = 'info') {
        try {
            $n = new self();
            $n->id_user = (int)$userId;
            $n->message = $message;
            $n->type = $type;
            $n->create();
        } catch (\Exception $e) {
            error_log('Notification::sendTo error: ' . $e->getMessage());
        }
    }

    /**
     * Helper: send a notification to ALL administrators.
     */
    public static function notifyAllAdmins($message, $type = 'info') {
        try {
            $db = Database::getInstance()->getConnection();
            $stmt = $db->query("SELECT id FROM utilisateurs WHERE role = 'administrateur'");
            $admins = $stmt->fetchAll(\PDO::FETCH_ASSOC);
            foreach ($admins as $admin) {
                self::sendTo($admin['id'], $message, $type);
            }
        } catch (\Exception $e) {
            error_log('Notification::notifyAllAdmins error: ' . $e->getMessage());
        }
    }

    public function markAsRead($userId, $notificationId = null) {
        if ($notificationId) {
            $query = 'UPDATE ' . $this->table . ' 
                      SET read_at = CURRENT_TIMESTAMP 
                      WHERE id_user = :id_user AND id = :id';
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':id', $notificationId, PDO::PARAM_INT);
        } else {
            $query = 'UPDATE ' . $this->table . ' 
                      SET read_at = CURRENT_TIMESTAMP 
                      WHERE id_user = :id_user AND read_at IS NULL';
            $stmt = $this->conn->prepare($query);
        }
        $stmt->bindParam(':id_user', $userId, PDO::PARAM_INT);
        return $stmt->execute();
    }
}
