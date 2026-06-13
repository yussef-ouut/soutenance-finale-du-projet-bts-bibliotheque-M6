<?php
require_once __DIR__ . '/../models/Suivi.php';
require_once __DIR__ . '/../models/Notification.php';
require_once __DIR__ . '/../utils/JwtUtils.php';
require_once __DIR__ . '/../utils/Security.php';

class SuiviController {

    public function getByStudent() {
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        // Support both array and object representation of JWT payload
        $studentId = is_array($userData) ? $userData['data']['id'] : $userData->data->id;

        $suivi = new Suivi();
        $stmt = $suivi->readByStudent($studentId);
        $num = $stmt->rowCount();

        if($num > 0) {
            $arr = [];
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $arr[] = $row;
            }
            Security::jsonResponse($arr);
        } else {
            Security::jsonResponse([]);
        }
    }


    public function create() {
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        $data = json_decode(file_get_contents("php://input"));

        if(!empty($data->description_travaux)) {
            $suivi = new Suivi();
            $suivi->id_etudiant = $userData->data->id;
            
            // Handle empty strings from frontend as NULL for database foreign keys
            $suivi->id_projet = (!empty($data->id_projet)) ? $data->id_projet : null;
            $suivi->id_stage = (!empty($data->id_stage)) ? $data->id_stage : null;
            
            $suivi->pourcentage_avancement = $data->pourcentage_avancement ?? 0;
            $suivi->description_travaux = $data->description_travaux;

            if($suivi->create()) {
                // Notify the professor linked to this project/stage
                try {
                    $db = Database::getInstance()->getConnection();
                    $encadrantId = null;
                    $contextName = '';
                    if (!empty($suivi->id_projet)) {
                        $pStmt = $db->prepare("SELECT id_encadrant, titre FROM projets WHERE id = ?");
                        $pStmt->execute([$suivi->id_projet]);
                        $pRow = $pStmt->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $pRow['id_encadrant'] ?? null;
                        $contextName = 'le projet "' . ($pRow['titre'] ?? '') . '"';
                    } elseif (!empty($suivi->id_stage)) {
                        $sStmt = $db->prepare("SELECT id_encadrant, entreprise FROM stages WHERE id = ?");
                        $sStmt->execute([$suivi->id_stage]);
                        $sRow = $sStmt->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $sRow['id_encadrant'] ?? null;
                        $contextName = 'le stage chez "' . ($sRow['entreprise'] ?? '') . '"';
                    }
                    if ($encadrantId) {
                        Notification::sendTo(
                            $encadrantId,
                            "L'étudiant " . $userData->data->nom . " a soumis un suivi d'avancement (" . $suivi->pourcentage_avancement . "%) pour " . $contextName . ".",
                            'info'
                        );
                    }
                } catch (Exception $e) {}
                Security::jsonResponse(['message' => 'Tracking update created.']);
            } else {
                Security::jsonResponse(['message' => 'Unable to create tracking update.'], 503);
            }
        } else {
            Security::jsonResponse(['message' => 'Incomplete data.'], 400);
        }
    }

    public function validate($id) {
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        if (!$userData || ($userData->data->role !== 'encadrant' && $userData->data->role !== 'administrateur')) {
            Security::jsonResponse(['message' => 'Unauthorized. Only supervisors/admins can validate.'], 403);
            return;
        }

        $data = json_decode(file_get_contents("php://input"));
        
        if(!empty($data->statut) && !empty($data->commentaire)) {
            $suivi = new Suivi();
            if($suivi->validate($id, $data->statut, $data->commentaire)) {
                 // Notify the student about the suivi validation
                 try {
                     $db = Database::getInstance()->getConnection();
                     $sStmt = $db->prepare("SELECT id_etudiant FROM suivis WHERE id = ?");
                     $sStmt->execute([$id]);
                     $sRow = $sStmt->fetch(PDO::FETCH_ASSOC);
                     if ($sRow) {
                         $statusLabel = $data->statut === 'valide' ? 'validé' : 'commenté';
                         Notification::sendTo(
                             $sRow['id_etudiant'],
                             "Votre suivi d'avancement a été " . $statusLabel . " par " . ($userData->data->nom ?? 'votre encadrant') . ". Commentaire: \"" . $data->commentaire . "\"",
                             $data->statut === 'valide' ? 'success' : 'info'
                         );
                     }
                 } catch (Exception $e) {}
                 Security::jsonResponse(['message' => 'Tracking validated.']);
            } else {
                 Security::jsonResponse(['message' => 'Unable to validate.'], 503);
            }
        } else {
            Security::jsonResponse(['message' => 'Incomplete data.'], 400);
        }
    }
}
