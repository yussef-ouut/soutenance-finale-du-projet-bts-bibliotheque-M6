<?php
/**
 * FICHIER : EncadrantController.php
 * RÔLE : Contrôleur de la liste des Encadrants (Professeurs superviseurs)
 * BUT : Fournit les endpoints pour récupérer la liste des professeurs encadrants :
 *       - Lister tous les encadrants (getAll) - utilisé dans le formulaire de création de projet
 *       - Filtrer les encadrants par spécialité (getBySpecialite)
 *       Ces données permettent aux étudiants de choisir un encadrant lors de la soumission d'un projet.
 */

// Inclusion du modèle Encadrant pour les opérations sur la table 'utilisateurs' (rôle encadrant)
require_once __DIR__ . '/../models/Encadrant.php';
// Inclusion de l'utilitaire de sécurité pour les réponses JSON
require_once __DIR__ . '/../utils/Security.php';

// Classe contrôleur pour la gestion des encadrants
class EncadrantController {

    /**
     * Récupérer la liste de tous les professeurs encadrants
     * Pas d'authentification requise (utilisé dans les formulaires publics)
     */
    public function getAll() {
        // Créer une instance du modèle Encadrant
        $encadrant = new Encadrant();
        // Récupérer tous les encadrants depuis la base de données
        $data = $encadrant->getAll();
        // Renvoyer la liste des encadrants en JSON
        Security::jsonResponse($data);
    }

    /**
     * Récupérer les encadrants filtrés par spécialité/filière
     * Permet de n'afficher que les encadrants d'une filière donnée (ex: SIO, SLAM)
     */
    public function getBySpecialite($specialite) {
        // Nettoyer et sécuriser le paramètre spécialité (protection contre les injections XSS)
        $specialite = htmlspecialchars(strip_tags($specialite));
        // Créer une instance du modèle Encadrant
        $encadrant = new Encadrant();
        // Récupérer les encadrants de cette spécialité
        $data = $encadrant->getBySpecialite($specialite);
        // Renvoyer les résultats filtrés en JSON
        Security::jsonResponse($data);
    }
}
