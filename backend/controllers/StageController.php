<?php
/**
 * FICHIER : StageController.php
 * RÔLE : Contrôleur des Stages en entreprise
 * BUT : Gère toutes les opérations liées aux stages des étudiants :
 *       - Lister tous les stages validés (getAll)
 *       - Créer un nouveau stage (create)
 *       - Voir un stage spécifique (getOne)
 *       - Lister les stages de l'étudiant connecté (getMine)
 *       Le stage est automatiquement lié au professeur encadrant du projet de l'étudiant.
 */

// Inclusion du modèle Stage pour les opérations sur la table 'stages'
require_once __DIR__ . '/../models/Stage.php';
// Inclusion du modèle Notification pour envoyer des alertes
require_once __DIR__ . '/../models/Notification.php';
// Inclusion de l'utilitaire JWT pour l'authentification par token
require_once __DIR__ . '/../utils/JwtUtils.php';
// Inclusion de l'utilitaire de sécurité pour les réponses JSON
require_once __DIR__ . '/../utils/Security.php';

// Classe contrôleur pour la gestion des stages
class StageController {

    /**
     * Récupérer la liste de tous les stages (publics/validés uniquement)
     * Accessible sans authentification pour la bibliothèque publique
     */
    public function getAll() {
        // Créer une instance du modèle Stage
        $stage = new Stage();
        // Lire tous les stages validés (true = uniquement les validés/publics)
        $stmt = $stage->read(true);
        // Compter le nombre de stages trouvés
        $num = $stmt->rowCount();

        // Si des stages existent
        if($num > 0) {
            // Tableau pour stocker la liste des stages
            $stages_arr = [];
            // Parcourir chaque stage et l'ajouter au tableau
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                array_push($stages_arr, $row);
            }
            // Renvoyer la liste des stages en JSON
            Security::jsonResponse($stages_arr);
        } else {
            // Si aucun stage trouvé, renvoyer un tableau vide
            Security::jsonResponse([]);
        }
    }

    /**
     * Créer un nouveau stage
     * Nécessite une authentification JWT (l'étudiant doit être connecté)
     */
    public function create() {
        // Récupérer et valider le token JWT
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        // Si l'utilisateur n'est pas authentifié, renvoyer erreur 401
        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        // Lire les données JSON de la requête (entreprise, ville, durée, etc.)
        $data = json_decode(file_get_contents("php://input"));

        // Vérifier que le nom de l'entreprise est fourni (champ obligatoire)
        if(!empty($data->entreprise)) {
            // Créer une nouvelle instance du modèle Stage
            $stage = new Stage();
            // Assigner les données reçues aux propriétés du stage
            $stage->entreprise = $data->entreprise;              // Nom de l'entreprise d'accueil
            $stage->ville = $data->ville ?? '';                  // Ville du stage (optionnel)
            $stage->duree = $data->duree ?? '';                  // Durée du stage (ex: "2 mois")
            $stage->description = $data->description ?? '';      // Description des tâches
            $stage->domaine = $data->domaine ?? 'General';       // Domaine d'activité (par défaut "General")
            $stage->annee = $data->annee ?? date('Y');           // Année (par défaut l'année en cours)
            $stage->visibilite = 'prive';                        // Le stage est privé jusqu'à validation
            $stage->etat = 'attente';                            // État initial : en attente de validation
            $stage->id_etudiant = $userData->data->id;           // Lier le stage à l'étudiant connecté

            // Lier automatiquement l'encadrant du projet de l'étudiant au stage
            try {
                // Obtenir la connexion à la base de données
                $db = Database::getInstance()->getConnection();
                // Chercher l'encadrant du dernier projet de l'étudiant
                $stmt = $db->prepare("SELECT id_encadrant FROM projets WHERE id_etudiant = ? AND id_encadrant IS NOT NULL AND id_encadrant != 0 ORDER BY created_at DESC LIMIT 1");
                $stmt->execute([$userData->data->id]);
                // Récupérer le résultat
                $proj = $stmt->fetch(PDO::FETCH_ASSOC);
                // Assigner l'encadrant trouvé au stage (ou null si aucun encadrant)
                $stage->id_encadrant = ($proj && !empty($proj['id_encadrant'])) ? $proj['id_encadrant'] : null;
            } catch (Exception $e) {
                // En cas d'erreur, laisser l'encadrant à null
                $stage->id_encadrant = null;
            }

            // Tenter de créer le stage en base de données
            if($stage->create()) {
                // Si un encadrant est assigné, lui envoyer une notification
                if (!empty($stage->id_encadrant)) {
                    Notification::sendTo(
                        $stage->id_encadrant,
                        "L'étudiant " . $userData->data->nom . " a ajouté un nouveau stage chez \"" . $data->entreprise . "\" en attente de validation.",
                        'info'
                    );
                }
                // Renvoyer un message de succès
                Security::jsonResponse(['message' => 'Stage créé avec succès']);
            } else {
                // Si la création échoue, renvoyer une erreur 503
                Security::jsonResponse(['message' => 'Erreur création stage'], 503);
            }
        } else {
            // Si le nom d'entreprise manque, renvoyer une erreur 400
            Security::jsonResponse(['message' => 'Données incomplètes'], 400);
        }
    }

    /**
     * Récupérer les détails d'un stage spécifique par son ID
     */
    public function getOne($id) {
        // Créer une instance du modèle Stage
        $stage = new Stage();
        // Assigner l'ID du stage à chercher
        $stage->id = $id;

        // Tenter de lire le stage en base de données
        if($stage->readOne()) {
            // Construire le tableau des données du stage à renvoyer
            $stage_item = [
                'id' => $stage->id,                      // ID du stage
                'entreprise' => $stage->entreprise,      // Nom de l'entreprise
                'ville' => $stage->ville,                // Ville du stage
                'duree' => $stage->duree,                // Durée du stage
                'description' => $stage->description,    // Description des tâches
                'domaine' => $stage->domaine,            // Domaine d'activité
                'annee' => $stage->annee,                // Année du stage
                'visibilite' => $stage->visibilite,      // Visibilité (prive/public)
                'id_etudiant' => $stage->id_etudiant,    // ID de l'étudiant
                'id_encadrant' => $stage->id_encadrant,  // ID de l'encadrant
                'etat' => $stage->etat,                  // État de validation
                'etudiant_nom' => $stage->etudiant_nom,  // Nom de l'étudiant (jointure)
                'encadrant_nom' => $stage->encadrant_nom // Nom de l'encadrant (jointure)
            ];
            // Renvoyer les détails du stage en JSON
            Security::jsonResponse($stage_item);
        } else {
            // Si le stage n'existe pas, renvoyer une erreur 404
            Security::jsonResponse(['message' => 'Stage non trouvé'], 404);
        }
    }

    /**
     * Récupérer les stages de l'étudiant actuellement connecté
     * Chaque étudiant ne voit que ses propres stages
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

        // Créer une instance du modèle Stage
        $stage = new Stage();
        // Lire les stages de l'étudiant connecté
        $stmt = $stage->readByStudent($userData->data->id);
        // Compter le nombre de stages trouvés
        $num = $stmt->rowCount();

        // Si l'étudiant a des stages
        if($num > 0) {
            // Tableau pour stocker les stages
            $stages_arr = [];
            // Parcourir chaque stage
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                array_push($stages_arr, $row);
            }
            // Renvoyer la liste des stages
            Security::jsonResponse($stages_arr);
        } else {
            // Si aucun stage, renvoyer un tableau vide
            Security::jsonResponse([]);
        }
    }
}
