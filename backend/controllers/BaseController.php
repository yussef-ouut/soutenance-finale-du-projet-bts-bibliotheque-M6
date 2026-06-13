<?php
/**
 * BaseController
 *
 * Provides common methods for child controllers: JWT authentication and JSON response handling.
 */
class BaseController {
    /**
     * Authenticate request using JWT token.
     * Returns user data array on success, or sends a 401 JSON response and exits.
     */
    protected function authenticate() {
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);
        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            exit; // Stop further execution
        }
        return $userData;
    }

    /**
     * Send JSON response using Security helper.
     */
    protected function respond($data, $code = 200) {
        Security::jsonResponse($data, $code);
    }
}
?>
