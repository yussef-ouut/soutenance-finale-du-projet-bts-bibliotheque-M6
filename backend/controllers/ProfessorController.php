<?php
/**
 * FICHIER : ProfessorController.php
 * RÔLE : Contrôleur du Panneau Professeur/Encadrant
 * BUT : Regroupe toutes les fonctionnalités réservées aux professeurs encadrants :
 *       - Voir la liste de ses étudiants encadrés (getMyStudents)
 *       - Voir les projets à valider (getAllProjectsForValidation)
 *       - Assigner un professeur à un projet (assignToProject)
 *       - Voir les suivis à valider (getMySuivisToValidate)
 *       - Ajouter un commentaire sur un suivi (addProfessorComment)
 *       - Valider/refuser un projet (validateProject, rejectProject)
 *       - Gérer les rapports (getAllReports, validateReport, rejectReport, deleteReport)
 *       - Gérer les stages (getAllStagesForValidation, validateStage, rejectStage)
 *       Toutes les méthodes nécessitent le rôle 'encadrant' ou 'professeur'.
 */

// Inclusion du modèle User pour les opérations sur les utilisateurs
require_once __DIR__ . '/../models/User.php';
// Inclusion du modèle Project pour les opérations sur les projets
require_once __DIR__ . '/../models/Project.php';
// Inclusion du modèle Stage pour les opérations sur les stages
require_once __DIR__ . '/../models/Stage.php';
// Inclusion du modèle Suivi pour les opérations sur les suivis d'avancement
require_once __DIR__ . '/../models/Suivi.php';
// Inclusion du modèle Report pour les opérations sur les rapports
require_once __DIR__ . '/../models/Report.php';
// Inclusion du modèle Notification pour envoyer des alertes
require_once __DIR__ . '/../models/Notification.php';
// Inclusion de l'utilitaire de sécurité pour les réponses JSON
require_once __DIR__ . '/../utils/Security.php';
// Inclusion de l'utilitaire JWT pour l'authentification
require_once __DIR__ . '/../utils/JwtUtils.php';

// Classe contrôleur pour le panneau professeur/encadrant
class ProfessorController {

    /**
     * Méthode privée de vérification des droits encadrant
     * Vérifie que l'utilisateur est authentifié et a le rôle 'encadrant' ou 'professeur'
     * Retourne les données utilisateur si autorisé, false sinon
     */
    private function requireEncadrantAccess() {
        // Récupérer le token JWT depuis l'en-tête de la requête
        $token = JwtUtils::getAuthToken();
        // Valider le token et extraire les données utilisateur
        $userData = JwtUtils::validate($token);

        // Si le token est invalide ou absent
        if (!$userData) {
            Security::jsonResponse(['message' => 'Non autorisé'], 401);
            return false;
        }

        // Récupérer le rôle de l'utilisateur
        $role = $userData->data->role ?? '';
        // Vérifier que le rôle est 'encadrant' ou 'professeur'
        if ($role !== 'encadrant' && $role !== 'professeur') {
            // Si le rôle ne correspond pas, renvoyer erreur 403
            Security::jsonResponse(['message' => 'Accès refusé. Réservé aux encadrants.'], 403);
            return false;
        }

        // Retourner les données de l'utilisateur authentifié
        return $userData;
    }
    
