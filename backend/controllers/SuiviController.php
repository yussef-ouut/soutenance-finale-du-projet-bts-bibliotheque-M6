<?php
/**
 * FICHIER : SuiviController.php
 * RÔLE : Contrôleur du Suivi d'avancement des projets et stages
 * BUT : Gère le système de suivi de progression des étudiants :
 *       - Lister les suivis d'un étudiant (getByStudent)
 *       - Créer un nouveau suivi d'avancement (create)
 *       - Valider un suivi par l'encadrant ou l'admin (validate)
 *       Le suivi permet à l'étudiant de décrire ses travaux et son pourcentage d'avancement,
 *       et à l'encadrant de valider et commenter la progression.
 */

// Inclusion du modèle Suivi pour les opérations sur la table 'suivis'
require_once __DIR__ . '/../models/Suivi.php';
// Inclusion du modèle Notification pour envoyer des alertes
require_once __DIR__ . '/../models/Notification.php';
// Inclusion de l'utilitaire JWT pour l'authentification
require_once __DIR__ . '/../utils/JwtUtils.php';
// Inclusion de l'utilitaire de sécurité pour les réponses JSON
require_once __DIR__ . '/../utils/Security.php';

// Classe contrôleur pour la gestion des suivis d'avancement
class SuiviController {

