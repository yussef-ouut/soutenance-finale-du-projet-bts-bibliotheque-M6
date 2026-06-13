<?php
require_once __DIR__ . '/../models/Stage.php';
require_once __DIR__ . '/../models/Notification.php';
require_once __DIR__ . '/../utils/JwtUtils.php';
require_once __DIR__ . '/../utils/Security.php';

class StageController {

    public function getAll() {
        $stage = new Stage();
        $stmt = $stage->read(true);
        $num = $stmt->rowCount();

        if($num > 0) {
            $stages_arr = [];
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                array_push($stages_arr, $row);
            }
            Security::jsonResponse($stages_arr);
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

        if(!empty($data->entreprise)) {
            $stage = new Stage();
            $stage->entreprise = $data->entreprise;
            $stage->ville = $data->ville ?? '';
            $stage->duree = $data->duree ?? '';
            $stage->description = $data->description ?? '';
            $stage->domaine = $data->domaine ?? 'General';
            $stage->annee = $data->annee ?? date('Y');
            $stage->visibilite = 'prive';
            $stage->etat = 'attente';
            $stage->id_etudiant = $userData->data->id;

            // Automatically link student's project supervisor
            try {
                $db = Database::getInstance()->getConnection();
                $stmt = $db->prepare("SELECT id_encadrant FROM projets WHERE id_etudiant = ? AND id_encadrant IS NOT NULL AND id_encadrant != 0 ORDER BY created_at DESC LIMIT 1");
                $stmt->execute([$userData->data->id]);
                $proj = $stmt->fetch(PDO::FETCH_ASSOC);
                $stage->id_encadrant = ($proj && !empty($proj['id_encadrant'])) ? $proj['id_encadrant'] : null;
            } catch (Exception $e) {
                $stage->id_encadrant = null;
            }

            if($stage->create()) {
                // Notify professor if assigned
                if (!empty($stage->id_encadrant)) {
                    Notification::sendTo(
                        $stage->id_encadrant,
                        "L'étudiant " . $userData->data->nom . " a ajouté un nouveau stage chez \"" . $data->entreprise . "\" en attente de validation.",
                        'info'
                    );
                }
                Security::jsonResponse(['message' => 'Stage créé avec succès']);
            } else {
                Security::jsonResponse(['message' => 'Erreur création stage'], 503);
            }
        } else {
            Security::jsonResponse(['message' => 'Données incomplètes'], 400);
        }
    }

    public function getOne($id) {
        $stage = new Stage();
        $stage->id = $id;

        if($stage->readOne()) {
            $stage_item = [
                'id' => $stage->id,
                'entreprise' => $stage->entreprise,
                'ville' => $stage->ville,
                'duree' => $stage->duree,
                'description' => $stage->description,
                'domaine' => $stage->domaine,
                'annee' => $stage->annee,
                'visibilite' => $stage->visibilite,
                'id_etudiant' => $stage->id_etudiant,
                'id_encadrant' => $stage->id_encadrant,
                'etat' => $stage->etat,
                'etudiant_nom' => $stage->etudiant_nom,
                'encadrant_nom' => $stage->encadrant_nom
            ];
            Security::jsonResponse($stage_item);
        } else {
            Security::jsonResponse(['message' => 'Stage non trouvé'], 404);
        }
    }
    public function getMine() {
        $jwt = JwtUtils::getAuthToken();
        $userData = JwtUtils::validate($jwt);

        if (!$userData) {
            Security::jsonResponse(['message' => 'Unauthorized'], 401);
            return;
        }

        $stage = new Stage();
        $stmt = $stage->readByStudent($userData->data->id);
        $num = $stmt->rowCount();

        if($num > 0) {
            $stages_arr = [];
            while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                array_push($stages_arr, $row);
            }
            Security::jsonResponse($stages_arr);
        } else {
            Security::jsonResponse([]);
        }
    }
}
