<?php
/**
 * FICHIER : AdminController.php
 * RÔLE : Contrôleur d'Administration de la plateforme
 * BUT : Regroupe toutes les fonctionnalités réservées à l'administrateur :
 *       - Gestion des utilisateurs (liste, suppression)
 *       - Statistiques globales de la plateforme
 *       - Validation/refus/suppression des projets
 *       - Validation/refus/suppression des stages
 *       - Validation/refus/suppression des rapports
 *       - Activités récentes (tableau de bord)
 *       - Paramètres de la plateforme (configuration)
 *       Toutes les méthodes nécessitent une authentification admin via JWT.
 */

// Inclusion du modèle User pour gérer les utilisateurs
require_once __DIR__ . '/../models/User.php';
// Inclusion du modèle Project pour gérer les projets
require_once __DIR__ . '/../models/Project.php';
// Inclusion du modèle Report pour gérer les rapports
require_once __DIR__ . '/../models/Report.php';
// Inclusion du modèle Notification pour envoyer des alertes
require_once __DIR__ . '/../models/Notification.php';
// Inclusion de l'utilitaire de sécurité pour les réponses JSON
require_once __DIR__ . '/../utils/Security.php';
// Inclusion de l'utilitaire JWT pour l'authentification
require_once __DIR__ . '/../utils/JwtUtils.php';

// Classe contrôleur pour l'administration de la plateforme
class AdminController {

    /**
     * Méthode privée de vérification des droits administrateur
     * Vérifie que le token JWT est valide avant d'autoriser l'accès
     * Retourne true si autorisé, false sinon
     */
    private function requireAdminAccess() {
        // Récupérer le token JWT depuis l'en-tête de la requête
        $token = JwtUtils::getAuthToken();
        // Vérifier la validité du token
        if (!JwtUtils::verify($token)) {
            // Si le token est invalide, renvoyer une erreur 401
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return false;
        }
        // Token valide, autoriser l'accès
        return true;
    }
    
    /**
     * Récupérer la liste de tous les utilisateurs de la plateforme
     * Utilisé dans le panneau d'administration pour gérer les comptes
     */
    public function getAllUsers() {
        // Vérifier les droits admin
        if (!$this->requireAdminAccess()) return;
        
        // Créer une instance du modèle User
        $user = new User();
        // Récupérer tous les utilisateurs depuis la base de données
        $users = $user->getAll();
        
        // Renvoyer la liste des utilisateurs en JSON
        Security::jsonResponse($users);
    }
    
    /**
     * Supprimer un utilisateur par son ID
     * L'admin peut supprimer n'importe quel compte utilisateur
     */
    public function deleteUser($id) {
        // Récupérer les en-têtes HTTP de la requête
        $headers = getallheaders();
        // Extraire le token JWT depuis l'en-tête Authorization
        $token = $headers['Authorization'] ?? '';
        // Nettoyer le préfixe "Bearer " du token
        $token = str_replace('Bearer ', '', $token);
        
        // Vérifier que le token est valide
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        // Créer une instance du modèle User
        $user = new User();
        // Assigner l'ID de l'utilisateur à supprimer
        $user->id = $id;
        
        // Tenter de supprimer l'utilisateur de la base de données
        if ($user->delete()) {
            Security::jsonResponse(['message' => 'Utilisateur supprimé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur suppression'], 500);
        }
    }
    
    /**
     * Récupérer les statistiques globales de la plateforme
     * Nombre total d'utilisateurs, projets, stages et rapports
     */
    public function getStats() {
        // Récupérer et vérifier le token JWT
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        // Vérifier l'authentification
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        
        // Construire le tableau de statistiques avec des requêtes SQL COUNT
        $stats = [
            'users' => $db->query("SELECT COUNT(*) as count FROM utilisateurs")->fetch()['count'],     // Nombre total d'utilisateurs
            'projects' => $db->query("SELECT COUNT(*) as count FROM projets")->fetch()['count'],        // Nombre total de projets
            'stages' => $db->query("SELECT COUNT(*) as count FROM stages")->fetch()['count'],           // Nombre total de stages
            'reports' => $db->query("SELECT COUNT(*) as count FROM rapports")->fetch()['count']         // Nombre total de rapports
        ];
        
        // Renvoyer les statistiques en JSON
        Security::jsonResponse($stats);
    }
    