    /**
     * Récupérer la liste des étudiants encadrés par le professeur connecté
     * Retourne les étudiants ayant un projet assigné à ce professeur
     */
    public function getMyStudents() {
        // Vérifier les droits encadrant et récupérer les données utilisateur
        $userData = $this->requireEncadrantAccess();
        // Si non autorisé, arrêter
        if (!$userData) {
            return;
        }
        
        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        // Requête SQL pour récupérer les étudiants avec leurs projets encadrés par ce professeur
        // DISTINCT évite les doublons si un étudiant a plusieurs projets avec le même encadrant
        $stmt = $db->prepare("
            SELECT DISTINCT u.id, u.nom, u.email, u.role, p.titre as projet_titre, p.filiere, p.etat as projet_etat
            FROM utilisateurs u
            INNER JOIN projets p ON p.id_etudiant = u.id
            WHERE p.id_encadrant = :prof_id
            ORDER BY u.nom
        ");
        // Lier l'ID du professeur connecté au paramètre de la requête
        $stmt->bindValue(':prof_id', $userData->data->id);
        // Exécuter la requête
        $stmt->execute();
        // Récupérer tous les étudiants trouvés
        $students = $stmt->fetchAll();
        
        // Renvoyer la liste des étudiants en JSON
        Security::jsonResponse($students);
    }
    
    /**
     * Récupérer tous les projets assignés au professeur connecté (pour validation)
     * Le professeur ne voit que les projets dont il est l'encadrant
     */
    public function getAllProjectsForValidation() {
        // Vérifier les droits encadrant
        $userData = $this->requireEncadrantAccess();
        if (!$userData) {
            return;
        }
        
        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        // Requête SQL pour récupérer les projets du professeur avec le nom de l'étudiant
        $stmt = $db->prepare("
            SELECT p.*, u.nom as etudiant_nom 
            FROM projets p 
            JOIN utilisateurs u ON p.id_etudiant = u.id 
            WHERE p.id_encadrant = :prof_id
            ORDER BY p.created_at DESC
        ");
        // Lier l'ID du professeur
        $stmt->bindValue(':prof_id', $userData->data->id);
        // Exécuter la requête
        $stmt->execute();
        // Récupérer tous les projets
        $projects = $stmt->fetchAll();
        
        // Renvoyer la liste des projets en JSON
        Security::jsonResponse($projects);
    }
    
    /**
     * Assigner un professeur à un projet
     * Met à jour le champ id_encadrant du projet
     */
    public function assignToProject() {
        // Vérifier les droits encadrant
        if (!$this->requireEncadrantAccess()) {
            return;
        }
        
        // Lire les données JSON (projectId et professorId)
        $data = json_decode(file_get_contents("php://input"));
        
        // Vérifier que les deux IDs sont fournis
        if (!empty($data->projectId) && !empty($data->professorId)) {
            // Obtenir la connexion à la base de données
            $db = Database::getInstance()->getConnection();
            // Préparer la requête de mise à jour de l'encadrant
            $stmt = $db->prepare("
                UPDATE projets SET id_encadrant = ? WHERE id = ?
            ");
            
            // Exécuter la mise à jour
            if ($stmt->execute([$data->professorId, $data->projectId])) {
                // Notifier l'étudiant de l'assignation d'un encadrant
                try {
                    // Récupérer les infos du projet (étudiant et titre)
                    $pStmt = $db->prepare("SELECT id_etudiant, titre FROM projets WHERE id = ?");
                    $pStmt->execute([$data->projectId]);
                    $pRow = $pStmt->fetch(PDO::FETCH_ASSOC);
                    if ($pRow) {
                        // Récupérer le nom du professeur assigné
                        $profStmt = $db->prepare("SELECT nom FROM utilisateurs WHERE id = ?");
                        $profStmt->execute([$data->professorId]);
                        $profRow = $profStmt->fetch(PDO::FETCH_ASSOC);
                        $profName = $profRow['nom'] ?? 'Un professeur';
                        // Envoyer la notification à l'étudiant
                        Notification::sendTo(
                            $pRow['id_etudiant'],
                            $profName . " a été désigné comme encadrant de votre projet \"" . $pRow['titre'] . "\".",
                            'info'
                        );
                    }
                } catch (Exception $e) {}
                // Renvoyer le message de succès
                Security::jsonResponse(['message' => 'Professeur assigné au projet']);
            } else {
                Security::jsonResponse(['message' => 'Erreur assignation'], 500);
            }
        } else {
            // Si des données obligatoires manquent
            Security::jsonResponse(['message' => 'Données incomplètes'], 400);
        }
    }
    
    /**
     * Récupérer les suivis d'avancement en attente de validation
     * Retourne tous les suivis avec le statut 'en_attente'
     */
    public function getMySuivisToValidate() {
        // Vérifier les droits encadrant
        if (!$this->requireEncadrantAccess()) {
            return;
        }
        
        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        // Requête SQL pour récupérer les suivis en attente avec le nom de l'étudiant et le titre du projet
        $stmt = $db->prepare("
            SELECT s.*, u.nom as etudiant_nom, p.titre as projet_titre
            FROM suivis s
            JOIN utilisateurs u ON s.id_etudiant = u.id
            LEFT JOIN projets p ON s.id_projet = p.id
            WHERE s.statut_validation = 'en_attente'
            ORDER BY s.date_suivi DESC
        ");
        // Exécuter la requête
        $stmt->execute();
        // Récupérer tous les suivis en attente
        $suivis = $stmt->fetchAll();
        
        // Renvoyer les suivis en JSON
        Security::jsonResponse($suivis);
    }
    
    /**
     * Ajouter un commentaire du professeur sur un suivi et le valider
     * Le professeur peut commenter et valider le suivi d'avancement d'un étudiant
     */
    public function addProfessorComment() {
        // Vérifier les droits encadrant
        if (!$this->requireEncadrantAccess()) {
            return;
        }
        
        // Lire les données JSON (suiviId et commentaire)
        $data = json_decode(file_get_contents("php://input"));
        
        // Vérifier que l'ID du suivi et le commentaire sont fournis
        if (!empty($data->suiviId) && !empty($data->commentaire)) {
            // Obtenir la connexion à la base de données
            $db = Database::getInstance()->getConnection();
            
            // Récupérer les détails du suivi avant la mise à jour (pour la notification)
            $suivStmt = $db->prepare("SELECT id_etudiant, pourcentage_avancement FROM suivis WHERE id = ?");
            $suivStmt->execute([$data->suiviId]);
            $suiviInfo = $suivStmt->fetch(PDO::FETCH_ASSOC);

            // Mettre à jour le suivi : ajouter le commentaire et changer le statut à 'valide'
            $stmt = $db->prepare("
                UPDATE suivis 
                SET commentaire_encadrant = ?, statut_validation = 'valide'
                WHERE id = ?
            ");
            
            // Exécuter la mise à jour
            if ($stmt->execute([$data->commentaire, $data->suiviId])) {
                // Notifier l'étudiant de la validation et du commentaire
                if ($suiviInfo) {
                    try {
                        // Créer et envoyer la notification à l'étudiant
                        $notif = new Notification();
                        $notif->id_user = $suiviInfo['id_etudiant'];
                        $notif->message = "Votre encadrant a validé votre suivi d'avancement (" . $suiviInfo['pourcentage_avancement'] . "%) et a ajouté un commentaire.";
                        $notif->type = 'info';
                        $notif->create();
                    } catch (Exception $e) {}
                }
                // Renvoyer le message de succès
                Security::jsonResponse(['message' => 'Commentaire ajouté et suivi validé']);
            } else {
                Security::jsonResponse(['message' => 'Erreur ajout commentaire'], 500);
            }
        } else {
            // Si des données obligatoires manquent
            Security::jsonResponse(['message' => 'Données incomplètes'], 400);
        }
    }

    /**
     * Valider un projet et le publier dans la bibliothèque
     * Le projet doit avoir un avancement de 100% pour être validé
     * Notifie l'étudiant et tous les administrateurs
     */
    public function validateProject($id) {
        // Vérifier les droits encadrant
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        // Charger le projet depuis la base de données
        $project = new Project();
        $project->id = $id;

        // Vérifier que le projet existe
        if (!$project->readOne()) {
            Security::jsonResponse(['message' => 'Projet introuvable'], 404);
            return;
        }

        // Vérifier que l'avancement est à 100% (condition obligatoire pour la validation)
        if ((int)$project->avancement < 100) {
            Security::jsonResponse(['message' => 'Le projet ne peut pas être validé. Il doit obligatoirement être mis à 100% d\'avancement par son professeur encadrant.'], 400);
            return;
        }

        // Vérifier que le projet n'est pas déjà validé
        if (in_array($project->etat, ['valide', 'termine'], true)) {
            Security::jsonResponse(['message' => 'Projet déjà validé'], 400);
            return;
        }

        // Valider le projet et le publier dans la bibliothèque
        if ($project->validateForLibrary($id)) {
            // Notifier l'étudiant de la validation
            Notification::sendTo(
                $project->id_etudiant,
                "Félicitations ! Votre projet \"" . $project->titre . "\" a été validé par votre encadrant et est maintenant publié dans la bibliothèque.",
                'success'
            );
            // Notifier tous les administrateurs de la validation
            Notification::notifyAllAdmins(
                "Le professeur a validé le projet \"" . $project->titre . "\" de l'étudiant (ID " . $project->id_etudiant . "). Il est maintenant publié dans la bibliothèque.",
                'info'
            );

            // Renvoyer le message de succès
            Security::jsonResponse(['message' => 'Projet validé et publié dans la bibliothèque']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors de la validation'], 500);
        }
    }

    /**
     * Refuser un projet
     * Notifie l'étudiant et tous les administrateurs du refus
     */
    public function rejectProject($id) {
        // Vérifier les droits encadrant
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        // Charger le projet depuis la base de données
        $project = new Project();
        $project->id = $id;

        // Vérifier que le projet existe
        if (!$project->readOne()) {
            Security::jsonResponse(['message' => 'Projet introuvable'], 404);
            return;
        }

        // Refuser le projet (changer l'état à 'refuse')
        if ($project->reject($id)) {
            // Notifier l'étudiant du refus
            Notification::sendTo(
                $project->id_etudiant,
                "Votre projet \"" . $project->titre . "\" a été refusé par votre encadrant.",
                'error'
            );
            // Notifier tous les administrateurs du refus
            Notification::notifyAllAdmins(
                "Le professeur a refusé le projet \"" . $project->titre . "\" de l'étudiant (ID " . $project->id_etudiant . ").",
                'warning'
            );

            // Renvoyer le message de succès
            Security::jsonResponse(['message' => 'Projet refusé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors du refus'], 500);
        }
    }

    /**
     * Récupérer tous les rapports pour le panneau professeur
     * Inclut aussi les fichiers orphelins (fichiers PDF présents sur le serveur mais non indexés en BDD)
     */
    public function getAllReports() {
        // Vérifier les droits encadrant
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        try {
            // Créer une instance du modèle Report
            $report = new Report();
            // Lire tous les rapports depuis la base de données
            $stmt = $report->readAllForAdmin();
            // Récupérer les rapports sous forme de tableau (ou tableau vide)
            $reports = $stmt->fetchAll(PDO::FETCH_ASSOC) ?: [];

            // Scanner le dossier d'uploads pour détecter les fichiers orphelins
            $uploadDir = __DIR__ . '/../uploads/reports/';
            // Vérifier que le dossier existe
            if (is_dir($uploadDir)) {
                // Parcourir tous les fichiers du dossier (sauf . et ..)
                foreach (array_diff(scandir($uploadDir), ['.', '..']) as $file) {
                    // Construire le chemin relatif du fichier
                    $path = '/uploads/reports/' . $file;
                    $found = false;
                    // Vérifier si ce fichier est déjà référencé dans un rapport en BDD
                    foreach ($reports as $r) {
                        $chemin = $r['chemin_fichier'] ?? '';
                        // Comparer le chemin du fichier avec ceux de la BDD
                        if ($chemin === $path || str_contains($chemin, $file)) {
                            $found = true;
                            break;
                        }
                    }
                    // Si le fichier n'est pas référencé en BDD, c'est un fichier orphelin
                    if (!$found) {
                        // Ajouter le fichier orphelin à la liste avec un ID spécial
                        $reports[] = [
                            'id' => 'orphan_' . $file,                                         // ID spécial préfixé 'orphan_'
                            'titre' => preg_replace('/\.pdf$/i', '', $file),                    // Nom sans extension PDF
                            'type' => 'projet',                                                 // Type par défaut
                            'date_depot' => date('Y-m-d', filemtime($uploadDir . $file)),       // Date de modification du fichier
                            'statut' => 'en_attente',                                           // Statut par défaut
                            'chemin_fichier' => $path,                                          // Chemin du fichier
                            'etudiant_nom' => 'Fichier non indexé',                             // Indicateur de fichier orphelin
                            'projet_titre' => null,                                             // Pas de projet associé
                            'is_orphan_file' => true,                                           // Marqueur pour le frontend
                        ];
                    }
                }
            }

            // Renvoyer tous les rapports (y compris les orphelins) en JSON
            Security::jsonResponse($reports);
        } catch (Exception $e) {
            // Journaliser l'erreur et renvoyer un message d'erreur
            error_log('Professor getAllReports: ' . $e->getMessage());
            Security::jsonResponse(['message' => 'Erreur lors du chargement des rapports'], 500);
        }
    }

    /**
     * Supprimer un rapport par son ID
     * Gère aussi la suppression des fichiers orphelins (ID préfixé 'orphan_')
     */
    public function deleteReport($id) {
        // Vérifier les droits encadrant
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        // Vérifier si c'est un fichier orphelin (ID commence par 'orphan_')
        if (is_string($id) && str_starts_with($id, 'orphan_')) {
            // Extraire le nom du fichier de l'ID (supprimer le préfixe 'orphan_')
            $fileName = substr($id, 7);
            // Construire le chemin complet du fichier à supprimer (basename pour la sécurité)
            $filePath = __DIR__ . '/../uploads/reports/' . basename($fileName);
            // Vérifier que le fichier existe et le supprimer
            if (file_exists($filePath) && unlink($filePath)) {
                Security::jsonResponse(['message' => 'Fichier supprimé']);
            } else {
                Security::jsonResponse(['message' => 'Fichier introuvable'], 404);
            }
            return;
        }

        // Pour les rapports normaux (non orphelins), lire les détails du rapport
        $reportModel = new Report();
        $row = $reportModel->readOne($id);

        // Vérifier que le rapport existe
        if (!$row) {
            Security::jsonResponse(['message' => 'Rapport introuvable'], 404);
            return;
        }

        // Supprimer le fichier physique du rapport s'il existe
        if (!empty($row['chemin_fichier'])) {
            $filePath = __DIR__ . '/..' . $row['chemin_fichier'];
            if (file_exists($filePath)) {
                // Supprimer le fichier (@ supprime les avertissements)
                @unlink($filePath);
            }
        }

        // Assigner l'ID au modèle pour la suppression en BDD
        $reportModel->id = $id;

        // Supprimer l'enregistrement du rapport en base de données
        if ($reportModel->delete()) {
            Security::jsonResponse(['message' => 'Rapport supprimé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur suppression'], 500);
        }
    }

    /**
     * Valider un rapport (changer son statut à 'valide')
     * Notifie l'étudiant et tous les administrateurs
     */
    public function validateReport($id) {
        // Vérifier les droits encadrant
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        // Créer une instance du modèle Report et lire les détails
        $reportModel = new Report();
        $row = $reportModel->readOne($id);

        // Vérifier que le rapport existe
        if (!$row) {
            Security::jsonResponse(['message' => 'Rapport introuvable'], 404);
            return;
        }

        // Vérifier que le rapport n'est pas déjà validé
        if ($row['statut'] === 'valide') {
            Security::jsonResponse(['message' => 'Rapport déjà validé'], 400);
            return;
        }

        // Valider le rapport (mettre à jour le statut en BDD)
        if ($reportModel->validateReport($id)) {
            // Notifier l'étudiant de la validation
            Notification::sendTo(
                $row['id_etudiant'],
                "Votre rapport \"" . $row['titre'] . "\" a été validé par votre encadrant.",
                'success'
            );
            // Notifier tous les administrateurs de la validation
            Notification::notifyAllAdmins(
                "Le professeur a validé le rapport \"" . $row['titre'] . "\" de l'étudiant " . ($row['etudiant_nom'] ?? '') . ".",
                'info'
            );

            // Renvoyer le message de succès
            Security::jsonResponse(['message' => 'Rapport validé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors de la validation'], 500);
        }
    }

    /**
     * Refuser un rapport (changer son statut à 'refuse')
     * Notifie l'étudiant et tous les administrateurs
     */
    public function rejectReport($id) {
        // Vérifier les droits encadrant
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        // Créer une instance du modèle Report et lire les détails
        $reportModel = new Report();
        $row = $reportModel->readOne($id);

        // Vérifier que le rapport existe
        if (!$row) {
            Security::jsonResponse(['message' => 'Rapport introuvable'], 404);
            return;
        }

        // Refuser le rapport (mettre à jour le statut en BDD)
        if ($reportModel->rejectReport($id)) {
            // Notifier l'étudiant du refus
            Notification::sendTo(
                $row['id_etudiant'],
                "Votre rapport \"" . $row['titre'] . "\" a été refusé par votre encadrant.",
                'error'
            );
            // Notifier tous les administrateurs du refus
            Notification::notifyAllAdmins(
                "Le professeur a refusé le rapport \"" . $row['titre'] . "\" de l'étudiant " . ($row['etudiant_nom'] ?? '') . ".",
                'warning'
            );

            // Renvoyer le message de succès
            Security::jsonResponse(['message' => 'Rapport refusé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors du refus'], 500);
        }
    }

    /**
     * Récupérer tous les stages assignés au professeur connecté (pour validation)
     * Le professeur ne voit que les stages dont il est l'encadrant
     */
    public function getAllStagesForValidation() {
        // Vérifier les droits encadrant et récupérer les données utilisateur
        $userData = $this->requireEncadrantAccess();
        if (!$userData) {
            return;
        }
        
        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        // Requête SQL pour récupérer les stages du professeur avec le nom de l'étudiant
        $stmt = $db->prepare("
            SELECT s.*, u.nom as etudiant_nom 
            FROM stages s 
            JOIN utilisateurs u ON s.id_etudiant = u.id 
            WHERE s.id_encadrant = :prof_id
            ORDER BY s.created_at DESC
        ");
        // Lier l'ID du professeur connecté
        $stmt->bindValue(':prof_id', $userData->data->id);
        // Exécuter la requête
        $stmt->execute();
        // Récupérer tous les stages
        $stages = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Renvoyer les stages en JSON (ou tableau vide si aucun)
        Security::jsonResponse($stages ?: []);
    }

    /**
     * Valider un stage et le publier dans la bibliothèque
     * Met à jour l'état à 'valide' et la visibilité à 'public'
     * Notifie l'étudiant et tous les administrateurs
     */
    public function validateStage($id) {
        // Vérifier les droits encadrant
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        // Récupérer les informations du stage avant la validation (pour les notifications)
        $stgStmt = $db->prepare("SELECT id_etudiant, entreprise FROM stages WHERE id = ?");
        $stgStmt->execute([$id]);
        $stageInfo = $stgStmt->fetch(PDO::FETCH_ASSOC);

        // Mettre à jour l'état du stage à 'valide' et la visibilité à 'public'
        $stmt = $db->prepare("UPDATE stages SET etat = 'valide', visibilite = 'public' WHERE id = ?");
        // Exécuter la mise à jour
        if ($stmt->execute([$id])) {
            // Si les infos du stage existent, envoyer les notifications
            if ($stageInfo) {
                // Notifier l'étudiant de la validation
                Notification::sendTo(
                    $stageInfo['id_etudiant'],
                    "Votre stage chez \"" . $stageInfo['entreprise'] . "\" a été validé par votre encadrant.",
                    'success'
                );
                // Notifier tous les administrateurs
                Notification::notifyAllAdmins(
                    "Le professeur a validé le stage chez \"" . $stageInfo['entreprise'] . "\" de l'étudiant (ID " . $stageInfo['id_etudiant'] . ").",
                    'info'
                );
            }
            // Renvoyer le message de succès
            Security::jsonResponse(['message' => 'Stage validé et publié dans la bibliothèque']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors de la validation du stage'], 500);
        }
    }

    /**
     * Refuser un stage
     * Met à jour l'état à 'refuse' et la visibilité à 'prive'
     * Notifie l'étudiant et tous les administrateurs
     */
    public function rejectStage($id) {
        // Vérifier les droits encadrant
        if (!$this->requireEncadrantAccess()) {
            return;
        }

        // Obtenir la connexion à la base de données
        $db = Database::getInstance()->getConnection();
        // Récupérer les informations du stage avant le refus (pour les notifications)
        $stgStmt = $db->prepare("SELECT id_etudiant, entreprise FROM stages WHERE id = ?");
        $stgStmt->execute([$id]);
        $stageInfo = $stgStmt->fetch(PDO::FETCH_ASSOC);

        // Mettre à jour l'état à 'refuse' et remettre la visibilité à 'prive'
        $stmt = $db->prepare("UPDATE stages SET etat = 'refuse', visibilite = 'prive' WHERE id = ?");
        // Exécuter la mise à jour
        if ($stmt->execute([$id])) {
            // Si les infos du stage existent, envoyer les notifications
            if ($stageInfo) {
                // Notifier l'étudiant du refus
                Notification::sendTo(
                    $stageInfo['id_etudiant'],
                    "Votre stage chez \"" . $stageInfo['entreprise'] . "\" a été refusé par votre encadrant.",
                    'error'
                );
                // Notifier tous les administrateurs du refus
                Notification::notifyAllAdmins(
                    "Le professeur a refusé le stage chez \"" . $stageInfo['entreprise'] . "\" de l'étudiant (ID " . $stageInfo['id_etudiant'] . ").",
                    'warning'
                );
            }
            // Renvoyer le message de succès
            Security::jsonResponse(['message' => 'Stage refusé']);
        } else {
            Security::jsonResponse(['message' => 'Erreur lors du refus du stage'], 500);
        }
    }
}
