<?php
require_once __DIR__ . '/../models/Message.php';
require_once __DIR__ . '/../models/Project.php';
require_once __DIR__ . '/../models/Notification.php';
require_once __DIR__ . '/../utils/JwtUtils.php';
require_once __DIR__ . '/../utils/Security.php';

class ChatController {

    public function getMessages($id_projet) {
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        $project = new Project();
        $project->id = $id_projet;
        if (!$project->readOne()) {
            Security::jsonResponse(['message' => 'Project not found.'], 404);
            return;
        }

        $userId = $userData->data->id;
        $isAdmin = $userData->data->role === 'administrateur';
        
        // Seul l'étudiant, l'encadrant ou l'admin peuvent voir le chat
        if (!$isAdmin && $userId != $project->id_etudiant && $userId != $project->id_encadrant) {
            Security::jsonResponse(['message' => 'Forbidden.'], 403);
            return;
        }

        $messageModel = new Message();
        $stmt = $messageModel->getByProjet($id_projet);
        $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);

        Security::jsonResponse($messages);
    }

    public function sendMessage($id_projet) {
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        $project = new Project();
        $project->id = $id_projet;
        if (!$project->readOne()) {
            Security::jsonResponse(['message' => 'Project not found.'], 404);
            return;
        }

        $userId = $userData->data->id;
        if ($userId != $project->id_etudiant && $userId != $project->id_encadrant) {
            Security::jsonResponse(['message' => 'Forbidden.'], 403);
            return;
        }

        // Destinataire est l'autre personne
        $destinataire = ($userId == $project->id_etudiant) ? $project->id_encadrant : $project->id_etudiant;
        
        if (!$destinataire) {
            Security::jsonResponse(['message' => 'Aucun encadrant assigné à ce projet pour recevoir le message.'], 400);
            return;
        }

        $contenu = $_POST['contenu'] ?? '';
        $chemin_fichier = null;
        $nom_fichier = null;

        // Gestion de l'upload de fichier
        if (isset($_FILES['fichier']) && $_FILES['fichier']['error'] === UPLOAD_ERR_OK) {
            $uploadDir = __DIR__ . '/../public/uploads/chat/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }

            $fileTmpPath = $_FILES['fichier']['tmp_name'];
            $fileName = $_FILES['fichier']['name'];
            $fileSize = $_FILES['fichier']['size'];
            $fileType = $_FILES['fichier']['type'];

            // Validation de l'extension
            $allowedExtensions = ['pdf', 'png', 'jpg', 'jpeg'];
            $fileExtension = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));

            if (!in_array($fileExtension, $allowedExtensions)) {
                Security::jsonResponse(['message' => 'Format de fichier non autorisé (PDF ou Images uniquement).'], 400);
                return;
            }

            // Générer un nom unique
            $newFileName = 'chat_' . $id_projet . '_' . time() . '_' . md5($fileName) . '.' . $fileExtension;
            $destPath = $uploadDir . $newFileName;

            if (move_uploaded_file($fileTmpPath, $destPath)) {
                $chemin_fichier = '/uploads/chat/' . $newFileName;
                $nom_fichier = $fileName;
            } else {
                Security::jsonResponse(['message' => 'Erreur lors de l\'enregistrement du fichier.'], 500);
                return;
            }
        }

        if (empty($contenu) && empty($chemin_fichier)) {
            Security::jsonResponse(['message' => 'Message vide.'], 400);
            return;
        }

        $message = new Message();
        $message->id_projet = $id_projet;
        $message->id_expediteur = $userId;
        $message->id_destinataire = $destinataire;
        $message->contenu = $contenu;
        $message->chemin_fichier = $chemin_fichier;
        $message->nom_fichier = $nom_fichier;

        if ($message->create()) {
            // Notify the recipient about the new message
            $senderName = $userData->data->nom ?? 'Utilisateur';
            Notification::sendTo(
                $destinataire,
                "Nouveau message de " . $senderName . " dans le projet \"" . $project->titre . "\".",
                'message'
            );
            Security::jsonResponse(['message' => 'Message envoyé.']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors de l\'envoi du message.'], 500);
        }
    }
}
