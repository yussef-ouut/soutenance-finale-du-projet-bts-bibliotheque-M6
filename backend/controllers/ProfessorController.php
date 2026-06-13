<?php
require_once __DIR__ . '/../models/User.php';
require_once __DIR__ . '/../models/Project.php';
require_once __DIR__ . '/../models/Stage.php';
require_once __DIR__ . '/../models/Suivi.php';
require_once __DIR__ . '/../models/Report.php';
require_once __DIR__ . '/../models/Notification.php';
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../utils/JwtUtils.php';

class ProfessorController {

    private function requireEncadrantAccess() {
        $token = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($token);

        if (!$userData) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return false;
        }

        $role = $userData->data->role ?? '';
        if ($role !== 'encadrant' && $role !== 'professeur') {
            Security::jsonResponse(['message' => 'Accès refusé. Réservé aux encadrants.'], 403);
            return false;
        }

        return $userData;
    }
    
    public function getMyStudents() {
        $userData = $this->requireEncadrantAccess();
        if (!$userData) {
            return;
        }
        
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("
            SELECT DISTINCT u.id, u.nom, u.email, u.role, p.titre as projet_titre, p.filiere, p.etat as projet_etat
            FROM utilisateurs u
            INNER JOIN projets p ON p.id_etudiant = u.id
            WHERE p.id_encadrant = :prof_id
            ORDER BY u.nom
        ");
        $stmt->bindValue(':prof_id', $userData->data->id);
        $stmt->execute();
        $students = $stmt->fetchAll();
        
        Security::jsonResponse($students);
    }
    
    public function getAllProjectsForValidation() {
        $userData = $this->requireEncadrantAccess();
        if (!$userData) {
            return;
        }
        
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("
            SELECT p.*, u.nom as etudiant_nom 
            FROM projets p 
            JOIN utilisateurs u ON p.id_etudiant = u.id 
            WHERE p.id_encadrant = :prof_id
            ORDER BY p.created_at DESC
        ");
        $stmt->bindValue(':prof_id', $userData->data->id);
        $stmt->execute();
        $projects = $stmt->fetchAll();
        
        Security::jsonResponse($projects);
    }
    
    public function assignToProject() {
        if (!$this->requireEncadrantAccess()) {
            return;
        }
        
        $data = json_decode(file_get_contents("php://input"));
        
        if (!empty($data->projectId) && !empty($data->professorId)) {
            $db = Database::getInstance()->getConnection();
            $stmt = $db->prepare("
                UPDATE projets SET id_encadrant = ? WHERE id = ?
            ");
            
            if ($stmt->execute([$data->professorId, $data->projectId])) {
                // Notify the student that a professor was assigned
                try {
                    $pStmt = $db->prepare("SELECT id_etudiant, titre FROM projets WHERE id = ?");
                    $pStmt->execute([$data->projectId]);
                    $pRow = $pStmt->fetch(PDO::FETCH_ASSOC);
                    if ($pRow) {
                        $profStmt = $db->prepare("SELECT nom FROM utilisateurs WHERE id = ?");
                        $profStmt->execute([$data->professorId]);
                        $profRow = $profStmt->fetch(PDO::FETCH_ASSOC);
                        $profName = $profRow['nom'] ?? 'Un professeur';
                        Notification::sendTo(
                            $pRow['id_etudiant'],
                            $profName . " a été désigné comme encadrant de votre projet \"" . $pRow['titre'] . "\".",
                            'info'
                        );
                    }
                } catch (Exception $e) {}
                Security::jsonResponse(['message' => 'Professeur assigné au projet']);
            } else {
                Security::jsonResponse(['message' => 'Erreur assignation'], 500);
            }
        } else {
            Security::jsonResponse(['message' => 'Données incomplètes'], 400);
        }
    }
    
    public function getMySuivisToValidate() {
        if (!$this->requireEncadrantAccess()) {
            return;
        }
        
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("
            SELECT s.*, u.nom as etudiant_nom, p.titre as projet_titre
            FROM suivis s
            JOIN utilisateurs u ON s.id_etudiant = u.id
            LEFT JOIN projets p ON s.id_projet = p.id
            WHERE s.statut_validation = 'en_attente'
            ORDER BY s.date_suivi DESC
        ");
        $stmt->execute();
        $suivis = $stmt->fetchAll();
        
        Security::jsonResponse($suivis);
    }
    
    public function addProfessorComment() {
        if (!$this->requireEncadrantAccess()) {
            return;
        }
        
        $data = json_decode(file_get_contents("php://input"));
        
        if (!empty($data->suiviId) && !empty($data->commentaire)) {
            $db = Database::getInstance()->getConnection();
            
            // Get student details
            $suivStmt = $db->prepare("SELECT id_etudiant, pourcentage_avancement FROM suivis WHERE id = ?");
            $suivStmt->execute([$data->suiviId]);
            $suiviInfo = $suivStmt->fetch(PDO::FETCH_ASSOC);

            $stmt = $db->prepare("
                UPDATE suivis 
                SET commentaire_encadrant = ?, statut_validation = 'valide'
                WHERE id = ?
            ");
            
            if ($stmt->execute([$data->commentaire, $data->suiviId])) {
                if ($suiviInfo) {
                    try {
                        $notif = new Notification();
                        $notif->id_user = $suiviInfo['id_etudiant'];
                        $notif->message = "Votre encadrant a validé votre suivi d'avancement (" . $suiviInfo['pourcentage_avancement'] . "%) et a ajouté un commentaire.";
                        $notif->type = 'info';
                        $notif->create();
                    } catch (Exception $e) {}
                }
                Security::jsonResponse(['message' => 'Commentaire ajouté et suivi validé']);
            } else {
                Security::jsonResponse(['message' => 'Erreur ajout commentaire'], 500);
            }
        } else {
            Security::jsonResponse(['message' => 'Données incomplètes'], 400);
        }
    }

    public function validateProject($id) {
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        $project = new Project();
        $project->id = $id;

        if (!$project->readOne()) {
            Security::jsonResponse(['message' => 'Projet introuvable'], 404);
            return;
        }

        if ((int)$project->avancement < 100) {
            Security::jsonResponse(['message' => 'Le projet ne peut pas être validé. Il doit obligatoirement être mis à 100% d\'avancement par son professeur encadrant.'], 400);
            return;
        }

        if (in_array($project->etat, ['valide', 'termine'], true)) {
            Security::jsonResponse(['message' => 'Projet déjà validé'], 400);
            return;
        }

        if ($project->validateForLibrary($id)) {
            Notification::sendTo(
                $project->id_etudiant,
                "Félicitations ! Votre projet \"" . $project->titre . "\" a été validé par votre encadrant et est maintenant publié dans la bibliothèque.",
                'success'
            );
            Notification::notifyAllAdmins(
                "Le professeur a validé le projet \"" . $project->titre . "\" de l'étudiant (ID " . $project->id_etudiant . "). Il est maintenant publié dans la bibliothèque.",
                'info'
            );

            Security::jsonResponse(['message' => 'Projet validé et publié dans la bibliothèque']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors de la validation'], 500);
        }
    }

    public function rejectProject($id) {
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        $project = new Project();
        $project->id = $id;

        if (!$project->readOne()) {
            Security::jsonResponse(['message' => 'Projet introuvable'], 404);
            return;
        }

        if ($project->reject($id)) {
            Notification::sendTo(
                $project->id_etudiant,
                "Votre projet \"" . $project->titre . "\" a été refusé par votre encadrant.",
                'error'
            );
            Notification::notifyAllAdmins(
                "Le professeur a refusé le projet \"" . $project->titre . "\" de l'étudiant (ID " . $project->id_etudiant . ").",
                'warning'
            );

            Security::jsonResponse(['message' => 'Projet refusé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors du refus'], 500);
        }
    }

    public function getAllReports() {
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        try {
            $report = new Report();
            $stmt = $report->readAllForAdmin();
            $reports = $stmt->fetchAll(PDO::FETCH_ASSOC) ?: [];

            $uploadDir = __DIR__ . '/../uploads/reports/';
            if (is_dir($uploadDir)) {
                foreach (array_diff(scandir($uploadDir), ['.', '..']) as $file) {
                    $path = '/uploads/reports/' . $file;
                    $found = false;
                    foreach ($reports as $r) {
                        $chemin = $r['chemin_fichier'] ?? '';
                        if ($chemin === $path || str_contains($chemin, $file)) {
                            $found = true;
                            break;
                        }
                    }
                    if (!$found) {
                        $reports[] = [
                            'id' => 'orphan_' . $file,
                            'titre' => preg_replace('/\.pdf$/i', '', $file),
                            'type' => 'projet',
                            'date_depot' => date('Y-m-d', filemtime($uploadDir . $file)),
                            'statut' => 'en_attente',
                            'chemin_fichier' => $path,
                            'etudiant_nom' => 'Fichier non indexé',
                            'projet_titre' => null,
                            'is_orphan_file' => true,
                        ];
                    }
                }
            }

            Security::jsonResponse($reports);
        } catch (Exception $e) {
            error_log('Professor getAllReports: ' . $e->getMessage());
            Security::jsonResponse(['message' => 'Erreur lors du chargement des rapports'], 500);
        }
    }

    public function deleteReport($id) {
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        if (is_string($id) && str_starts_with($id, 'orphan_')) {
            $fileName = substr($id, 7);
            $filePath = __DIR__ . '/../uploads/reports/' . basename($fileName);
            if (file_exists($filePath) && unlink($filePath)) {
                Security::jsonResponse(['message' => 'Fichier supprimé']);
            } else {
                Security::jsonResponse(['message' => 'Fichier introuvable'], 404);
            }
            return;
        }

        $reportModel = new Report();
        $row = $reportModel->readOne($id);

        if (!$row) {
            Security::jsonResponse(['message' => 'Rapport introuvable'], 404);
            return;
        }

        if (!empty($row['chemin_fichier'])) {
            $filePath = __DIR__ . '/..' . $row['chemin_fichier'];
            if (file_exists($filePath)) {
                @unlink($filePath);
            }
        }

        $reportModel->id = $id;

        if ($reportModel->delete()) {
            Security::jsonResponse(['message' => 'Rapport supprimé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur suppression'], 500);
        }
    }

    public function validateReport($id) {
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        $reportModel = new Report();
        $row = $reportModel->readOne($id);

        if (!$row) {
            Security::jsonResponse(['message' => 'Rapport introuvable'], 404);
            return;
        }

        if ($row['statut'] === 'valide') {
            Security::jsonResponse(['message' => 'Rapport déjà validé'], 400);
            return;
        }

        if ($reportModel->validateReport($id)) {
            Notification::sendTo(
                $row['id_etudiant'],
                "Votre rapport \"" . $row['titre'] . "\" a été validé par votre encadrant.",
                'success'
            );
            Notification::notifyAllAdmins(
                "Le professeur a validé le rapport \"" . $row['titre'] . "\" de l'étudiant " . ($row['etudiant_nom'] ?? '') . ".",
                'info'
            );

            Security::jsonResponse(['message' => 'Rapport validé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors de la validation'], 500);
        }
    }

    public function rejectReport($id) {
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        $reportModel = new Report();
        $row = $reportModel->readOne($id);

        if (!$row) {
            Security::jsonResponse(['message' => 'Rapport introuvable'], 404);
            return;
        }

        if ($reportModel->rejectReport($id)) {
            Notification::sendTo(
                $row['id_etudiant'],
                "Votre rapport \"" . $row['titre'] . "\" a été refusé par votre encadrant.",
                'error'
            );
            Notification::notifyAllAdmins(
                "Le professeur a refusé le rapport \"" . $row['titre'] . "\" de l'étudiant " . ($row['etudiant_nom'] ?? '') . ".",
                'warning'
            );

            Security::jsonResponse(['message' => 'Rapport refusé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors du refus'], 500);
        }
    }

    public function getAllStagesForValidation() {
        $userData = $this->requireEncadrantAccess();
        if (!$userData) {
            return;
        }
        
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("
            SELECT s.*, u.nom as etudiant_nom 
            FROM stages s 
            JOIN utilisateurs u ON s.id_etudiant = u.id 
            WHERE s.id_encadrant = :prof_id
            ORDER BY s.created_at DESC
        ");
        $stmt->bindValue(':prof_id', $userData->data->id);
        $stmt->execute();
        $stages = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        Security::jsonResponse($stages ?: []);
    }

    public function validateStage($id) {
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        $db = Database::getInstance()->getConnection();
        $stgStmt = $db->prepare("SELECT id_etudiant, entreprise FROM stages WHERE id = ?");
        $stgStmt->execute([$id]);
        $stageInfo = $stgStmt->fetch(PDO::FETCH_ASSOC);

        $stmt = $db->prepare("UPDATE stages SET etat = 'valide', visibilite = 'public' WHERE id = ?");
        if ($stmt->execute([$id])) {
            if ($stageInfo) {
                Notification::sendTo(
                    $stageInfo['id_etudiant'],
                    "Votre stage chez \"" . $stageInfo['entreprise'] . "\" a été validé par votre encadrant.",
                    'success'
                );
                Notification::notifyAllAdmins(
                    "Le professeur a validé le stage chez \"" . $stageInfo['entreprise'] . "\" de l'étudiant (ID " . $stageInfo['id_etudiant'] . ").",
                    'info'
                );
            }
            Security::jsonResponse(['message' => 'Stage validé et publié dans la bibliothèque']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors de la validation du stage'], 500);
        }
    }

    public function rejectStage($id) {
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        $db = Database::getInstance()->getConnection();
        $stgStmt = $db->prepare("SELECT id_etudiant, entreprise FROM stages WHERE id = ?");
        $stgStmt->execute([$id]);
        $stageInfo = $stgStmt->fetch(PDO::FETCH_ASSOC);

        $stmt = $db->prepare("UPDATE stages SET etat = 'refuse', visibilite = 'prive' WHERE id = ?");
        if ($stmt->execute([$id])) {
            if ($stageInfo) {
                Notification::sendTo(
                    $stageInfo['id_etudiant'],
                    "Votre stage chez \"" . $stageInfo['entreprise'] . "\" a été refusé par votre encadrant.",
                    'error'
                );
                Notification::notifyAllAdmins(
                    "Le professeur a refusé le stage chez \"" . $stageInfo['entreprise'] . "\" de l'étudiant (ID " . $stageInfo['id_etudiant'] . ").",
                    'warning'
                );
            }
            Security::jsonResponse(['message' => 'Stage refusé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors du refus du stage'], 500);
        }
    }
}
