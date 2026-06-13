<?php
require_once __DIR__ . '/../utils/JwtUtils.php';
require_once __DIR__ . '/../utils/Security.php';

class AuthMiddleware {
    
    public static function authenticate() {
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        if (empty($token)) {
            Security::jsonResponse(['message' => 'Token requis'], 401);
            exit;
        }
        
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Token invalide'], 401);
            exit;
        }
        
        return JwtUtils::getPayload($token);
    }
    
    public static function authorize($requiredRole) {
        $payload = self::authenticate();
        $userRole = $payload['data']['role'] ?? '';
        
        if ($userRole !== $requiredRole && $userRole !== 'administrateur') {
            Security::jsonResponse(['message' => 'Permissions insuffisantes'], 403);
            exit;
        }
        
        return $payload;
    }
    
    public static function rateLimit($maxRequests = 100, $windowMinutes = 60) {
        $clientIp = $_SERVER['REMOTE_ADDR'];
        $key = "rate_limit_" . $clientIp;
        
        if (!isset($_SESSION[$key])) {
            $_SESSION[$key] = ['count' => 0, 'start' => time()];
        }
        
        $data = $_SESSION[$key];
        $elapsed = time() - $data['start'];
        
        if ($elapsed > $windowMinutes * 60) {
            $_SESSION[$key] = ['count' => 1, 'start' => time()];
        } else {
            $_SESSION[$key]['count']++;
            
            if ($_SESSION[$key]['count'] > $maxRequests) {
                Security::jsonResponse(['message' => 'Trop de requêtes'], 429);
                exit;
            }
        }
    }
    
    public static function logActivity($action, $resource = null) {
        $payload = self::authenticate();
        $userId = $payload['data']['id'];
        $userRole = $payload['data']['role'];
        
        $logEntry = [
            'timestamp' => date('Y-m-d H:i:s'),
            'user_id' => $userId,
            'role' => $userRole,
            'action' => $action,
            'resource' => $resource,
            'ip' => $_SERVER['REMOTE_ADDR']
        ];
        
        error_log("ACTIVITY: " . json_encode($logEntry));
    }
}