    /**
     * Valider un projet et le publier dans la bibliothèque
     * Le projet doit avoir un avancement de 100% pour être validé
     */
    public function validateProject($id) {
        // Récupérer et vérifier le token JWT
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        // Vérifier l'authentification
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        
        // Vérifier l'avancement du projet avant validation
        $chk = $db->prepare("SELECT avancement FROM projets WHERE id = ?");
        $chk->execute([$id]);
        $project = $chk->fetch(PDO::FETCH_ASSOC);
        
        // Si le projet n'existe pas
        if (!$project) {
            Security::jsonResponse(['message' => 'Projet introuvable'], 404);
            return;
        }
        
        // Le projet doit être à 100% d'avancement pour être validé
        if ((int)$project['avancement'] < 100) {
            Security::jsonResponse(['message' => 'Le projet ne peut pas être validé. Il doit obligatoirement être mis à 100% d\'avancement par son professeur encadrant.'], 400);
            return;
        }
        
        // Mettre à jour l'état du projet à 'valide' et la visibilité à 'public'
        $stmt = $db->prepare("UPDATE projets SET etat = 'valide', visibilite = 'public' WHERE id = ?");
        
        // Exécuter la mise à jour
        if ($stmt->execute([$id])) {
            // Notifier l'étudiant et le professeur encadrant de la validation
            try {
                // Récupérer les informations du projet (étudiant, encadrant, titre)
                $pStmt = $db->prepare("SELECT id_etudiant, id_encadrant, titre FROM projets WHERE id = ?");
                $pStmt->execute([$id]);
                $pRow = $pStmt->fetch(PDO::FETCH_ASSOC);
                if ($pRow) {
                    // Notifier l'étudiant que son projet a été validé
                    Notification::sendTo(
                        $pRow['id_etudiant'],
                        "L'administrateur a validé votre projet \"" . $pRow['titre'] . "\". Il est maintenant publié dans la bibliothèque.",
                        'success'
                    );
                    // Si un encadrant est assigné, le notifier aussi
                    if (!empty($pRow['id_encadrant'])) {
                        Notification::sendTo(
                            $pRow['id_encadrant'],
                            "L'administrateur a validé le projet \"" . $pRow['titre'] . "\" de votre étudiant.",
                            'info'
                        );
                    }
                }
            } catch (Exception $e) {}
            // Renvoyer le message de succès
            Security::jsonResponse(['message' => 'Projet validé']);
        } else {
            // Si la mise à jour échoue
            Security::jsonResponse(['message' => 'Erreur validation'], 500);
        }
    }

    /**
     * Récupérer tous les rapports pour le panneau d'administration
     * Inclut tous les rapports, quel que soit leur statut
     */
    public function getAllReports() {
        // Vérifier les droits admin
        if (!$this->requireAdminAccess()) return;
        
        // Créer une instance du modèle Report
        $report = new Report();
        // Lire tous les rapports (pour l'administration, pas de filtre de statut)
        $stmt = $report->readAllForAdmin();
        // Récupérer tous les rapports sous forme de tableau
        $reports = $stmt->fetchAll(PDO::FETCH_ASSOC);
        // Renvoyer la liste des rapports
        Security::jsonResponse($reports);
    }