    /**
     * Récupérer tous les suivis de l'étudiant connecté
     * L'étudiant ne voit que ses propres suivis
     */
    public function getByStudent() {
        // Récupérer et valider le token JWT
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        // Vérifier l'authentification
        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        // Gérer les deux formats possibles du payload JWT (tableau ou objet)
        $studentId = is_array($userData) ? $userData['data']['id'] : $userData->data->id;

        // Créer une instance du modèle Suivi
        $suivi = new Suivi();
        // Lire tous les suivis de cet étudiant
        $stmt = $suivi->readByStudent($studentId);
        // Compter le nombre de suivis trouvés
        $num = $stmt->rowCount();

        // Si des suivis existent
        if($num > 0) {
            // Tableau pour stocker les suivis
            $arr = [];
            // Parcourir chaque suivi et l'ajouter au tableau
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $arr[] = $row;
            }
            // Renvoyer la liste des suivis en JSON
            Security::jsonResponse($arr);
        } else {
            // Si aucun suivi, renvoyer un tableau vide
            Security::jsonResponse([]);
        }
    }


    /**
     * Créer un nouveau suivi d'avancement
     * L'étudiant décrit les travaux réalisés et son pourcentage d'avancement
     */
    public function create() {
        // Récupérer et valider le token JWT
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        // Vérifier l'authentification
        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        // Lire les données JSON de la requête
        $data = json_decode(file_get_contents("php://input"));

        // Vérifier que la description des travaux est fournie (champ obligatoire)
        if(!empty($data->description_travaux)) {
            // Créer une instance du modèle Suivi
            $suivi = new Suivi();
            // Lier le suivi à l'étudiant connecté
            $suivi->id_etudiant = $userData->data->id;
            
            // Gérer les chaînes vides envoyées par le frontend : les convertir en NULL pour la BDD
            $suivi->id_projet = (!empty($data->id_projet)) ? $data->id_projet : null;
            $suivi->id_stage = (!empty($data->id_stage)) ? $data->id_stage : null;
            
            // Assigner le pourcentage d'avancement (par défaut 0%)
            $suivi->pourcentage_avancement = $data->pourcentage_avancement ?? 0;
            // Assigner la description des travaux réalisés
            $suivi->description_travaux = $data->description_travaux;

            // Tenter de créer le suivi en base de données
            if($suivi->create()) {
                // Envoyer une notification au professeur encadrant du projet/stage concerné
                try {
                    // Obtenir la connexion à la base de données
                    $db = Database::getInstance()->getConnection();
                    $encadrantId = null;
                    $contextName = '';
                    // Si le suivi est lié à un projet, chercher l'encadrant et le titre du projet
                    if (!empty($suivi->id_projet)) {
                        $pStmt = $db->prepare("SELECT id_encadrant, titre FROM projets WHERE id = ?");
                        $pStmt->execute([$suivi->id_projet]);
                        $pRow = $pStmt->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $pRow['id_encadrant'] ?? null;
                        $contextName = 'le projet "' . ($pRow['titre'] ?? '') . '"';
                    // Si le suivi est lié à un stage, chercher l'encadrant et le nom d'entreprise
                    } elseif (!empty($suivi->id_stage)) {
                        $sStmt = $db->prepare("SELECT id_encadrant, entreprise FROM stages WHERE id = ?");
                        $sStmt->execute([$suivi->id_stage]);
                        $sRow = $sStmt->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $sRow['id_encadrant'] ?? null;
                        $contextName = 'le stage chez "' . ($sRow['entreprise'] ?? '') . '"';
                    }
                    // Si un encadrant est trouvé, lui envoyer la notification
                    if ($encadrantId) {
                        Notification::sendTo(
                            $encadrantId,
                            "L'étudiant " . $userData->data->nom . " a soumis un suivi d'avancement (" . $suivi->pourcentage_avancement . "%) pour " . $contextName . ".",
                            'info'
                        );
                    }
                } catch (Exception $e) {}
                // Renvoyer un message de succès
                Security::jsonResponse(['message' => 'Tracking update created.']);
            } else {
                // Si la création échoue
                Security::jsonResponse(['message' => 'Unable to create tracking update.'], 503);
            }
        } else {
            // Si la description des travaux manque
            Security::jsonResponse(['message' => 'Incomplete data.'], 400);
        }
    }

    /**
     * Valider ou commenter un suivi d'avancement
     * Seuls les encadrants et les administrateurs peuvent valider
     */
    public function validate($id) {
        // Récupérer et valider le token JWT
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        // Vérifier que l'utilisateur est un encadrant ou un administrateur
        if (!$userData || ($userData->data->role !== 'encadrant' && $userData->data->role !== 'administrateur')) {
            Security::jsonResponse(['message' => 'Unauthorized. Only supervisors/admins can validate.'], 403);
            return;
        }

        // Lire les données JSON (statut et commentaire du professeur)
        $data = json_decode(file_get_contents("php://input"));
        
        // Vérifier que le statut et le commentaire sont fournis
        if(!empty($data->statut) && !empty($data->commentaire)) {
            // Créer une instance du modèle Suivi
            $suivi = new Suivi();
            // Tenter de valider le suivi (mettre à jour statut + commentaire)
            if($suivi->validate($id, $data->statut, $data->commentaire)) {
                 // Notifier l'étudiant de la validation de son suivi
                 try {
                     // Obtenir la connexion à la base de données
                     $db = Database::getInstance()->getConnection();
                     // Récupérer l'ID de l'étudiant concerné par ce suivi
                     $sStmt = $db->prepare("SELECT id_etudiant FROM suivis WHERE id = ?");
                     $sStmt->execute([$id]);
                     $sRow = $sStmt->fetch(PDO::FETCH_ASSOC);
                     // Si l'étudiant est trouvé, lui envoyer une notification
                     if ($sRow) {
                         // Déterminer le libellé du statut en français
                         $statusLabel = $data->statut === 'valide' ? 'validé' : 'commenté';
                         // Envoyer la notification à l'étudiant
                         Notification::sendTo(
                             $sRow['id_etudiant'],
                             "Votre suivi d'avancement a été " . $statusLabel . " par " . ($userData->data->nom ?? 'votre encadrant') . ". Commentaire: \"" . $data->commentaire . "\"",
                             $data->statut === 'valide' ? 'success' : 'info'
                         );
                     }
                 } catch (Exception $e) {}
                 // Renvoyer un message de succès
                 Security::jsonResponse(['message' => 'Tracking validated.']);
            } else {
                 // Si la validation échoue
                 Security::jsonResponse(['message' => 'Unable to validate.'], 503);
            }
        } else {
            // Si des données obligatoires manquent
            Security::jsonResponse(['message' => 'Incomplete data.'], 400);
        }
    }
}
