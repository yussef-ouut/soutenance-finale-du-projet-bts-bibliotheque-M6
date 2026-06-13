<?php
class JwtUtils {
    // Generate JWT token
    public static function generate($payload) {
        $secret = $_ENV['JWT_SECRET'] ?? 'change_this_secret_in_production_please_123456789';
        $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
        $base64UrlHeader = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($header));
        $base64UrlPayload = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode(json_encode($payload)));
        $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, $secret, true);
        $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
        return $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
    }

    // Validate JWT token and return payload or false
    public static function validate($jwt) {
        if (empty($jwt)) {
            error_log("JWT Validate: Token is empty");
            return false;
        }

        $secret = $_ENV['JWT_SECRET'] ?? 'change_this_secret_in_production_please_123456789';
        $tokenParts = explode('.', $jwt);
        if (count($tokenParts) !== 3) {
            error_log("JWT Validate: Token does not have 3 parts: " . $jwt);
            return false;
        }

        $header = $tokenParts[0];
        $payload = $tokenParts[1];
        $signature_provided = $tokenParts[2];

        // Decode payload properly (handle base64url)
        $base64Payload = str_replace(['-', '_'], ['+', '/'], $payload);
        $decodedPayloadJson = base64_decode($base64Payload);
        $decodedPayload = json_decode($decodedPayloadJson);

        if (!$decodedPayload) {
            error_log("JWT Validate: Failed to decode payload. JSON Error: " . json_last_error_msg());
            error_log("JWT Validate: Payload part: " . $payload);
            return false;
        }

        if (!isset($decodedPayload->exp)) {
            error_log("JWT Validate: Missing exp claim");
            return false;
        }

        if (($decodedPayload->exp - time()) < 0) {
            error_log("JWT Validate: Token expired. Exp: " . $decodedPayload->exp . ", Current: " . time());
            return false;
        }

        // Recreate signature using the raw base64url header and payload
        $signature = hash_hmac('sha256', $header . '.' . $payload, $secret, true);
        $expectedSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
        
        if ($expectedSignature === $signature_provided) {
            return $decodedPayload;
        }

        error_log("JWT Validate: Signature mismatch");
        error_log("JWT Validate: Expected: $expectedSignature");
        error_log("JWT Validate: Provided: $signature_provided");
        return false;
    }

    // Strip Bearer prefix
    public static function getAuthToken() {
        $authHeader = null;
        // 1. getallheaders() (if available)
        if (function_exists('getallheaders')) {
            foreach (getallheaders() as $key => $value) {
                if (strtolower($key) === 'authorization') {
                    $authHeader = $value;
                    break;
                }
            }
        }
        // 2. apache_request_headers() fallback
        if (!$authHeader && function_exists('apache_request_headers')) {
            foreach (apache_request_headers() as $key => $value) {
                if (strtolower($key) === 'authorization') {
                    $authHeader = $value;
                    break;
                }
            }
        }
        // 3. $_SERVER variables
        if (!$authHeader && isset($_SERVER['HTTP_AUTHORIZATION'])) {
            $authHeader = $_SERVER['HTTP_AUTHORIZATION'];
        } elseif (!$authHeader && isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
            $authHeader = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
        }
        // 4. Cookie fallback
        if (!$authHeader && isset($_COOKIE['auth_token'])) {
            $authHeader = $_COOKIE['auth_token'];
        }
        // 5. GET param fallback
        if (!$authHeader && isset($_GET['token'])) {
            $authHeader = $_GET['token'];
        }
        // Strip Bearer prefix
        if ($authHeader) {
            return preg_replace('/^Bearer\s+/i', '', $authHeader);
        }
        return null;
    }

    // Verify token validity
    public static function verify($jwt) {
        return self::validate($jwt) !== false;
    }

    // Get payload as associative array
    public static function getPayload($jwt) {
        $tokenParts = explode('.', $jwt);
        if (count($tokenParts) !== 3) return null;
        $payload = $tokenParts[1];
        return json_decode(base64_decode($payload), true);
    }
}