    /**
     * Supprimer un rapport par son ID
     */
    public function deleteReport($id) {
        // Vérifier les droits admin
        if (!$this->requireAdminAccess()) return;
        
        // Créer une instance du modèle Report
        $report = new Report();
        // Assigner l'ID du rapport à supprimer
        $report->id = $id;
        // Tenter de supprimer le rapport
        if ($report->delete()) {
            Security::jsonResponse(['message' => 'Rapport supprimé avec succès']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors de la suppression du rapport'], 500);
        }
    }

    /**
     * Valider un rapport (changer son statut à 'valide')
     * Notifie l'étudiant et l'encadrant de la validation
     */
    public function validateReport($id) {
        // Vérifier les droits admin
        if (!$this->requireAdminAccess()) return;
        
        // Créer une instance du modèle Report
        $report = new Report();
        // Lire les détails du rapport avant la validation (pour les notifications)
        $row = $report->readOne($id);
        // Tenter de valider le rapport
        if ($report->validateReport($id)) {
            // Notifier l'étudiant et le professeur encadrant
            if ($row) {
                // Notifier l'étudiant que son rapport a été validé
                Notification::sendTo(
                    $row['id_etudiant'],
                    "L'administrateur a validé votre rapport \"" . $row['titre'] . "\".",
                    'success'
                );
                // Chercher l'encadrant lié au projet ou au stage du rapport
                try {
                    $db = Database::getInstance()->getConnection();
                    $encadrantId = null;
                    // Si le rapport est lié à un projet, chercher l'encadrant du projet
                    if (!empty($row['id_projet'])) {
                        $ps = $db->prepare("SELECT id_encadrant FROM projets WHERE id = ?");
                        $ps->execute([$row['id_projet']]);
                        $pr = $ps->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $pr['id_encadrant'] ?? null;
                    // Si le rapport est lié à un stage, chercher l'encadrant du stage
                    } elseif (!empty($row['id_stage'])) {
                        $ss = $db->prepare("SELECT id_encadrant FROM stages WHERE id = ?");
                        $ss->execute([$row['id_stage']]);
                        $sr = $ss->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $sr['id_encadrant'] ?? null;
                    }
                    // Si un encadrant est trouvé, le notifier
                    if ($encadrantId) {
                        Notification::sendTo(
                            $encadrantId,
                            "L'administrateur a validé le rapport \"" . $row['titre'] . "\" de votre étudiant.",
                            'info'
                        );
                    }
                } catch (Exception $e) {}
            }
            // Renvoyer le message de succès
            Security::jsonResponse(['message' => 'Rapport validé avec succès']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors de la validation du rapport'], 500);
        }
    }

    /**
     * Rejeter un rapport (changer son statut à 'refuse')
     * Notifie l'étudiant et l'encadrant du refus
     */
    public function rejectReport($id) {
        // Vérifier les droits admin
        if (!$this->requireAdminAccess()) return;
        
        // Créer une instance du modèle Report
        $report = new Report();
        // Lire les détails du rapport avant le refus (pour les notifications)
        $row = $report->readOne($id);
        // Tenter de rejeter le rapport
        if ($report->rejectReport($id)) {
            // Notifier l'étudiant et le professeur du refus
            if ($row) {
                // Notifier l'étudiant que son rapport a été refusé
                Notification::sendTo(
                    $row['id_etudiant'],
                    "L'administrateur a refusé votre rapport \"" . $row['titre'] . "\".",
                    'error'
                );
                // Chercher l'encadrant pour le notifier également
                try {
                    $db = Database::getInstance()->getConnection();
                    $encadrantId = null;
                    // Chercher l'encadrant via le projet lié
                    if (!empty($row['id_projet'])) {
                        $ps = $db->prepare("SELECT id_encadrant FROM projets WHERE id = ?");
                        $ps->execute([$row['id_projet']]);
                        $pr = $ps->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $pr['id_encadrant'] ?? null;
                    // Ou via le stage lié
                    } elseif (!empty($row['id_stage'])) {
                        $ss = $db->prepare("SELECT id_encadrant FROM stages WHERE id = ?");
                        $ss->execute([$row['id_stage']]);
                        $sr = $ss->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $sr['id_encadrant'] ?? null;
                    }
                    // Notifier l'encadrant du refus
                    if ($encadrantId) {
                        Notification::sendTo(
                            $encadrantId,
                            "L'administrateur a refusé le rapport \"" . $row['titre'] . "\" de votre étudiant.",
                            'warning'
                        );
                    }
                } catch (Exception $e) {}
            }
            // Renvoyer le message de succès
            Security::jsonResponse(['message' => 'Rapport rejeté avec succès']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors du rejet du rapport'], 500);
        }
    }

    /**
     * Récupérer les activités récentes de la plateforme (tableau de bord admin)
     * Combine les derniers utilisateurs inscrits, projets soumis et rapports déposés
     */
    public function getRecentActivities() {
        // Récupérer et vérifier le token JWT
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        // Vérifier l'authentification
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        // Tableau pour stocker toutes les activités récentes
        $activities = [];
        
        // 1. Récupérer les 5 derniers utilisateurs inscrits
        try {
            $stmt = $db->query("
                SELECT nom, role, created_at 
                FROM utilisateurs 
                ORDER BY created_at DESC 
                LIMIT 5
            ");
            // Parcourir chaque utilisateur récent
            while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                // Ajouter l'activité au tableau avec les détails formatés
                $activities[] = [
                    'type' => 'user_registered',                    // Type d'activité
                    'title' => 'Nouvel utilisateur enregistré',     // Titre affiché
                    'description' => "L'utilisateur " . $row['nom'] . " (" . $row['role'] . ") a rejoint la plateforme.", // Description
                    'date' => $row['created_at'],                   // Date de l'activité
                    'color' => 'bg-blue-500'                        // Couleur CSS pour l'affichage
                ];
            }
        } catch (Exception $e) {}
        
        // 2. Récupérer les 5 derniers projets soumis
        try {
            $stmt = $db->query("
                SELECT p.titre, u.nom as etudiant_nom, p.created_at, p.etat
                FROM projets p
                JOIN utilisateurs u ON p.id_etudiant = u.id
                ORDER BY p.created_at DESC 
                LIMIT 5
            ");
            // Parcourir chaque projet récent
            while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $activities[] = [
                    'type' => 'project_created',
                    'title' => 'Nouveau projet soumis',
                    'description' => "L'étudiant " . $row['etudiant_nom'] . " a soumis le projet : " . $row['titre'] . " (Statut: " . $row['etat'] . ").",
                    'date' => $row['created_at'],
                    // Couleur selon l'état : vert si validé, rouge si refusé, orange si en attente
                    'color' => $row['etat'] === 'valide' ? 'bg-green-500' : ($row['etat'] === 'refuse' ? 'bg-red-500' : 'bg-amber-500')
                ];
            }
        } catch (Exception $e) {}
        
        // 3. Récupérer les 5 derniers rapports déposés
        try {
            $stmt = $db->query("
                SELECT r.titre, u.nom as etudiant_nom, r.created_at, r.statut
                FROM rapports r
                JOIN utilisateurs u ON r.id_etudiant = u.id
                ORDER BY r.created_at DESC 
                LIMIT 5
            ");
            // Parcourir chaque rapport récent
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

        // Trier toutes les activités par date décroissante (les plus récentes en premier)
        usort($activities, function($a, $b) {
            return strcmp($b['date'], $a['date']);
        });
        
        // Ne garder que les 10 activités les plus récentes
        $activities = array_slice($activities, 0, 10);
        
        // Renvoyer les activités récentes en JSON
        Security::jsonResponse($activities);
    }

    /**
     * Récupérer la liste de tous les projets (pour l'administration)
     * Inclut le nom de l'étudiant et de l'encadrant via des jointures SQL
     */
    public function getAllProjects() {
        // Vérifier les droits admin
        if (!$this->requireAdminAccess()) return;
        
        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        // Requête SQL avec jointures pour récupérer les noms de l'étudiant et de l'encadrant
        $stmt = $db->query("
            SELECT p.*, u.nom as etudiant_nom, enc.nom as encadrant_nom 
            FROM projets p 
            JOIN utilisateurs u ON p.id_etudiant = u.id 
            LEFT JOIN utilisateurs enc ON p.id_encadrant = enc.id 
            ORDER BY p.created_at DESC
        ");
        // Récupérer tous les projets
        $projects = $stmt->fetchAll(PDO::FETCH_ASSOC);
        // Renvoyer la liste en JSON
        Security::jsonResponse($projects);
    }

    /**
     * Supprimer un projet par son ID
     */
    public function deleteProject($id) {
        // Récupérer et vérifier le token JWT
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        // Vérifier l'authentification
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        // Obtenir la connexion et préparer la requête de suppression
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("DELETE FROM projets WHERE id = ?");
        // Exécuter la suppression
        if ($stmt->execute([$id])) {
            Security::jsonResponse(['message' => 'Projet supprimé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur suppression projet'], 500);
        }
    }

    /**
     * Récupérer la liste de tous les stages (pour l'administration)
     * Inclut les noms de l'étudiant et de l'encadrant
     */
    public function getAllStages() {
        // Vérifier les droits admin
        if (!$this->requireAdminAccess()) return;
        
        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        // Requête SQL avec jointures pour les noms
        $stmt = $db->query("
            SELECT s.*, u.nom as etudiant_nom, enc.nom as encadrant_nom 
            FROM stages s 
            JOIN utilisateurs u ON s.id_etudiant = u.id 
            LEFT JOIN utilisateurs enc ON s.id_encadrant = enc.id
            ORDER BY s.created_at DESC
        ");
        // Récupérer tous les stages
        $stages = $stmt->fetchAll(PDO::FETCH_ASSOC);
        // Renvoyer la liste en JSON
        Security::jsonResponse($stages);
    }

    /**
     * Valider un stage et le publier dans la bibliothèque
     * Met à jour l'état à 'valide' et la visibilité à 'public'
     */
    public function validateStage($id) {
        // Récupérer et vérifier le token JWT
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        // Vérifier l'authentification
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        // Récupérer les informations du stage avant la mise à jour (pour les notifications)
        $infoStmt = $db->prepare("SELECT id_etudiant, id_encadrant, entreprise FROM stages WHERE id = ?");
        $infoStmt->execute([$id]);
        $stageInfo = $infoStmt->fetch(PDO::FETCH_ASSOC);

        // Mettre à jour l'état du stage à 'valide' et la visibilité à 'public'
        $stmt = $db->prepare("UPDATE stages SET etat = 'valide', visibilite = 'public' WHERE id = ?");
        // Exécuter la mise à jour
        if ($stmt->execute([$id])) {
            // Si les infos du stage existent, envoyer les notifications
            if ($stageInfo) {
                // Notifier l'étudiant de la validation
                Notification::sendTo(
                    $stageInfo['id_etudiant'],
                    "L'administrateur a validé votre stage chez \"" . $stageInfo['entreprise'] . "\". Il est maintenant publié dans la bibliothèque.",
                    'success'
                );
                // Si un encadrant est assigné, le notifier aussi
                if (!empty($stageInfo['id_encadrant'])) {
                    Notification::sendTo(
                        $stageInfo['id_encadrant'],
                        "L'administrateur a validé le stage chez \"" . $stageInfo['entreprise'] . "\" de votre étudiant.",
                        'info'
                    );
                }
            }
            // Renvoyer le message de succès
            Security::jsonResponse(['message' => 'Stage validé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur validation stage'], 500);
        }
    }

    /**
     * Refuser un stage
     * Met à jour l'état à 'refuse' et la visibilité à 'prive'
     */
    public function rejectStage($id) {
        // Récupérer et vérifier le token JWT
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        // Vérifier l'authentification
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        // Récupérer les informations du stage avant le refus (pour les notifications)
        $infoStmt = $db->prepare("SELECT id_etudiant, id_encadrant, entreprise FROM stages WHERE id = ?");
        $infoStmt->execute([$id]);
        $stageInfo = $infoStmt->fetch(PDO::FETCH_ASSOC);

        // Mettre à jour l'état à 'refuse' et remettre la visibilité à 'prive'
        $stmt = $db->prepare("UPDATE stages SET etat = 'refuse', visibilite = 'prive' WHERE id = ?");
        // Exécuter la mise à jour
        if ($stmt->execute([$id])) {
            // Si les infos du stage existent, envoyer les notifications
            if ($stageInfo) {
                // Notifier l'étudiant du refus
                Notification::sendTo(
                    $stageInfo['id_etudiant'],
                    "L'administrateur a refusé votre stage chez \"" . $stageInfo['entreprise'] . "\".",
                    'error'
                );
                // Si un encadrant est assigné, le notifier du refus
                if (!empty($stageInfo['id_encadrant'])) {
                    Notification::sendTo(
                        $stageInfo['id_encadrant'],
                        "L'administrateur a refusé le stage chez \"" . $stageInfo['entreprise'] . "\" de votre étudiant.",
                        'warning'
                    );
                }
            }
            // Renvoyer le message de succès
            Security::jsonResponse(['message' => 'Stage refusé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur rejet stage'], 500);
        }
    }

    /**
     * Supprimer un stage par son ID
     */
    public function deleteStage($id) {
        // Récupérer et vérifier le token JWT
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        // Vérifier l'authentification
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        // Obtenir la connexion et exécuter la suppression du stage
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("DELETE FROM stages WHERE id = ?");
        // Exécuter la suppression
        if ($stmt->execute([$id])) {
            Security::jsonResponse(['message' => 'Stage supprimé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur suppression stage'], 500);
        }
    }

    /**
     * Méthode privée pour s'assurer que la table 'settings' existe en base de données
     * Crée la table et insère les valeurs par défaut si elle n'existe pas
     * Cela garantit que l'application fonctionne même sans configuration initiale
     */
    private function ensureSettingsTableExists($db) {
        // Créer la table 'settings' si elle n'existe pas encore
        $db->exec("
            CREATE TABLE IF NOT EXISTS settings (
                cle VARCHAR(100) PRIMARY KEY,
                valeur TEXT NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        ");
        
        // Définir les valeurs par défaut des paramètres de la plateforme
        $defaults = [
            'nom_plateforme' => 'PFE Hub - BTS Marrakech M6',     // Nom de la plateforme
            'annee_scolaire' => '2025-2026',                       // Année scolaire en cours
            'periode_soumission' => 'Ouverte',                     // Période de soumission ouverte/fermée
            'limite_rapports' => '3',                               // Nombre max de rapports par projet/stage
            'email_contact' => 'admin@pfehub.com',                 // Email de contact
            'autoriser_inscriptions' => 'Oui',                     // Autoriser les inscriptions publiques
            'mode_maintenance' => 'Non',                            // Mode maintenance activé/désactivé
            'taille_max_rapport' => '10'                            // Taille max des rapports en Mo
        ];

        // Pour chaque paramètre par défaut, vérifier s'il existe déjà en base
        foreach ($defaults as $key => $val) {
            // Compter les occurrences de cette clé
            $stmt = $db->prepare("SELECT COUNT(*) as count FROM settings WHERE cle = ?");
            $stmt->execute([$key]);
            // Si le paramètre n'existe pas, l'insérer avec sa valeur par défaut
            if ($stmt->fetch()['count'] == 0) {
                $db->prepare("INSERT INTO settings (cle, valeur) VALUES (?, ?)")->execute([$key, $val]);
            }
        }
    }

    /**
     * Récupérer tous les paramètres de la plateforme
     * Utilisé dans la page de configuration du panneau admin
     */
    public function getSettings() {
        // Vérifier les droits admin
        if (!$this->requireAdminAccess()) return;
        
        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        // S'assurer que la table settings existe avec les valeurs par défaut
        $this->ensureSettingsTableExists($db);
        
        // Lire tous les paramètres depuis la table 'settings'
        $stmt = $db->query("SELECT cle, valeur FROM settings");
        // Construire un tableau associatif clé => valeur
        $settings = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $settings[$row['cle']] = $row['valeur'];
        }
        
        // Renvoyer les paramètres en JSON
        Security::jsonResponse($settings);
    }

    /**
     * Mettre à jour les paramètres de la plateforme
     * Reçoit un objet JSON avec les clés et valeurs à modifier
     */
    public function updateSettings() {
        // Récupérer et vérifier le token JWT
        $headers = getallheaders();
        $token = $headers['Authorization'] ?? '';
        $token = str_replace('Bearer ', '', $token);
        
        // Vérifier l'authentification
        if (!JwtUtils::verify($token)) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return;
        }
        
        // Lire les données JSON des nouveaux paramètres
        $data = json_decode(file_get_contents("php://input"));
        // Vérifier que des données ont été envoyées
        if (!$data) {
            Security::jsonResponse(['message' => 'Données invalides'], 400);
            return;
        }
        
        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        // S'assurer que la table settings existe
        $this->ensureSettingsTableExists($db);
        
        // Préparer la requête UPSERT : insérer ou mettre à jour si la clé existe déjà
        $stmt = $db->prepare("INSERT INTO settings (cle, valeur) VALUES (?, ?) ON DUPLICATE KEY UPDATE valeur = ?");
        // Parcourir chaque paramètre reçu et le sauvegarder
        foreach ($data as $key => $val) {
            $stmt->execute([$key, $val, $val]);
        }
        
        // Renvoyer le message de succès
        Security::jsonResponse(['message' => 'Paramètres mis à jour avec succès']);
    }
}
