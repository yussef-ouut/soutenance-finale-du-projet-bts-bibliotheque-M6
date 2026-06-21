<?php
/**
 * FICHIER : models/Encadrant.php
 * RÔLE : Modèle de données pour la gestion des encadrants (professeurs/tuteurs)
 * BUT : Ce fichier contient la classe Encadrant qui permet de récupérer la liste
 *       des encadrants depuis la table "utilisateurs" (filtrés par le rôle "encadrant").
 *       Il offre deux méthodes : récupérer les encadrants par spécialité (pour assigner
 *       un encadrant à un projet/stage de la même filière) et récupérer tous les encadrants.
 *       Ce modèle est utilisé notamment lors de la création de projets et stages
 *       pour proposer à l'étudiant un encadrant adapté à sa filière.
 */

// Inclusion du fichier de configuration de la base de données (Singleton PDO)
require_once __DIR__ . '/../config/database.php';

// Classe Encadrant : représente un encadrant (professeur/tuteur) du lycée
class Encadrant {
    // Connexion PDO à la base de données
    private $conn;
    // Nom de la table MySQL : on utilise "utilisateurs" car les encadrants sont des utilisateurs avec le rôle "encadrant"
    private $table = 'utilisateurs';

    // Constructeur : initialise la connexion à la base de données via le Singleton
    public function __construct() {
        // Récupération de l'instance unique de la classe Database
        $database = Database::getInstance();
        // Stockage de la connexion PDO
        $this->conn = $database->getConnection();
    }

    /**
     * Méthode pour récupérer les encadrants d'une spécialité/filière donnée.
     * Utilisée pour proposer à l'étudiant uniquement les encadrants de sa filière.
     * @param string $specialite - La spécialité recherchée (ex: "SRI", "RSR", "ID")
     * @return array - Tableau associatif contenant les encadrants de cette spécialité
     */
    public function getBySpecialite($specialite) {
        // Requête SQL pour sélectionner les encadrants filtrés par rôle ET spécialité
        $query = 'SELECT id, nom, email, specialite FROM ' . $this->table . ' WHERE role = :role AND specialite = :specialite ORDER BY nom';
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison du paramètre :role avec la valeur fixe "encadrant"
        $stmt->bindValue(':role', 'encadrant');
        // Liaison du paramètre :specialite avec la spécialité recherchée
        $stmt->bindValue(':specialite', $specialite);
        // Exécution de la requête
        $stmt->execute();
        // Retourne tous les résultats sous forme de tableau associatif
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Méthode pour récupérer TOUS les encadrants, toutes spécialités confondues.
     * Triés par spécialité puis par nom alphabétique.
     * @return array - Tableau associatif contenant tous les encadrants
     */
    public function getAll() {
        // Requête SQL pour sélectionner tous les utilisateurs ayant le rôle "encadrant"
        $query = 'SELECT id, nom, email, specialite FROM ' . $this->table . ' WHERE role = :role ORDER BY specialite, nom';
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison du paramètre :role avec la valeur fixe "encadrant"
        $stmt->bindValue(':role', 'encadrant');
        // Exécution de la requête
        $stmt->execute();
        // Retourne tous les résultats sous forme de tableau associatif
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}
