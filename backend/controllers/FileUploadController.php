<?php
/**
 * FICHIER : FileUploadController.php
 * RÔLE : Contrôleur de gestion des fichiers uploadés (téléversement et suppression)
 * BUT : Gère l'upload et la suppression des fichiers de la plateforme :
 *       - Uploader un rapport PDF (uploadReport)
 *       - Uploader une image de projet (uploadProjectImage)
 *       - Supprimer un fichier existant (deleteFile)
 *       Chaque méthode vérifie l'authentification, le type et la taille du fichier
 *       avant de l'enregistrer sur le serveur.
 */

// Inclusion de l'utilitaire de sécurité pour les réponses JSON sécurisées
require_once __DIR__ . '/../utils/Security.php';
// Inclusion de l'utilitaire JWT pour vérifier l'authentification
require_once __DIR__ . '/../utils/JwtUtils.php';

// Classe contrôleur pour la gestion des uploads de fichiers
class FileUploadController {
    
    /**
     * Uploader un fichier de rapport (PDF uniquement)
     * Vérifie le type, la taille et l'authentification avant l'enregistrement
     */
    public function uploadReport() {
        // Récupérer les en-têtes HTTP de la requête
        $headers = getallheaders();
        // Extraire le token JWT depuis l'en-tête Authorization
        $token = $headers['Authorization'] ?? '';
        // Nettoyer le préfixe "Bearer " du token
        $token = str_replace('Bearer ', '', $token);
        
        // Vérifier que le token JWT est valide
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        // Vérifier qu'un fichier a été envoyé dans la requête
        if (!isset($_FILES['file'])) {
            Security::jsonResponse(['message' => 'Aucun fichier reçu'], 400);
            return;
        }
        
        // Récupérer les informations du fichier uploadé
        $file = $_FILES['file'];
        // Définir les types MIME autorisés (uniquement PDF)
        $allowedTypes = ['application/pdf'];
        
        // Charger les paramètres pour la taille maximale autorisée
        require_once __DIR__ . '/../utils/SettingsUtils.php';
        // Récupérer la taille maximale en Mo depuis les paramètres (par défaut 5 Mo)
        $maxMb = (int) SettingsUtils::getVal('taille_max_rapport', 5);
        // Convertir la taille maximale en octets (Mo × 1024 × 1024)
        $maxSize = $maxMb * 1024 * 1024;
        
        // Vérifier que le type du fichier est PDF
        if (!in_array($file['type'], $allowedTypes)) {
            Security::jsonResponse(['message' => 'Seuls les fichiers PDF sont autorisés'], 400);
            return;
        }
        
        // Vérifier que la taille du fichier ne dépasse pas la limite
        if ($file['size'] > $maxSize) {
            Security::jsonResponse(['message' => 'Fichier trop volumineux (max ' . $maxMb . ' Mo)'], 400);
            return;
        }
        
        // Définir le dossier de destination pour les rapports
        $uploadDir = __DIR__ . '/../uploads/reports/';
        // Créer le dossier s'il n'existe pas encore (avec permissions complètes)
        if (!file_exists($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }
        
        // Générer un nom unique pour le fichier (préfixe + timestamp + nom original)
        $fileName = 'report_' . time() . '_' . basename($file['name']);
        // Construire le chemin complet de destination
        $filePath = $uploadDir . $fileName;
        
        // Déplacer le fichier du dossier temporaire PHP vers le dossier final
        if (move_uploaded_file($file['tmp_name'], $filePath)) {
            // Succès : renvoyer les informations du fichier uploadé
            Security::jsonResponse([
                'message' => 'Fichier uploadé avec succès',
                'filename' => $fileName,                        // Nom du fichier enregistré
                'path' => '/uploads/reports/' . $fileName       // Chemin relatif pour accès web
            ]);
        } else {
            // Échec du déplacement du fichier
            Security::jsonResponse(['message' => 'Erreur upload'], 500);
        }
    }
    
    /**
     * Uploader une image pour un projet (JPG, PNG, GIF uniquement)
     * Limite de taille : 2 Mo
     */
    public function uploadProjectImage() {
        // Récupérer les en-têtes HTTP
        $headers = getallheaders();
        // Extraire le token JWT depuis l'en-tête Authorization
        $token = $headers['Authorization'] ?? '';
        // Nettoyer le préfixe "Bearer "
        $token = str_replace('Bearer ', '', $token);
        
        // Vérifier l'authentification via JWT
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        // Vérifier qu'un fichier a été envoyé
        if (!isset($_FILES['file'])) {
            Security::jsonResponse(['message' => 'Aucun fichier reçu'], 400);
            return;
        }
        
        // Récupérer les informations du fichier
        $file = $_FILES['file'];
        // Définir les types MIME autorisés pour les images
        $allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
        // Taille maximale fixée à 2 Mo pour les images
        $maxSize = 2 * 1024 * 1024; // 2MB
        
        // Vérifier que le type du fichier est une image autorisée
        if (!in_array($file['type'], $allowedTypes)) {
            Security::jsonResponse(['message' => 'Seuls les images (JPG, PNG, GIF) sont autorisées'], 400);
            return;
        }
        
        // Vérifier que la taille ne dépasse pas 2 Mo
        if ($file['size'] > $maxSize) {
            Security::jsonResponse(['message' => 'Image trop volumineuse (max 2MB)'], 400);
            return;
        }
        
        // Définir le dossier de destination pour les images de projets
        $uploadDir = __DIR__ . '/../uploads/projects/';
        // Créer le dossier s'il n'existe pas
        if (!file_exists($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }
        
        // Générer un nom unique pour l'image
        $fileName = 'project_' . time() . '_' . basename($file['name']);
        // Construire le chemin complet de destination
        $filePath = $uploadDir . $fileName;
        
        // Déplacer le fichier vers le dossier final
        if (move_uploaded_file($file['tmp_name'], $filePath)) {
            // Succès : renvoyer les informations de l'image uploadée
            Security::jsonResponse([
                'message' => 'Image uploadée avec succès',
                'filename' => $fileName,                         // Nom du fichier enregistré
                'path' => '/uploads/projects/' . $fileName       // Chemin relatif pour accès web
            ]);
        } else {
            // Échec de l'upload
            Security::jsonResponse(['message' => 'Erreur upload'], 500);
        }
    }
    
    /**
     * Supprimer un fichier existant du serveur
     * Nécessite une authentification JWT et le nom du fichier à supprimer
     */
    public function deleteFile() {
        // Récupérer les en-têtes HTTP
        $headers = getallheaders();
        // Extraire le token JWT
        $token = $headers['Authorization'] ?? '';
        // Nettoyer le préfixe "Bearer "
        $token = str_replace('Bearer ', '', $token);
        
        // Vérifier l'authentification
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        // Lire les données JSON de la requête (nom du fichier à supprimer)
        $data = json_decode(file_get_contents("php://input"));
        
        // Vérifier que le nom du fichier est fourni
        if (!empty($data->filename)) {
            // Construire le chemin complet du fichier à supprimer
            $filePath = __DIR__ . '/../uploads/' . $data->filename;
            
            // Vérifier que le fichier existe ET le supprimer
            if (file_exists($filePath) && unlink($filePath)) {
                // Succès : le fichier a été supprimé
                Security::jsonResponse(['message' => 'Fichier supprimé']);
            } else {
                // Le fichier n'existe pas ou la suppression a échoué
                Security::jsonResponse(['message' => 'Fichier non trouvé ou erreur suppression'], 404);
            }
        } else {
            // Si le nom de fichier n'est pas fourni dans la requête
            Security::jsonResponse(['message' => 'Nom de fichier requis'], 400);
        }
    }
}
