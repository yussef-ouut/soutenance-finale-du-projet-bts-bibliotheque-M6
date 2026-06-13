<?php
require_once __DIR__ . '/../config/database.php';

class SettingsUtils {
    public static function getVal($cle, $default = null) {
        try {
            $db = Database::getInstance()->getConnection();
            
            // Check if settings table exists first
            $db->exec("
                CREATE TABLE IF NOT EXISTS settings (
                    cle VARCHAR(100) PRIMARY KEY,
                    valeur TEXT NOT NULL
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
            ");
            
            $stmt = $db->prepare("SELECT valeur FROM settings WHERE cle = ?");
            $stmt->execute([$cle]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            return $row ? $row['valeur'] : $default;
        } catch (Exception $e) {
            return $default;
        }
    }
}
