<?php
/**
 * FICHIER : ChatController.php
 * RÔLE : Contrôleur de la Messagerie / Chat entre étudiant et encadrant
 * BUT : Gère le système de messagerie interne liée aux projets :
 *       - Récupérer les messages d'un projet (getMessages)
 *       - Envoyer un message dans un projet (sendMessage)
 *       Seuls l'étudiant propriétaire du projet et l'encadrant assigné peuvent
 *       participer à la conversation. Les messages peuvent inclure des fichiers joints.
 */

// Inclusion du modèle Message pour les opérations sur la table 'messages'
require_once __DIR__ . '/../models/Message.php';
// Inclusion du modèle Project pour vérifier les droits d'accès au chat
require_once __DIR__ . '/../models/Project.php';
// Inclusion du modèle Notification pour alerter les destinataires
require_once __DIR__ . '/../models/Notification.php';
// Inclusion de l'utilitaire JWT pour l'authentification
require_once __DIR__ . '/../utils/JwtUtils.php';
// Inclusion de l'utilitaire de sécurité pour les réponses JSON
require_once __DIR__ . '/../utils/Security.php';

// Classe contrôleur pour la messagerie du projet
class ChatController {

    /**
     * Récupérer tous les messages d'un projet
     * Seuls l'étudiant, l'encadrant ou l'admin peuvent voir les messages
     */
    public function getMessages($id_projet) {
        // Récupérer et valider le token JWT
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        // Si l'utilisateur n'est pas authentifié, renvoyer erreur 401
        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        // Charger le projet pour vérifier les droits d'accès
        $project = new Project();
        $project->id = $id_projet;
        // Vérifier que le projet existe
        if (!$project->readOne()) {
            Security::jsonResponse(['message' => 'Project not found.'], 404);
            return;
        }

        // Récupérer l'ID et le rôle de l'utilisateur connecté
        $userId = $userData->data->id;
        $isAdmin = $userData->data->role === 'administrateur';
        
        // Vérifier les permissions : seul l'étudiant, l'encadrant ou l'admin peuvent voir le chat
        if (!$isAdmin && $userId != $project->id_etudiant && $userId != $project->id_encadrant) {
            Security::jsonResponse(['message' => 'Forbidden.'], 403);
            return;
        }

        // Créer une instance du modèle Message
        $messageModel = new Message();
        // Lire tous les messages du projet, triés par date
        $stmt = $messageModel->getByProjet($id_projet);
        // Récupérer tous les messages sous forme de tableau
        $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Renvoyer les messages en JSON
        Security::jsonResponse($messages);
    }

