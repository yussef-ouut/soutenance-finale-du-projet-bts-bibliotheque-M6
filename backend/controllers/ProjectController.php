<?php
/**
 * FICHIER : ProjectController.php
 * RÔLE : Contrôleur des Projets de Fin d'Études (PFE)
 * BUT : Gère toutes les opérations CRUD sur les projets :
 *       - Lister tous les projets (getAll)
 *       - Créer un nouveau projet (create)
 *       - Voir un projet spécifique (getOne)
 *       - Modifier un projet (update)
 *       - Supprimer un projet (delete)
 *       - Lister les projets de l'étudiant connecté (getMine)
 *       - Mettre à jour la progression d'un projet (updateProgress)
 *       Ce contrôleur hérite de BaseController pour l'authentification JWT.
 */

// Inclusion du modèle Project pour les opérations sur la table 'projets'
require_once __DIR__ . '/../models/Project.php';
// Inclusion du modèle Notification pour envoyer des alertes aux utilisateurs
require_once __DIR__ . '/../models/Notification.php';
// Inclusion de l'utilitaire JWT pour gérer les tokens d'authentification
require_once __DIR__ . '/../utils/JwtUtils.php';
// Inclusion de l'utilitaire de sécurité pour les réponses JSON sécurisées
require_once __DIR__ . '/../utils/Security.php';

// ProjectController hérite de BaseController pour bénéficier des méthodes authenticate() et respond()
class ProjectController extends BaseController {

