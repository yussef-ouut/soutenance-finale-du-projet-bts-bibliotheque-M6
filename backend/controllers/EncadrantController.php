<?php
require_once __DIR__ . '/../models/Encadrant.php';
require_once __DIR__ . '/../utils/Security.php';

class EncadrantController {

    public function getAll() {
        $encadrant = new Encadrant();
        $data = $encadrant->getAll();
        Security::jsonResponse($data);
    }

    public function getBySpecialite($specialite) {
        $specialite = htmlspecialchars(strip_tags($specialite));
        $encadrant = new Encadrant();
        $data = $encadrant->getBySpecialite($specialite);
        Security::jsonResponse($data);
    }
}
