<?php
/**
 * FICHIER : models/User.php
 * RÔLE : Modèle de données pour la gestion des utilisateurs (étudiants, encadrants, administrateurs)
 * BUT : Ce fichier contient la classe User qui permet de créer un utilisateur,
 *       vérifier l'existence d'un email (pour la connexion), récupérer tous les utilisateurs
 *       et supprimer un utilisateur. Il interagit avec la table "utilisateurs" de la base MySQL.
 */

// Inclusion du fichier de configuration de la base de données (Singleton PDO)
require_once __DIR__ . '/../config/database.php';

// Classe User : représente un utilisateur de la plateforme
class User {
    // Connexion PDO à la base de données (propriété privée, accessible uniquement dans cette classe)
    private $conn;
    // Nom de la table MySQL utilisée par ce modèle
    private $table = 'utilisateurs';

    // Propriétés publiques correspondant aux colonnes de la table "utilisateurs"
    public $id;              // Identifiant unique de l'utilisateur (clé primaire auto-incrémentée)
    public $nom;             // Nom complet de l'utilisateur
    public $email;           // Adresse email (utilisée comme identifiant de connexion)
    public $mot_de_passe;    // Mot de passe hashé avec password_hash()
    public $role;            // Rôle de l'utilisateur : "etudiant", "encadrant" ou "administrateur"
    public $specialite;      // Spécialité/filière de l'utilisateur (ex: "SRI", "RSR", etc.)

    // Constructeur : initialise la connexion à la base de données via le Singleton
    public function __construct() {
        // Récupération de l'instance unique de la classe Database (Pattern Singleton)
        $database = Database::getInstance();
        // Stockage de la connexion PDO dans la propriété $conn
        $this->conn = $database->getConnection();
    }

    // Méthode pour créer un nouvel utilisateur dans la base de données
    public function create() {
        // Requête SQL INSERT avec des paramètres nommés pour éviter les injections SQL
        $query = 'INSERT INTO ' . $this->table . ' 
            SET nom = :nom, email = :email, mot_de_passe = :mot_de_passe, role = :role, specialite = :specialite';

        // Préparation de la requête SQL (requête préparée PDO)
        $stmt = $this->conn->prepare($query);

        // Nettoyage des données pour éviter les attaques XSS (cross-site scripting)
        $this->nom = htmlspecialchars(strip_tags($this->nom));
        $this->email = htmlspecialchars(strip_tags($this->email));
        $this->role = htmlspecialchars(strip_tags($this->role));
        // La spécialité peut être nulle (optionnelle), on la nettoie seulement si elle existe
        $this->specialite = $this->specialite ? htmlspecialchars(strip_tags($this->specialite)) : null;
        // NE PAS nettoyer le hash du mot de passe ! Il contient des caractères spéciaux ($, /) qui doivent être préservés.

        // Liaison des paramètres nommés aux valeurs des propriétés de l'objet
        $stmt->bindParam(':nom', $this->nom);
        $stmt->bindParam(':email', $this->email);
        $stmt->bindParam(':mot_de_passe', $this->mot_de_passe);
        $stmt->bindParam(':role', $this->role);
        $stmt->bindParam(':specialite', $this->specialite);

        // Exécution de la requête : retourne true si l'insertion réussit
        if($stmt->execute()) {
            return true;
        }
        // Retourne false si l'insertion échoue
        return false;
    }

    // Méthode pour vérifier si un email existe déjà dans la base (utilisée lors de la connexion)
    public function emailExists() {
        // Requête SQL pour chercher un utilisateur par email (LIMIT 1 pour optimiser)
        $query = 'SELECT id, nom, mot_de_passe, role, specialite FROM ' . $this->table . ' WHERE email = ? LIMIT 0,1';
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison du paramètre positionnel (?) avec l'email recherché
        $stmt->bindParam(1, $this->email);
        // Exécution de la requête
        $stmt->execute();

        // Vérification : si au moins un résultat est trouvé, l'email existe
        if($stmt->rowCount() > 0) {
            // Récupération de la ligne de résultat sous forme de tableau associatif
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            // Remplissage des propriétés de l'objet avec les données de la base
            $this->id = $row['id'];
            $this->nom = $row['nom'];
            $this->mot_de_passe = $row['mot_de_passe'];
            $this->role = $row['role'];
            $this->specialite = $row['specialite'];
            // Retourne true : l'email a été trouvé
            return true;
        }
        // Retourne false : aucun utilisateur avec cet email
        return false;
    }

    // Méthode pour récupérer la liste de tous les utilisateurs (utilisée par l'admin)
    public function getAll() {
        // Requête SQL pour sélectionner tous les utilisateurs triés par nom alphabétique
        $query = 'SELECT id, nom, email, role, specialite FROM ' . $this->table . ' ORDER BY nom';
        // Préparation et exécution de la requête
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        // Retourne tous les résultats sous forme de tableau associatif
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    // Méthode pour supprimer un utilisateur par son identifiant
    public function delete() {
        // Requête SQL DELETE avec paramètre nommé pour l'identifiant
        $query = 'DELETE FROM ' . $this->table . ' WHERE id = :id';
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison du paramètre :id avec l'identifiant de l'utilisateur à supprimer
        $stmt->bindParam(':id', $this->id);
        // Exécution : retourne true si la suppression réussit
        if($stmt->execute()) {
            return true;
        }
        // Retourne false si la suppression échoue
        return false;
    }
}