    /**
     * Récupérer la liste de tous les projets
     * Les admins voient tous les projets, les autres ne voient que les projets publics/validés
     */
    public function getAll() {
        // Journaliser l'appel pour le débogage
        error_log("ProjectController::getAll called. Method: " . $_SERVER['REQUEST_METHOD']);
        // Créer une instance du modèle Project
        $project = new Project();

        // Récupérer le token JWT pour identifier le rôle de l'utilisateur
        $jwt = JwtUtils::getAuthToken();
        // Valider le token et extraire les données utilisateur
        $userData = JwtUtils::validate($jwt);
        // Vérifier si l'utilisateur est administrateur
        $isAdmin = $userData && ($userData->data->role ?? '') === 'administrateur';

        // Lire les projets : si admin, voir tous les projets ; sinon, uniquement les validés/publics
        $stmt = $project->read(!$isAdmin);
        // Compter le nombre de résultats retournés
        $num = $stmt->rowCount();

        // Si des projets existent
        if($num > 0) {
            // Tableau pour stocker la liste des projets
            $projects_arr = [];
            // Parcourir chaque ligne de résultat
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                // Extraire les colonnes en variables individuelles ($id, $titre, etc.)
                extract($row);
                // Construire le tableau associatif pour chaque projet
                $project_item = [
                    'id' => $id,                             // Identifiant unique du projet
                    'titre' => $titre,                       // Titre du projet
                    'description' => $description,           // Description détaillée
                    'filiere' => $filiere,                   // Filière (SIO, SLAM, etc.)
                    'annee' => $annee,                       // Année scolaire
                    'etat' => $etat,                         // État du projet (en_attente, valide, refuse)
                    'visibilite' => $visibilite,             // Visibilité (prive ou public)
                    'id_etudiant' => $id_etudiant,           // ID de l'étudiant propriétaire
                    'nom_encadrant' => $nom_encadrant ?? null // Nom du professeur encadrant (peut être null)
                ];
                // Ajouter le projet au tableau de résultats
                array_push($projects_arr, $project_item);
            }
            // Renvoyer la liste des projets en JSON
            Security::jsonResponse($projects_arr);
        } else {
            // Si aucun projet trouvé, renvoyer un tableau vide
            Security::jsonResponse([]);
        }
    }

    /**
     * Créer un nouveau projet de fin d'études
     * Nécessite une authentification JWT valide
     */
    public function create() {
        // Authentifier l'utilisateur via le token JWT
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        // Si l'authentification échoue, renvoyer une erreur 401
        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        // Lire les données JSON envoyées par le frontend (titre, description, filière, etc.)
        $data = json_decode(file_get_contents("php://input"));
        
        // DÉBOGAGE : Journaliser les données reçues pour vérification
        error_log("Project Create Data: " . print_r($data, true));

        // Vérifier que les champs obligatoires sont présents (titre, description, filière)
        if(!empty($data->titre) && !empty($data->description) && !empty($data->filiere)) {
            // Charger les paramètres de la plateforme pour vérifier la période de soumission
            require_once __DIR__ . '/../utils/SettingsUtils.php';
            // Vérifier si la période de soumission des projets est ouverte
            if (SettingsUtils::getVal('periode_soumission') === 'Fermée') {
                // Si fermée, bloquer la création avec une erreur 403
                Security::jsonResponse(['message' => 'La période de soumission des projets est actuellement fermée par l\'administrateur.'], 403);
                return;
            }

            // Créer une nouvelle instance du modèle Project
            $project = new Project();
            // Assigner les données reçues aux propriétés du projet
            $project->titre = $data->titre;                          // Titre du projet
            $project->description = $data->description;              // Description du projet
            $project->filiere = $data->filiere;                      // Filière de l'étudiant
            $project->annee = $data->annee ?? date('Y');             // Année (par défaut l'année en cours)
            $project->etat = 'en_attente';                           // État initial : en attente de validation
            $project->visibilite = 'prive';                          // Visibilité initiale : privé (non publié)
            $project->id_etudiant = $userData->data->id;             // Lier le projet à l'étudiant connecté
            $project->id_encadrant = $data->id_encadrant ?? null;    // Professeur encadrant (optionnel)

            // Tenter de créer le projet en base de données
            if($project->create()) {
                // Si un encadrant est assigné, lui envoyer une notification
                if (!empty($project->id_encadrant)) {
                    Notification::sendTo(
                        $project->id_encadrant,
                        "L'étudiant " . $userData->data->nom . " a créé un nouveau projet \"" . $data->titre . "\" et vous a désigné comme encadrant.",
                        'info'
                    );
                }
                // Renvoyer un message de succès
                Security::jsonResponse(['message' => 'Project created.']);
            } else {
                // Si la création échoue, renvoyer une erreur 503
                Security::jsonResponse(['message' => 'Unable to create project.'], 503);
            }
        } else {
            // Si des données obligatoires manquent, renvoyer une erreur 400
            Security::jsonResponse(['message' => 'Incomplete data.'], 400);
        }
    }

    /**
     * Récupérer les détails d'un seul projet par son ID
     * Gère les permissions d'accès selon le rôle et la visibilité du projet
     */
    public function getOne($id) {
        // Créer une instance du modèle Project
        $project = new Project();
        // Assigner l'ID du projet à chercher
        $project->id = $id;

        // Tenter de lire le projet en base de données
        if(!$project->readOne()) {
            // Si le projet n'existe pas, renvoyer une erreur 404
            Security::jsonResponse(['message' => 'Project not found.'], 404);
            return;
        }

        // Vérifier si le projet est publié dans la bibliothèque (visible publiquement)
        if (!$project->isPublishedInLibrary()) {
            // Si le projet n'est pas public, vérifier l'authentification
            $jwt = JwtUtils::getAuthToken();
            $userData = JwtUtils::validate($jwt);

            // Si l'utilisateur n'est pas connecté, refuser l'accès
            if (!$userData) {
                Security::jsonResponse(['message' => 'Project not found.'], 404);
                return;
            }

            // Récupérer le rôle et l'ID de l'utilisateur connecté
            $role = $userData->data->role ?? '';
            $userId = $userData->data->id;
            // Vérifier si l'utilisateur est le propriétaire du projet
            $isOwner = (int) $userId === (int) $project->id_etudiant;
            // Vérifier si l'utilisateur est un membre du personnel (encadrant, prof ou admin)
            $isStaff = in_array($role, ['encadrant', 'professeur', 'administrateur'], true);

            // Si l'utilisateur n'est ni le propriétaire ni un membre du personnel, refuser l'accès
            if (!$isOwner && !$isStaff) {
                Security::jsonResponse(['message' => 'Project not found.'], 404);
                return;
            }
        }

        // Construire le tableau de données du projet à renvoyer au frontend
        $project_item = [
            'id'           => $project->id,              // ID du projet
            'titre'        => $project->titre,            // Titre
            'description'  => $project->description,      // Description
            'filiere'      => $project->filiere,          // Filière
            'annee'        => $project->annee,            // Année
            'etat'         => $project->etat,             // État (en_attente, valide, refuse)
            'visibilite'   => $project->visibilite,       // Visibilité (prive/public)
            'id_etudiant'  => $project->id_etudiant,      // ID de l'étudiant
            'id_encadrant' => $project->id_encadrant,     // ID de l'encadrant
            'nom_etudiant' => $project->nom_etudiant,     // Nom de l'étudiant
            'nom_encadrant'=> $project->nom_encadrant,    // Nom de l'encadrant
            'avancement'   => $project->avancement,       // Pourcentage d'avancement (0-100%)
        ];
        // Renvoyer les détails du projet en JSON
        Security::jsonResponse($project_item);
    }

      /**
       * Mettre à jour un projet existant
       * Seul le propriétaire du projet ou un administrateur peut le modifier
       */
      public function update($id) {
          // Authentifier l'utilisateur via JWT
          $jwt = JwtUtils::getAuthToken();
          $userData = JwtUtils::validate($jwt);
          // Vérifier que l'utilisateur est bien authentifié
          if (!$userData) {
              Security::jsonResponse(['message' => 'Unauthorized'], 401);
              return;
          }

          // Lire les données JSON de mise à jour envoyées par le frontend
          $data = json_decode(file_get_contents("php://input"));
          // Vérifier que toutes les données obligatoires sont présentes
          if (empty($data) || empty($data->titre) || empty($data->description) || empty($data->filiere)) {
              Security::jsonResponse(['message' => 'Incomplete data'], 400);
              return;
          }

          // Charger le projet existant depuis la base de données
          $project = new Project();
          $project->id = $id;

          // Vérifier que le projet existe
          if (!$project->readOne()) {
              Security::jsonResponse(['message' => 'Project not found'], 404);
              return;
          }

          // Vérifier les permissions : seul le propriétaire ou un admin peut modifier
          if ($userData->data->id != $project->id_etudiant && $userData->data->role !== 'administrateur') {
              Security::jsonResponse(['message' => 'Forbidden'], 403);
              return;
          }

          // Mettre à jour les propriétés du projet avec les nouvelles données
          $project->titre = $data->titre;                    // Nouveau titre
          $project->description = $data->description;        // Nouvelle description
          $project->filiere = $data->filiere;                // Nouvelle filière
          $project->annee = $data->annee ?? date('Y');       // Nouvelle année (ou année en cours par défaut)
          // Seule la validation par encadrant/admin peut publier en bibliothèque
          $project->visibilite = 'prive';                    // Remettre en privé après modification

          // Exécuter la mise à jour en base de données
          if ($project->update()) {
              Security::jsonResponse(['message' => 'Project updated']);
          } else {
              Security::jsonResponse(['message' => 'Update failed'], 500);
          }
      }

      /**
       * Supprimer un projet
       * Seul le propriétaire du projet ou un administrateur peut supprimer
       */
      public function delete($id) {
          // Authentifier l'utilisateur via JWT
          $jwt = JwtUtils::getAuthToken();
          $userData = JwtUtils::validate($jwt);
          // Vérifier l'authentification
          if (!$userData) {
              Security::jsonResponse(['message' => 'Unauthorized'], 401);
              return;
          }

          // Charger le projet pour vérifier le propriétaire
          $project = new Project();
          $project->id = $id;
          // Vérifier que le projet existe en base
          if (!$project->readOne()) {
              Security::jsonResponse(['message' => 'Project not found'], 404);
              return;
          }
          // Vérifier les permissions : propriétaire ou administrateur uniquement
          if ($userData->data->id != $project->id_etudiant && $userData->data->role !== 'administrateur') {
              Security::jsonResponse(['message' => 'Forbidden'], 403);
              return;
          }

          // Exécuter la suppression du projet
          if ($project->delete()) {
              Security::jsonResponse(['message' => 'Project deleted']);
          } else {
              Security::jsonResponse(['message' => 'Delete failed'], 500);
          }
      }

    /**
     * Récupérer les projets de l'étudiant actuellement connecté
     * Chaque étudiant ne voit que ses propres projets
     */
    public function getMine() {
        // Récupérer et valider le token JWT
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        // Si le token est invalide, renvoyer une erreur 401
        if (!$userData) {
            // Journaliser l'échec d'authentification pour le débogage
            error_log("Project getMine: Unauthorized (Token: " . ($jwt ? 'present' : 'missing') . ")");
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        // Journaliser l'ID de l'étudiant pour le débogage
        error_log("Project getMine: Fetching for user id " . $userData->data->id);

        // Créer une instance du modèle Project
        $project = new Project();
        // Lire tous les projets appartenant à cet étudiant
        $stmt = $project->readByStudent($userData->data->id);
        // Compter le nombre de projets trouvés
        $num = $stmt->rowCount();

        // Si l'étudiant a des projets
        if($num > 0) {
            // Tableau pour stocker les projets de l'étudiant
            $projects_arr = [];
            // Parcourir chaque projet
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                // Extraire les colonnes en variables
                extract($row);
                // Construire l'objet projet
                $project_item = [
                    'id' => $id,                                          // ID du projet
                    'titre' => $titre,                                    // Titre du projet
                    'description' => $description,                        // Description
                    'filiere' => $filiere,                                // Filière
                    'annee' => $annee,                                    // Année
                    'etat' => $etat,                                      // État de validation
                    'visibilite' => $visibilite,                          // Visibilité
                    'id_etudiant' => $row['id_etudiant'],                 // ID de l'étudiant
                    'nom_encadrant' => $row['nom_encadrant'] ?? null      // Nom de l'encadrant
                ];
                // Ajouter au tableau de résultats
                array_push($projects_arr, $project_item);
            }
            // Renvoyer la liste des projets de l'étudiant
            Security::jsonResponse($projects_arr);
        } else {
            // Si aucun projet trouvé, renvoyer un tableau vide
            Security::jsonResponse([]);
        }
    }

    /**
     * Mettre à jour le pourcentage d'avancement d'un projet
     * Seul l'encadrant assigné ou un administrateur peut modifier la progression
     */
    public function updateProgress($id) {
        // Authentifier l'utilisateur
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        // Vérifier l'authentification
        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        // Charger le projet depuis la base de données
        $project = new Project();
        $project->id = $id;

        // Vérifier que le projet existe
        if (!$project->readOne()) {
            Security::jsonResponse(['message' => 'Project not found.'], 404);
            return;
        }

        // Vérifier si l'utilisateur est l'encadrant assigné à ce projet
        $isEncadrant = $userData->data->id == $project->id_encadrant && $userData->data->role === 'encadrant';
        // Vérifier si l'utilisateur est administrateur
        $isAdmin = $userData->data->role === 'administrateur';

        // Seul l'encadrant assigné ou un admin peut modifier l'avancement
        if (!$isEncadrant && !$isAdmin) {
            Security::jsonResponse(['message' => 'Forbidden. Only the assigned professor can update progress.'], 403);
            return;
        }

        // Lire les données de progression envoyées par le frontend
        $data = json_decode(file_get_contents("php://input"));
        // Vérifier que le pourcentage d'avancement est fourni et est un nombre
        if (!isset($data->avancement) || !is_numeric($data->avancement)) {
            Security::jsonResponse(['message' => 'Invalid avancement data.'], 400);
            return;
        }

        // Convertir le pourcentage en entier et le limiter entre 0 et 100
        $pourcentage = (int) $data->avancement;
        if ($pourcentage < 0) $pourcentage = 0;     // Minimum 0%
        if ($pourcentage > 100) $pourcentage = 100;  // Maximum 100%

        // Mettre à jour l'avancement en base de données
        if ($project->updateAvancement($id, $pourcentage)) {
            // Succès : renvoyer le nouveau pourcentage
            Security::jsonResponse(['message' => 'Progress updated.', 'avancement' => $pourcentage]);
        } else {
            // Échec de la mise à jour
            Security::jsonResponse(['message' => 'Failed to update progress.'], 500);
        }
    }
}
