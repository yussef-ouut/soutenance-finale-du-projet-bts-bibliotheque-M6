<?php

class Security {
    
    public static function sanitizeInput($data) {
        $data = trim($data);
        $data = stripslashes($data);
        $data = htmlspecialchars($data);
        return $data;
    }

    public static function hashPassword($password) {
        return password_hash($password, PASSWORD_BCRYPT);
    }

    public static function verifyPassword($password, $hash) {
        return password_verify($password, $hash);
    }

    // Simple JSON Response helper
    public static function jsonResponse($data, $status = 200) {
        header('Content-Type: application/json; charset=utf-8');
        http_response_code($status);
        $json = json_encode($data);
        if ($json === false) {
            // Fallback if json_encode fails
            $json = json_encode(['error' => 'JSON encoding failed', 'original_data' => var_export($data, true)]);
        }
        echo $json;
        exit;
    }
}