    /**
     * Envoyer un message dans le chat d'un projet
     * Supporte l'envoi de texte et/ou de fichiers joints (PDF, images)
     */
    public function sendMessage($id_projet) {
        // Récupérer et valider le token JWT
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        // Vérifier l'authentification
        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        // Charger le projet pour vérifier les droits
        $project = new Project();
        $project->id = $id_projet;
        // Vérifier que le projet existe
        if (!$project->readOne()) {
            Security::jsonResponse(['message' => 'Project not found.'], 404);
            return;
        }

        // Récupérer l'ID de l'expéditeur
        $userId = $userData->data->id;
        // Vérifier que l'utilisateur est l'étudiant ou l'encadrant du projet
        if ($userId != $project->id_etudiant && $userId != $project->id_encadrant) {
            Security::jsonResponse(['message' => 'Forbidden.'], 403);
            return;
        }

        // Déterminer le destinataire : c'est l'autre personne de la conversation
        // Si l'expéditeur est l'étudiant → le destinataire est l'encadrant, et vice-versa
        $destinataire = ($userId == $project->id_etudiant) ? $project->id_encadrant : $project->id_etudiant;
        
        // Vérifier qu'il y a bien un destinataire (un encadrant doit être assigné)
        if (!$destinataire) {
            Security::jsonResponse(['message' => 'Aucun encadrant assigné à ce projet pour recevoir le message.'], 400);
            return;
        }

        // Récupérer le contenu textuel du message (envoyé via POST multipart/form-data)
        $contenu = $_POST['contenu'] ?? '';
        // Variables pour le fichier joint (initialisées à null)
        $chemin_fichier = null;
        $nom_fichier = null;

        // Gestion de l'upload de fichier joint au message
        if (isset($_FILES['fichier']) && $_FILES['fichier']['error'] === UPLOAD_ERR_OK) {
            // Définir le dossier de destination pour les fichiers du chat
            $uploadDir = __DIR__ . '/../public/uploads/chat/';
            // Créer le dossier s'il n'existe pas encore
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }

            // Récupérer les informations du fichier uploadé
            $fileTmpPath = $_FILES['fichier']['tmp_name'];    // Chemin temporaire du fichier
            $fileName = $_FILES['fichier']['name'];            // Nom original du fichier
            $fileSize = $_FILES['fichier']['size'];            // Taille en octets
            $fileType = $_FILES['fichier']['type'];            // Type MIME du fichier

            // Validation de l'extension : seuls les PDF et images sont autorisés
            $allowedExtensions = ['pdf', 'png', 'jpg', 'jpeg'];
            // Extraire l'extension du fichier en minuscules
            $fileExtension = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));

            // Vérifier si l'extension est autorisée
            if (!in_array($fileExtension, $allowedExtensions)) {
                Security::jsonResponse(['message' => 'Format de fichier non autorisé (PDF ou Images uniquement).'], 400);
                return;
            }

            // Générer un nom de fichier unique pour éviter les conflits
            $newFileName = 'chat_' . $id_projet . '_' . time() . '_' . md5($fileName) . '.' . $fileExtension;
            // Construire le chemin complet de destination
            $destPath = $uploadDir . $newFileName;

            // Déplacer le fichier du dossier temporaire vers le dossier final
            if (move_uploaded_file($fileTmpPath, $destPath)) {
                // Stocker le chemin relatif pour l'enregistrement en BDD
                $chemin_fichier = '/uploads/chat/' . $newFileName;
                // Stocker le nom original du fichier pour l'affichage
                $nom_fichier = $fileName;
            } else {
                // Si le déplacement échoue, renvoyer une erreur
                Security::jsonResponse(['message' => 'Erreur lors de l\'enregistrement du fichier.'], 500);
                return;
            }
        }

        // Vérifier qu'il y a bien un contenu textuel ou un fichier (pas de message vide)
        if (empty($contenu) && empty($chemin_fichier)) {
            Security::jsonResponse(['message' => 'Message vide.'], 400);
            return;
        }

        // Créer une instance du modèle Message
        $message = new Message();
        // Assigner les propriétés du message
        $message->id_projet = $id_projet;                  // ID du projet lié
        $message->id_expediteur = $userId;                 // ID de l'expéditeur (utilisateur connecté)
        $message->id_destinataire = $destinataire;         // ID du destinataire
        $message->contenu = $contenu;                      // Contenu textuel du message
        $message->chemin_fichier = $chemin_fichier;        // Chemin du fichier joint (ou null)
        $message->nom_fichier = $nom_fichier;              // Nom original du fichier (ou null)

        // Tenter d'enregistrer le message en base de données
        if ($message->create()) {
            // Envoyer une notification au destinataire pour l'informer du nouveau message
            $senderName = $userData->data->nom ?? 'Utilisateur';
            Notification::sendTo(
                $destinataire,
                "Nouveau message de " . $senderName . " dans le projet \"" . $project->titre . "\".",
                'message'
            );
            // Renvoyer un message de succès
            Security::jsonResponse(['message' => 'Message envoyé.']);
        } else {
            // Si l'envoi échoue
            Security::jsonResponse(['message' => 'Erreur lors de l\'envoi du message.'], 500);
        }
    }
}
