<?php
require_once __DIR__ . '/../models/Project.php';
require_once __DIR__ . '/../models/Notification.php';
require_once __DIR__ . '/../utils/JwtUtils.php';
require_once __DIR__ . '/../utils/Security.php';

// ProjectController now extends BaseController for shared auth/response
class ProjectController extends BaseController {

    public function getAll() {
        error_log("ProjectController::getAll called. Method: " . $_SERVER['REQUEST_METHOD']);
        $project = new Project();

        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);
        $isAdmin = $userData && ($userData->data->role ?? '') === 'administrateur';

        $stmt = $project->read(!$isAdmin);
        $num = $stmt->rowCount();

        if($num > 0) {
            $projects_arr = [];
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                extract($row);
                $project_item = [
                    'id' => $id,
                    'titre' => $titre,
                    'description' => $description,
                    'filiere' => $filiere,
                    'annee' => $annee,
                    'etat' => $etat,
                    'visibilite' => $visibilite,
                    'id_etudiant' => $id_etudiant,
                    'nom_encadrant' => $nom_encadrant ?? null
                ];
                array_push($projects_arr, $project_item);
            }
            Security::jsonResponse($projects_arr);
        } else {
            Security::jsonResponse([]);
        }
    }

    public function create() {
        // Authenticate
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        $data = json_decode(file_get_contents("php://input"));
        
        // DEBUG: Log received data
        error_log("Project Create Data: " . print_r($data, true));

        if(!empty($data->titre) && !empty($data->description) && !empty($data->filiere)) {
            require_once __DIR__ . '/../utils/SettingsUtils.php';
            if (SettingsUtils::getVal('periode_soumission') === 'Fermée') {
                Security::jsonResponse(['message' => 'La période de soumission des projets est actuellement fermée par l\'administrateur.'], 403);
                return;
            }

            $project = new Project();
            $project->titre = $data->titre;
            $project->description = $data->description;
            $project->filiere = $data->filiere;
            $project->annee = $data->annee ?? date('Y');
            $project->etat = 'en_attente';
            $project->visibilite = 'prive';
            $project->id_etudiant = $userData->data->id;
            $project->id_encadrant = $data->id_encadrant ?? null;

            if($project->create()) {
                // Notify the assigned professor
                if (!empty($project->id_encadrant)) {
                    Notification::sendTo(
                        $project->id_encadrant,
                        "L'étudiant " . $userData->data->nom . " a créé un nouveau projet \"" . $data->titre . "\" et vous a désigné comme encadrant.",
                        'info'
                    );
                }
                Security::jsonResponse(['message' => 'Project created.']);
            } else {
                Security::jsonResponse(['message' => 'Unable to create project.'], 503);
            }
        } else {
            Security::jsonResponse(['message' => 'Incomplete data.'], 400);
        }
    }

    public function getOne($id) {
        $project = new Project();
        $project->id = $id;

        if(!$project->readOne()) {
            Security::jsonResponse(['message' => 'Project not found.'], 404);
            return;
        }

        if (!$project->isPublishedInLibrary()) {
            $jwt = JwtUtils::getAuthToken();
            $userData = JwtUtils::validate($jwt);

            if (!$userData) {
                Security::jsonResponse(['message' => 'Project not found.'], 404);
                return;
            }

            $role = $userData->data->role ?? '';
            $userId = $userData->data->id;
            $isOwner = (int) $userId === (int) $project->id_etudiant;
            $isStaff = in_array($role, ['encadrant', 'professeur', 'administrateur'], true);

            if (!$isOwner && !$isStaff) {
                Security::jsonResponse(['message' => 'Project not found.'], 404);
                return;
            }
        }

        $project_item = [
            'id'           => $project->id,
            'titre'        => $project->titre,
            'description'  => $project->description,
            'filiere'      => $project->filiere,
            'annee'        => $project->annee,
            'etat'         => $project->etat,
            'visibilite'   => $project->visibilite,
            'id_etudiant'  => $project->id_etudiant,
            'id_encadrant' => $project->id_encadrant,
            'nom_etudiant' => $project->nom_etudiant,
            'nom_encadrant'=> $project->nom_encadrant,
            'avancement'   => $project->avancement,
        ];
        Security::jsonResponse($project_item);
    }
      public function update($id) {
          // Authenticate
          $jwt = JwtUtils::getAuthToken();
          $userData = JwtUtils::validate($jwt);
          if (!$userData) {
              Security::jsonResponse(['message' => 'Unauthorized'], 401);
              return;
          }

          $data = json_decode(file_get_contents("php://input"));
          if (empty($data) || empty($data->titre) || empty($data->description) || empty($data->filiere)) {
              Security::jsonResponse(['message' => 'Incomplete data'], 400);
              return;
          }

          $project = new Project();
          $project->id = $id;

          if (!$project->readOne()) {
              Security::jsonResponse(['message' => 'Project not found'], 404);
              return;
          }

          if ($userData->data->id != $project->id_etudiant && $userData->data->role !== 'administrateur') {
              Security::jsonResponse(['message' => 'Forbidden'], 403);
              return;
          }

          $project->titre = $data->titre;
          $project->description = $data->description;
          $project->filiere = $data->filiere;
          $project->annee = $data->annee ?? date('Y');
          // Seule la validation encadrant/admin peut publier en bibliothèque
          $project->visibilite = 'prive';

          if ($project->update()) {
              Security::jsonResponse(['message' => 'Project updated']);
          } else {
              Security::jsonResponse(['message' => 'Update failed'], 500);
          }
      }
      public function delete($id) {
          // Authenticate
          $jwt = JwtUtils::getAuthToken();
          $userData = JwtUtils::validate($jwt);
          if (!$userData) {
              Security::jsonResponse(['message' => 'Unauthorized'], 401);
              return;
          }

          // Only owner or admin can delete
          $project = new Project();
          $project->id = $id;
          // Load the project to verify ownership
          if (!$project->readOne()) {
              Security::jsonResponse(['message' => 'Project not found'], 404);
              return;
          }
          if ($userData->data->id != $project->id_etudiant && $userData->data->role !== 'administrateur') {
              Security::jsonResponse(['message' => 'Forbidden'], 403);
              return;
          }

          if ($project->delete()) {
              Security::jsonResponse(['message' => 'Project deleted']);
          } else {
              Security::jsonResponse(['message' => 'Delete failed'], 500);
          }
      }
    public function getMine() {
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        if (!$userData) {
            error_log("Project getMine: Unauthorized (Token: " . ($jwt ? 'present' : 'missing') . ")");
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        error_log("Project getMine: Fetching for user id " . $userData->data->id);

        $project = new Project();
        $stmt = $project->readByStudent($userData->data->id);
        $num = $stmt->rowCount();

        if($num > 0) {
            $projects_arr = [];
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                extract($row);
                $project_item = [
                    'id' => $id,
                    'titre' => $titre,
                    'description' => $description,
                    'filiere' => $filiere,
                    'annee' => $annee,
                    'etat' => $etat,
                    'visibilite' => $visibilite,
                    'id_etudiant' => $row['id_etudiant'],
                    'nom_encadrant' => $row['nom_encadrant'] ?? null
                ];
                array_push($projects_arr, $project_item);
            }
            Security::jsonResponse($projects_arr);
        } else {
            Security::jsonResponse([]);
        }
    }

    public function updateProgress($id) {
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        $project = new Project();
        $project->id = $id;

        if (!$project->readOne()) {
            Security::jsonResponse(['message' => 'Project not found.'], 404);
            return;
        }

        // Only encadrant or admin can update progress
        $isEncadrant = $userData->data->id == $project->id_encadrant && $userData->data->role === 'encadrant';
        $isAdmin = $userData->data->role === 'administrateur';

        if (!$isEncadrant && !$isAdmin) {
            Security::jsonResponse(['message' => 'Forbidden. Only the assigned professor can update progress.'], 403);
            return;
        }

        $data = json_decode(file_get_contents("php://input"));
        if (!isset($data->avancement) || !is_numeric($data->avancement)) {
            Security::jsonResponse(['message' => 'Invalid avancement data.'], 400);
            return;
        }

        $pourcentage = (int) $data->avancement;
        if ($pourcentage < 0) $pourcentage = 0;
        if ($pourcentage > 100) $pourcentage = 100;

        if ($project->updateAvancement($id, $pourcentage)) {
            Security::jsonResponse(['message' => 'Progress updated.', 'avancement' => $pourcentage]);
        } else {
            Security::jsonResponse(['message' => 'Failed to update progress.'], 500);
        }
    }
}
