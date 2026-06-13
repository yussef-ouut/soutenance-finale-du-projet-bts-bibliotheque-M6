<?php
require_once __DIR__ . '/../models/Report.php';
require_once __DIR__ . '/../models/Notification.php';
require_once __DIR__ . '/../utils/JwtUtils.php';
require_once __DIR__ . '/../utils/Security.php';

class ReportController {

    public function getAll() {
        $report = new Report();
        $stmt = $report->read(true); // Validated only for public
        $num = $stmt->rowCount();

        if($num > 0) {
            $arr = [];
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                array_push($arr, $row);
            }
            Security::jsonResponse($arr);
        } else {
            Security::jsonResponse([]);
        }
    }

    public function getByProject($id) {
        $includePending = false;
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        if ($userData) {
            $role = $userData->data->role ?? '';
            $userId = (int) $userData->data->id;
            if (in_array($role, ['administrateur', 'encadrant', 'professeur'], true)) {
                $includePending = true;
            } else {
                require_once __DIR__ . '/../models/Project.php';
                $project = new Project();
                $project->id = $id;
                if ($project->readOne() && (int) $project->id_etudiant === $userId) {
                    $includePending = true;
                }
            }
        }

        $report = new Report();
        $stmt = $report->readByProjet($id, $includePending);
        $num = $stmt->rowCount();

        if($num > 0) {
            $arr = [];
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                array_push($arr, $row);
            }
            Security::jsonResponse($arr);
        } else {
            Security::jsonResponse([]);
        }
    }

    public function getMine() {
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        $report = new Report();
        $stmt = $report->readByStudent($userData->data->id);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        Security::jsonResponse($rows ?: []);
    }

    public function getByStage($id) {
        $includePending = false;
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        if ($userData) {
            $role = $userData->data->role ?? '';
            $userId = (int) $userData->data->id;
            if (in_array($role, ['administrateur', 'encadrant', 'professeur'], true)) {
                $includePending = true;
            } else {
                require_once __DIR__ . '/../models/Stage.php';
                $stage = new Stage();
                $stage->id = $id;
                if ($stage->readOne() && ((int) $stage->id_etudiant === $userId || (int) $stage->id_encadrant === $userId)) {
                    $includePending = true;
                }
            }
        }

        $report = new Report();
        $stmt = $report->readByStage($id, $includePending);
        $num = $stmt->rowCount();

        if($num > 0) {
            $arr = [];
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                array_push($arr, $row);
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

        if(!empty($data->titre) && !empty($data->type)) {
            $report = new Report();
            $report->titre = $data->titre;
            $reportType = strtolower($data->type);
            $report->type = in_array($reportType, ['projet', 'stage'], true) ? $reportType : 'projet';
            $report->id_etudiant = $userData->data->id;
            $report->chemin_fichier = !empty($data->chemin_fichier) ? $data->chemin_fichier : null;
            $report->statut = 'en_attente';
            
            $report->id_projet = (!empty($data->id_projet)) ? (int) $data->id_projet : null;
            $report->id_stage = (!empty($data->id_stage)) ? (int) $data->id_stage : null;

            if (empty($report->id_projet) && empty($report->id_stage)) {
                Security::jsonResponse(['message' => 'Projet ou stage requis.'], 400);
                return;
            }

            // Enforce limit of reports per project/stage
            require_once __DIR__ . '/../utils/SettingsUtils.php';
            $limit = (int) SettingsUtils::getVal('limite_rapports', 3);
            
            $db = Database::getInstance()->getConnection();
            if ($report->type === 'projet') {
                $stmt = $db->prepare("SELECT COUNT(*) as count FROM rapports WHERE id_projet = ?");
                $stmt->execute([$report->id_projet]);
            } else {
                $stmt = $db->prepare("SELECT COUNT(*) as count FROM rapports WHERE id_stage = ?");
                $stmt->execute([$report->id_stage]);
            }
            $currentCount = (int) $stmt->fetch(PDO::FETCH_ASSOC)['count'];
            if ($currentCount >= $limit) {
                Security::jsonResponse(['message' => 'Limite de rapports atteinte pour ce sujet (maximum ' . $limit . ' rapports).'], 400);
                return;
            }

            if($report->create()) {
                // Notify the professor linked to this project/stage
                try {
                    $encadrantId = null;
                    if ($report->id_projet) {
                        $pStmt = $db->prepare("SELECT id_encadrant FROM projets WHERE id = ?");
                        $pStmt->execute([$report->id_projet]);
                        $pRow = $pStmt->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $pRow['id_encadrant'] ?? null;
                    } elseif ($report->id_stage) {
                        $sStmt = $db->prepare("SELECT id_encadrant FROM stages WHERE id = ?");
                        $sStmt->execute([$report->id_stage]);
                        $sRow = $sStmt->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $sRow['id_encadrant'] ?? null;
                    }
                    if ($encadrantId) {
                        $typeLabel = $report->type === 'projet' ? 'projet' : 'stage';
                        Notification::sendTo(
                            $encadrantId,
                            "L'étudiant " . $userData->data->nom . " a déposé un rapport \"" . $data->titre . "\" pour son " . $typeLabel . " en attente de validation.",
                            'info'
                        );
                    }
                } catch (Exception $e) {}
                Security::jsonResponse(['message' => 'Report submitted.']);
            } else {
                Security::jsonResponse(['message' => 'Unable to submit report.'], 503);
            }
        } else {
            Security::jsonResponse(['message' => 'Incomplete data.'], 400);
        }
    }
}
