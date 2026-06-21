<?php
/**
 * FICHIER : models/Suivi.php
 * RÔLE : Modèle de données pour le suivi de l'avancement des projets et stages
 * BUT : Ce fichier contient la classe Suivi qui permet aux étudiants de soumettre
 *       des fiches de suivi (pourcentage d'avancement + description des travaux réalisés),
 *       de consulter l'historique de leurs suivis, et aux encadrants de valider ou refuser
 *       ces fiches de suivi avec un commentaire. C'est un outil pédagogique essentiel
 *       pour le suivi de la progression des PFE et des stages.
 *       Il interagit avec la table "suivis" de la base de données MySQL.
 */

// Inclusion du fichier de configuration de la base de données (Singleton PDO)
require_once __DIR__ . '/../config/database.php';

// Classe Suivi : représente une fiche de suivi d'avancement
class Suivi {
    // Connexion PDO à la base de données
    private $conn;
    // Nom de la table MySQL utilisée par ce modèle
    private $table = 'suivis';

    // Propriétés publiques correspondant aux colonnes de la table "suivis"
    public $id;                       // Identifiant unique de la fiche de suivi (clé primaire)
    public $id_etudiant;              // Clé étrangère vers l'étudiant qui soumet le suivi
    public $id_projet;                // Clé étrangère vers le projet concerné (peut être null)
    public $id_stage;                 // Clé étrangère vers le stage concerné (peut être null)
    public $pourcentage_avancement;   // Pourcentage d'avancement déclaré par l'étudiant (0-100)
    public $description_travaux;      // Description textuelle des travaux réalisés
    public $date_suivi;               // Date de soumission du suivi (auto-générée par MySQL)
    public $commentaire_encadrant;    // Commentaire laissé par l'encadrant lors de la validation
    public $statut_validation;        // Statut de validation : "en_attente", "valide", "refuse"

    // Constructeur : initialise la connexion à la base de données via le Singleton
    public function __construct() {
        // Récupération de l'instance unique de la classe Database
        $database = Database::getInstance();
        // Stockage de la connexion PDO
        $this->conn = $database->getConnection();
    }

    // Méthode pour créer une nouvelle fiche de suivi dans la base de données
    public function create() {
        // Requête SQL INSERT avec paramètres nommés pour insérer un nouveau suivi
        $query = 'INSERT INTO ' . $this->table . ' 
            SET id_etudiant = :id_etudiant, id_projet = :id_projet, id_stage = :id_stage,
                pourcentage_avancement = :pourcentage_avancement, description_travaux = :description_travaux';

        // Préparation de la requête SQL
        $stmt = $this->conn->prepare($query);

        // Nettoyage de la description des travaux contre les attaques XSS
        $this->description_travaux = htmlspecialchars(strip_tags($this->description_travaux));

        // Liaison de chaque paramètre nommé avec sa valeur
        $stmt->bindParam(':id_etudiant', $this->id_etudiant);
        $stmt->bindParam(':id_projet', $this->id_projet);
        $stmt->bindParam(':id_stage', $this->id_stage);
        $stmt->bindParam(':pourcentage_avancement', $this->pourcentage_avancement);
        $stmt->bindParam(':description_travaux', $this->description_travaux);

        // Exécution de la requête : retourne true si l'insertion réussit
        if($stmt->execute()) {
            return true;
        }
        // Retourne false si l'insertion échoue
        return false;
    }

    /**
     * Méthode pour lire les fiches de suivi d'un étudiant spécifique.
     * @param int $studentId - L'identifiant de l'étudiant
     * @return PDOStatement - Les fiches de suivi triées par date décroissante
     */
    public function readByStudent($studentId) {
        // Requête SQL pour récupérer tous les suivis d'un étudiant, triés par date
        $query = 'SELECT * FROM ' . $this->table . ' WHERE id_etudiant = ? ORDER BY date_suivi DESC';
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison du paramètre positionnel avec l'identifiant de l'étudiant
        $stmt->bindParam(1, $studentId);
        // Exécution et retour du résultat
        $stmt->execute();
        return $stmt;
    }

    /**
     * Méthode pour valider ou refuser une fiche de suivi (réservée à l'encadrant).
     * L'encadrant peut ajouter un commentaire lors de la validation/refus.
     * @param int $suiviId - L'identifiant de la fiche de suivi
     * @param string $status - Le nouveau statut ("valide" ou "refuse")
     * @param string $comment - Le commentaire de l'encadrant
     * @return bool - true si la mise à jour réussit, false sinon
     */
    public function validate($suiviId, $status, $comment) {
        // Requête SQL UPDATE pour modifier le statut et ajouter le commentaire de l'encadrant
        $query = 'UPDATE ' . $this->table . ' 
            SET statut_validation = :status, commentaire_encadrant = :comment 
            WHERE id = :id';
        
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        
        // Nettoyage du commentaire de l'encadrant contre les attaques XSS
        $comment = htmlspecialchars(strip_tags($comment));
        
        // Liaison des paramètres nommés
        $stmt->bindParam(':status', $status);
        $stmt->bindParam(':comment', $comment);
        $stmt->bindParam(':id', $suiviId);
        
        // Exécution de la requête : retourne true si la mise à jour réussit
        if($stmt->execute()) {
            return true;
        }
        // Retourne false si la mise à jour échoue
        return false;
    }
}
