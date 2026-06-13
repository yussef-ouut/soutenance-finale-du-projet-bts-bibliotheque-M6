<?php
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../utils/JwtUtils.php';

class FileUploadController {
    
    public function uploadReport() {
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        if (!isset($_FILES['file'])) {
            Security::jsonResponse(['message' => 'Aucun fichier reçu'], 400);
            return;
        }
        
        $file = $_FILES['file'];
        $allowedTypes = ['application/pdf'];
        
        require_once __DIR__ . '/../utils/SettingsUtils.php';
        $maxMb = (int) SettingsUtils::getVal('taille_max_rapport', 5);
        $maxSize = $maxMb * 1024 * 1024;
        
        if (!in_array($file['type'], $allowedTypes)) {
            Security::jsonResponse(['message' => 'Seuls les fichiers PDF sont autorisés'], 400);
            return;
        }
        
        if ($file['size'] > $maxSize) {
            Security::jsonResponse(['message' => 'Fichier trop volumineux (max ' . $maxMb . ' Mo)'], 400);
            return;
        }
        
        $uploadDir = __DIR__ . '/../uploads/reports/';
        if (!file_exists($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }
        
        $fileName = 'report_' . time() . '_' . basename($file['name']);
        $filePath = $uploadDir . $fileName;
        
        if (move_uploaded_file($file['tmp_name'], $filePath)) {
            Security::jsonResponse([
                'message' => 'Fichier uploadé avec succès',
                'filename' => $fileName,
                'path' => '/uploads/reports/' . $fileName
            ]);
        } else {
            Security::jsonResponse(['message' => 'Erreur upload'], 500);
        }
    }
    
    public function uploadProjectImage() {
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        if (!isset($_FILES['file'])) {
            Security::jsonResponse(['message' => 'Aucun fichier reçu'], 400);
            return;
        }
        
        $file = $_FILES['file'];
        $allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
        $maxSize = 2 * 1024 * 1024; // 2MB
        
        if (!in_array($file['type'], $allowedTypes)) {
            Security::jsonResponse(['message' => 'Seuls les images (JPG, PNG, GIF) sont autorisées'], 400);
            return;
        }
        
        if ($file['size'] > $maxSize) {
            Security::jsonResponse(['message' => 'Image trop volumineuse (max 2MB)'], 400);
            return;
        }
        
        $uploadDir = __DIR__ . '/../uploads/projects/';
        if (!file_exists($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }
        
        $fileName = 'project_' . time() . '_' . basename($file['name']);
        $filePath = $uploadDir . $fileName;
        
        if (move_uploaded_file($file['tmp_name'], $filePath)) {
            Security::jsonResponse([
                'message' => 'Image uploadée avec succès',
                'filename' => $fileName,
                'path' => '/uploads/projects/' . $fileName
            ]);
        } else {
            Security::jsonResponse(['message' => 'Erreur upload'], 500);
        }
    }
    
    public function deleteFile() {
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        $data = json_decode(file_get_contents("php://input"));
        
        if (!empty($data->filename)) {
            $filePath = __DIR__ . '/../uploads/' . $data->filename;
            
            if (file_exists($filePath) && unlink($filePath)) {
                Security::jsonResponse(['message' => 'Fichier supprimé']);
            } else {
                Security::jsonResponse(['message' => 'Fichier non trouvé ou erreur suppression'], 404);
            }
        } else {
            Security::jsonResponse(['message' => 'Nom de fichier requis'], 400);
        }
    }
}
