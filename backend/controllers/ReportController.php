<?php
/**
 * FICHIER : ReportController.php
 * RÔLE : Contrôleur des Rapports (de stage et de projet)
 * BUT : Gère toutes les opérations liées aux rapports des étudiants :
 *       - Lister tous les rapports validés (getAll)
 *       - Lister les rapports liés à un projet (getByProject)
 *       - Lister les rapports liés à un stage (getByStage)
 *       - Lister les rapports de l'étudiant connecté (getMine)
 *       - Soumettre un nouveau rapport (create)
 *       Chaque rapport est lié soit à un projet, soit à un stage, avec un statut de validation.
 */

// Inclusion du modèle Report pour les opérations sur la table 'rapports'
require_once __DIR__ . '/../models/Report.php';
// Inclusion du modèle Notification pour envoyer des alertes
require_once __DIR__ . '/../models/Notification.php';
// Inclusion de l'utilitaire JWT pour l'authentification
require_once __DIR__ . '/../utils/JwtUtils.php';
// Inclusion de l'utilitaire de sécurité pour les réponses JSON
require_once __DIR__ . '/../utils/Security.php';

// Classe contrôleur pour la gestion des rapports
class ReportController {

    /**
     * Récupérer tous les rapports validés (pour la bibliothèque publique)
     */
    public function getAll() {
        // Créer une instance du modèle Report
        $report = new Report();
        // Lire uniquement les rapports validés (true = uniquement les validés)
        $stmt = $report->read(true); // Validated only for public
        // Compter le nombre de résultats
        $num = $stmt->rowCount();

        // Si des rapports existent
        if($num > 0) {
            // Tableau pour stocker les rapports
            $arr = [];
            // Parcourir chaque rapport et l'ajouter au tableau
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                array_push($arr, $row);
            }
            // Renvoyer la liste des rapports en JSON
            Security::jsonResponse($arr);
        } else {
            // Si aucun rapport, renvoyer un tableau vide
            Security::jsonResponse([]);
        }
    }

    /**
     * Récupérer les rapports liés à un projet spécifique
     * Les encadrants/admins voient aussi les rapports en attente
     */
    public function getByProject($id) {
        // Par défaut, ne pas inclure les rapports en attente
        $includePending = false;
        // Récupérer le token JWT
        $jwt = JwtUtils::getAuthToken();
        // Valider le token
        $userData = JwtUtils::validate($jwt);

        // Si l'utilisateur est authentifié
        if ($userData) {
            // Récupérer le rôle de l'utilisateur
            $role = $userData->data->role ?? '';
            // Récupérer l'ID de l'utilisateur
            $userId = (int) $userData->data->id;
            // Si l'utilisateur est admin, encadrant ou professeur, il voit les rapports en attente
            if (in_array($role, ['administrateur', 'encadrant', 'professeur'], true)) {
                $includePending = true;
            } else {
                // Si c'est un étudiant, vérifier s'il est le propriétaire du projet
                require_once __DIR__ . '/../models/Project.php';
                $project = new Project();
                $project->id = $id;
                // Si le projet existe et appartient à l'étudiant, inclure les rapports en attente
                if ($project->readOne() && (int) $project->id_etudiant === $userId) {
                    $includePending = true;
                }
            }
        }

        // Créer une instance du modèle Report
        $report = new Report();
        // Lire les rapports liés à ce projet (avec ou sans les rapports en attente)
        $stmt = $report->readByProjet($id, $includePending);
        // Compter le nombre de rapports trouvés
        $num = $stmt->rowCount();

        // Si des rapports existent pour ce projet
        if($num > 0) {
            // Tableau pour stocker les rapports
            $arr = [];
            // Parcourir chaque rapport
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                array_push($arr, $row);
            }
            // Renvoyer les rapports en JSON
            Security::jsonResponse($arr);
        } else {
            // Si aucun rapport, renvoyer un tableau vide
            Security::jsonResponse([]);
        }
    }

    /**
     * Récupérer les rapports de l'étudiant connecté
     * L'étudiant ne voit que ses propres rapports
     */
    public function getMine() {
        // Récupérer et valider le token JWT
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        // Vérifier l'authentification
        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        // Créer une instance du modèle Report
        $report = new Report();
        // Lire tous les rapports de l'étudiant connecté
        $stmt = $report->readByStudent($userData->data->id);
        // Récupérer toutes les lignes en un seul tableau
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        // Renvoyer les rapports (ou un tableau vide si aucun)
        Security::jsonResponse($rows ?: []);
    }

    /**
     * Récupérer les rapports liés à un stage spécifique
     * Les encadrants/admins voient aussi les rapports en attente
     */
    public function getByStage($id) {
        // Par défaut, ne pas inclure les rapports en attente
        $includePending = false;
        // Récupérer le token JWT
        $jwt = JwtUtils::getAuthToken();
        // Valider le token
        $userData = JwtUtils::validate($jwt);

        // Si l'utilisateur est authentifié
        if ($userData) {
            // Récupérer le rôle et l'ID
            $role = $userData->data->role ?? '';
            $userId = (int) $userData->data->id;
            // Les admins, encadrants et professeurs voient les rapports en attente
            if (in_array($role, ['administrateur', 'encadrant', 'professeur'], true)) {
                $includePending = true;
            } else {
                // Si c'est un étudiant, vérifier s'il est lié au stage
                require_once __DIR__ . '/../models/Stage.php';
                $stage = new Stage();
                $stage->id = $id;
                // Si le stage existe et appartient à l'étudiant ou à l'encadrant
                if ($stage->readOne() && ((int) $stage->id_etudiant === $userId || (int) $stage->id_encadrant === $userId)) {
                    $includePending = true;
                }
            }
        }

        // Créer une instance du modèle Report
        $report = new Report();
        // Lire les rapports liés à ce stage
        $stmt = $report->readByStage($id, $includePending);
        // Compter les résultats
        $num = $stmt->rowCount();

        // Si des rapports existent pour ce stage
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

    /**
     * Soumettre un nouveau rapport (de projet ou de stage)
     * L'étudiant connecté peut déposer un rapport lié à son projet ou stage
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

        // Vérifier que le titre et le type de rapport sont fournis
        if(!empty($data->titre) && !empty($data->type)) {
            // Créer une instance du modèle Report
            $report = new Report();
            // Assigner le titre du rapport
            $report->titre = $data->titre;
            // Normaliser le type en minuscules
            $reportType = strtolower($data->type);
            // Valider le type : soit 'projet' soit 'stage' (par défaut 'projet')
            $report->type = in_array($reportType, ['projet', 'stage'], true) ? $reportType : 'projet';
            // Lier le rapport à l'étudiant connecté
            $report->id_etudiant = $userData->data->id;
            // Chemin du fichier PDF uploadé (optionnel)
            $report->chemin_fichier = !empty($data->chemin_fichier) ? $data->chemin_fichier : null;
            // Statut initial : en attente de validation
            $report->statut = 'en_attente';
            
            // Lier le rapport à un projet spécifique (si fourni)
            $report->id_projet = (!empty($data->id_projet)) ? (int) $data->id_projet : null;
            // Lier le rapport à un stage spécifique (si fourni)
            $report->id_stage = (!empty($data->id_stage)) ? (int) $data->id_stage : null;

            // Vérifier qu'au moins un projet OU un stage est spécifié
            if (empty($report->id_projet) && empty($report->id_stage)) {
                Security::jsonResponse(['message' => 'Projet ou stage requis.'], 400);
                return;
            }

            // Vérifier la limite du nombre de rapports par projet/stage (paramètre configurable)
            require_once __DIR__ . '/../utils/SettingsUtils.php';
            // Récupérer la limite depuis les paramètres (par défaut 3 rapports)
            $limit = (int) SettingsUtils::getVal('limite_rapports', 3);
            
            // Obtenir la connexion à la base de données
            $db = Database::getInstance()->getConnection();
            // Compter les rapports existants pour ce projet ou ce stage
            if ($report->type === 'projet') {
                // Compter les rapports du projet
                $stmt = $db->prepare("SELECT COUNT(*) as count FROM rapports WHERE id_projet = ?");
                $stmt->execute([$report->id_projet]);
            } else {
                // Compter les rapports du stage
                $stmt = $db->prepare("SELECT COUNT(*) as count FROM rapports WHERE id_stage = ?");
                $stmt->execute([$report->id_stage]);
            }
            // Récupérer le nombre actuel de rapports
            $currentCount = (int) $stmt->fetch(PDO::FETCH_ASSOC)['count'];
            // Si la limite est atteinte, refuser le dépôt
            if ($currentCount >= $limit) {
                Security::jsonResponse(['message' => 'Limite de rapports atteinte pour ce sujet (maximum ' . $limit . ' rapports).'], 400);
                return;
            }

            // Tenter de créer le rapport en base de données
            if($report->create()) {
                // Envoyer une notification au professeur encadrant du projet/stage
                try {
                    $encadrantId = null;
                    // Si le rapport est lié à un projet, chercher l'encadrant du projet
                    if ($report->id_projet) {
                        $pStmt = $db->prepare("SELECT id_encadrant FROM projets WHERE id = ?");
                        $pStmt->execute([$report->id_projet]);
                        $pRow = $pStmt->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $pRow['id_encadrant'] ?? null;
                    // Si le rapport est lié à un stage, chercher l'encadrant du stage
                    } elseif ($report->id_stage) {
                        $sStmt = $db->prepare("SELECT id_encadrant FROM stages WHERE id = ?");
                        $sStmt->execute([$report->id_stage]);
                        $sRow = $sStmt->fetch(PDO::FETCH_ASSOC);
                        $encadrantId = $sRow['id_encadrant'] ?? null;
                    }
                    // Si un encadrant est trouvé, lui envoyer la notification
                    if ($encadrantId) {
                        $typeLabel = $report->type === 'projet' ? 'projet' : 'stage';
                        Notification::sendTo(
                            $encadrantId,
                            "L'étudiant " . $userData->data->nom . " a déposé un rapport \"" . $data->titre . "\" pour son " . $typeLabel . " en attente de validation.",
                            'info'
                        );
                    }
                } catch (Exception $e) {}
                // Renvoyer un message de succès
                Security::jsonResponse(['message' => 'Report submitted.']);
            } else {
                // Si la création échoue
                Security::jsonResponse(['message' => 'Unable to submit report.'], 503);
            }
        } else {
            // Si des données obligatoires manquent
            Security::jsonResponse(['message' => 'Incomplete data.'], 400);
        }
    }
}
