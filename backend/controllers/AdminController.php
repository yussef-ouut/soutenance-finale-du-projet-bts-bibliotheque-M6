<?php
require_once __DIR__ . '/../models/User.php';
require_once __DIR__ . '/../models/Project.php';
require_once __DIR__ . '/../models/Report.php';
require_once __DIR__ . '/../models/Notification.php';
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../utils/JwtUtils.php';

class AdminController {

    private function requireAdminAccess() {
        $token = JwtUtils::getAuthToken();
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return false;
        }
        return true;
    }
    
    public function getAllUsers() {
        if (!$this->requireAdminAccess()) return;
        
        $user = new User();
        $users = $user->getAll();
        
        Security::jsonResponse($users);
    }
    
    public function deleteUser($id) {
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        $user = new User();
        $user->id = $id;
        
        if ($user->delete()) {
            Security::jsonResponse(['message' => 'Utilisateur supprimé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur suppression'], 500);
        }
    }
    
    public function getStats() {
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        $db = Database::getInstance()->getConnection();
        
        $stats = [
            'users' => $db->query("SELECT COUNT(*) as count FROM utilisateurs")->fetch()['count'],
            'projects' => $db->query("SELECT COUNT(*) as count FROM projets")->fetch()['count'],
            'stages' => $db->query("SELECT COUNT(*) as count FROM stages")->fetch()['count'],
            'reports' => $db->query("SELECT COUNT(*) as count FROM rapports")->fetch()['count']
        ];
        
        Security::jsonResponse($stats);
    }
    
    public function validateProject($id) {
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        $db = Database::getInstance()->getConnection();
        
        $chk = $db->prepare("SELECT avancement FROM projets WHERE id = ?");
        $chk->execute([$id]);
        $project = $chk->fetch(PDO::FETCH_ASSOC);
        
        if (!$project) {
            Security::jsonResponse(['message' => 'Projet introuvable'], 404);
            return;
        }
        
        if ((int)$project['avancement'] < 100) {
            Security::jsonResponse(['message' => 'Le projet ne peut pas être validé. Il doit obligatoirement être mis à 100% d\'avancement par son professeur encadrant.'], 400);
            return;
        }
        
        $stmt = $db->prepare("UPDATE projets SET etat = 'valide', visibilite = 'public' WHERE id = ?");
        
        if ($stmt->execute([$id])) {
            // Notify student and professor
            try {
                $pStmt = $db->prepare("SELECT id_etudiant, id_encadrant, titre FROM projets WHERE id = ?");
                $pStmt->execute([$id]);
                $pRow = $pStmt->fetch(PDO::FETCH_ASSOC);
                if ($pRow) {
                    Notification::sendTo(
                        $pRow['id_etudiant'],
                        "L'administrateur a validé votre projet \"" . $pRow['titre'] . "\". Il est maintenant publié dans la bibliothèque.",
                        'success'
                    );
                    if (!empty($pRow['id_encadrant'])) {
                        Notification::sendTo(
                            $pRow['id_encadrant'],
                            "L'administrateur a validé le projet \"" . $pRow['titre'] . "\" de votre étudiant.",
                            'info'
                        );
                    }
                }
            } catch (Exception $e) {}
            Security::jsonResponse(['message' => 'Projet validé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur validation'], 500);
        }
    }

    public function getAllReports() {
        if (!$this->requireAdminAccess()) return;
        
        $report = new Report();
        $stmt = $report->readAllForAdmin();
        $reports = $stmt->fetchAll(PDO::FETCH_ASSOC);
        Security::jsonResponse($reports);
    }

    public function deleteReport($id) {
        if (!$this->requireAdminAccess()) return;
        
        $report = new Report();
        $report->id = $id;
        if ($report->delete()) {
            Security::jsonResponse(['message' => 'Rapport supprimé avec succès']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors de la suppression du rapport'], 500);
        }
    }

    public function validateReport($id) {
        if (!$this->requireAdminAccess()) return;
        
        $report = new Report();
        $row = $report->readOne($id);
        if ($report->validateReport($id)) {
            // Notify student & professor
            if ($row) {
                Notification::sendTo(
                    $row['id_etudiant'],
                    "L'administrateur a validé votre rapport \"" . $row['titre'] . "\".",
                    'success'
                );
                // Find the professor from the linked project or stage
                try {
                    $db = Database::getInstance()->getConnection();
                    $encadrantId = null;
                    if (!empty($row['id_projet'])) {
                        $ps = $db->prepare("SELECT id_encadrant FROM projets WHERE id = ?");
                        $ps->execute([$row['id_projet']]);
                        $pr = $ps->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $pr['id_encadrant'] ?? null;
                    } elseif (!empty($row['id_stage'])) {
                        $ss = $db->prepare("SELECT id_encadrant FROM stages WHERE id = ?");
                        $ss->execute([$row['id_stage']]);
                        $sr = $ss->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $sr['id_encadrant'] ?? null;
                    }
                    if ($encadrantId) {
                        Notification::sendTo(
                            $encadrantId,
                            "L'administrateur a validé le rapport \"" . $row['titre'] . "\" de votre étudiant.",
                            'info'
                        );
                    }
                } catch (Exception $e) {}
            }
            Security::jsonResponse(['message' => 'Rapport validé avec succès']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors de la validation du rapport'], 500);
        }
    }

    public function rejectReport($id) {
        if (!$this->requireAdminAccess()) return;
        
        $report = new Report();
        $row = $report->readOne($id);
        if ($report->rejectReport($id)) {
            // Notify student & professor
            if ($row) {
                Notification::sendTo(
                    $row['id_etudiant'],
                    "L'administrateur a refusé votre rapport \"" . $row['titre'] . "\".",
                    'error'
                );
                try {
                    $db = Database::getInstance()->getConnection();
                    $encadrantId = null;
                    if (!empty($row['id_projet'])) {
                        $ps = $db->prepare("SELECT id_encadrant FROM projets WHERE id = ?");
                        $ps->execute([$row['id_projet']]);
                        $pr = $ps->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $pr['id_encadrant'] ?? null;
                    } elseif (!empty($row['id_stage'])) {
                        $ss = $db->prepare("SELECT id_encadrant FROM stages WHERE id = ?");
                        $ss->execute([$row['id_stage']]);
                        $sr = $ss->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $sr['id_encadrant'] ?? null;
                    }
                    if ($encadrantId) {
                        Notification::sendTo(
                            $encadrantId,
                            "L'administrateur a refusé le rapport \"" . $row['titre'] . "\" de votre étudiant.",
                            'warning'
                        );
                    }
                } catch (Exception $e) {}
            }
            Security::jsonResponse(['message' => 'Rapport rejeté avec succès']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors du rejet du rapport'], 500);
        }
    }

    public function getRecentActivities() {
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        $db = Database::getInstance()->getConnection();
        $activities = [];
        
        // 1. Recent Users
        try {
            $stmt = $db->query("
                SELECT nom, role, created_at 
                FROM utilisateurs 
                ORDER BY created_at DESC 
                LIMIT 5
            ");
            while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $activities[] = [
                    'type' => 'user_registered',
                    'title' => 'Nouvel utilisateur enregistré',
                    'description' => "L'utilisateur " . $row['nom'] . " (" . $row['role'] . ") a rejoint la plateforme.",
                    'date' => $row['created_at'],
                    'color' => 'bg-blue-500'
                ];
            }
        } catch (Exception $e) {}
        
        // 2. Recent Projects
        try {
            $stmt = $db->query("
                SELECT p.titre, u.nom as etudiant_nom, p.created_at, p.etat
                FROM projets p
                JOIN utilisateurs u ON p.id_etudiant = u.id
                ORDER BY p.created_at DESC 
                LIMIT 5
            ");
            while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $activities[] = [
                    'type' => 'project_created',
                    'title' => 'Nouveau projet soumis',
                    'description' => "L'étudiant " . $row['etudiant_nom'] . " a soumis le projet : " . $row['titre'] . " (Statut: " . $row['etat'] . ").",
                    'date' => $row['created_at'],
                    'color' => $row['etat'] === 'valide' ? 'bg-green-500' : ($row['etat'] === 'refuse' ? 'bg-red-500' : 'bg-amber-500')
                ];
            }
        } catch (Exception $e) {}
        
        // 3. Recent Reports
        try {
            $stmt = $db->query("
                SELECT r.titre, u.nom as etudiant_nom, r.created_at, r.statut
                FROM rapports r
                JOIN utilisateurs u ON r.id_etudiant = u.id
                ORDER BY r.created_at DESC 
                LIMIT 5
            ");
            while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $activities[] = [
                    'type' => 'report_uploaded',
                    'title' => 'Rapport téléversé',
                    'description' => "L'étudiant " . $row['etudiant_nom'] . " a mis en ligne le rapport : " . $row['titre'] . ".",
                    'date' => $row['created_at'],
                    'color' => 'bg-indigo-500'
                ];
            }
        } catch (Exception $e) {}

        // Sort all activities by date DESC
        usort($activities, function($a, $b) {
            return strcmp($b['date'], $a['date']);
        });
        
        // Slice top 10
        $activities = array_slice($activities, 0, 10);
        
        Security::jsonResponse($activities);
    }

    public function getAllProjects() {
        if (!$this->requireAdminAccess()) return;
        
        $db = Database::getInstance()->getConnection();
        $stmt = $db->query("
            SELECT p.*, u.nom as etudiant_nom, enc.nom as encadrant_nom 
            FROM projets p 
            JOIN utilisateurs u ON p.id_etudiant = u.id 
            LEFT JOIN utilisateurs enc ON p.id_encadrant = enc.id 
            ORDER BY p.created_at DESC
        ");
        $projects = $stmt->fetchAll(PDO::FETCH_ASSOC);
        Security::jsonResponse($projects);
    }

    public function deleteProject($id) {
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("DELETE FROM projets WHERE id = ?");
        if ($stmt->execute([$id])) {
            Security::jsonResponse(['message' => 'Projet supprimé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur suppression projet'], 500);
        }
    }

    public function getAllStages() {
        if (!$this->requireAdminAccess()) return;
        
        $db = Database::getInstance()->getConnection();
        $stmt = $db->query("
            SELECT s.*, u.nom as etudiant_nom, enc.nom as encadrant_nom 
            FROM stages s 
            JOIN utilisateurs u ON s.id_etudiant = u.id 
            LEFT JOIN utilisateurs enc ON s.id_encadrant = enc.id
            ORDER BY s.created_at DESC
        ");
        $stages = $stmt->fetchAll(PDO::FETCH_ASSOC);
        Security::jsonResponse($stages);
    }

    public function validateStage($id) {
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        $db = Database::getInstance()->getConnection();
        // Get stage info before update for notification
        $infoStmt = $db->prepare("SELECT id_etudiant, id_encadrant, entreprise FROM stages WHERE id = ?");
        $infoStmt->execute([$id]);
        $stageInfo = $infoStmt->fetch(PDO::FETCH_ASSOC);

        $stmt = $db->prepare("UPDATE stages SET etat = 'valide', visibilite = 'public' WHERE id = ?");
        if ($stmt->execute([$id])) {
            if ($stageInfo) {
                Notification::sendTo(
                    $stageInfo['id_etudiant'],
                    "L'administrateur a validé votre stage chez \"" . $stageInfo['entreprise'] . "\". Il est maintenant publié dans la bibliothèque.",
                    'success'
                );
                if (!empty($stageInfo['id_encadrant'])) {
                    Notification::sendTo(
                        $stageInfo['id_encadrant'],
                        "L'administrateur a validé le stage chez \"" . $stageInfo['entreprise'] . "\" de votre étudiant.",
                        'info'
                    );
                }
            }
            Security::jsonResponse(['message' => 'Stage validé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur validation stage'], 500);
        }
    }

    public function rejectStage($id) {
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        $db = Database::getInstance()->getConnection();
        // Get stage info before update for notification
        $infoStmt = $db->prepare("SELECT id_etudiant, id_encadrant, entreprise FROM stages WHERE id = ?");
        $infoStmt->execute([$id]);
        $stageInfo = $infoStmt->fetch(PDO::FETCH_ASSOC);

        $stmt = $db->prepare("UPDATE stages SET etat = 'refuse', visibilite = 'prive' WHERE id = ?");
        if ($stmt->execute([$id])) {
            if ($stageInfo) {
                Notification::sendTo(
                    $stageInfo['id_etudiant'],
                    "L'administrateur a refusé votre stage chez \"" . $stageInfo['entreprise'] . "\".",
                    'error'
                );
                if (!empty($stageInfo['id_encadrant'])) {
                    Notification::sendTo(
                        $stageInfo['id_encadrant'],
                        "L'administrateur a refusé le stage chez \"" . $stageInfo['entreprise'] . "\" de votre étudiant.",
                        'warning'
                    );
                }
            }
            Security::jsonResponse(['message' => 'Stage refusé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur rejet stage'], 500);
        }
    }

    public function deleteStage($id) {
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("DELETE FROM stages WHERE id = ?");
        if ($stmt->execute([$id])) {
            Security::jsonResponse(['message' => 'Stage supprimé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur suppression stage'], 500);
        }
    }

    private function ensureSettingsTableExists($db) {
        $db->exec("
            CREATE TABLE IF NOT EXISTS settings (
                cle VARCHAR(100) PRIMARY KEY,
                valeur TEXT NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        ");
        
        $defaults = [
            'nom_plateforme' => 'PFE Hub - BTS Marrakech M6',
            'annee_scolaire' => '2025-2026',
            'periode_soumission' => 'Ouverte',
            'limite_rapports' => '3',
            'email_contact' => 'admin@pfehub.com',
            'autoriser_inscriptions' => 'Oui',
            'mode_maintenance' => 'Non',
            'taille_max_rapport' => '10'
        ];

        foreach ($defaults as $key => $val) {
            $stmt = $db->prepare("SELECT COUNT(*) as count FROM settings WHERE cle = ?");
            $stmt->execute([$key]);
            if ($stmt->fetch()['count'] == 0) {
                $db->prepare("INSERT INTO settings (cle, valeur) VALUES (?, ?)")->execute([$key, $val]);
            }
        }
    }

    public function getSettings() {
        if (!$this->requireAdminAccess()) return;
        
        $db = Database::getInstance()->getConnection();
        $this->ensureSettingsTableExists($db);
        
        $stmt = $db->query("SELECT cle, valeur FROM settings");
        $settings = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $settings[$row['cle']] = $row['valeur'];
        }
        
        Security::jsonResponse($settings);
    }

    public function updateSettings() {
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        $data = json_decode(file_get_contents("php://input"));
        if (!$data) {
            Security::jsonResponse(['message' => 'Données invalides'], 400);
            return;
        }
        
        $db = Database::getInstance()->getConnection();
        $this->ensureSettingsTableExists($db);
        
        $stmt = $db->prepare("INSERT INTO settings (cle, valeur) VALUES (?, ?) ON DUPLICATE KEY UPDATE valeur = ?");
        foreach ($data as $key => $val) {
            $stmt->execute([$key, $val, $val]);
        }
        
        Security::jsonResponse(['message' => 'Paramètres mis à jour avec succès']);
    }
}
