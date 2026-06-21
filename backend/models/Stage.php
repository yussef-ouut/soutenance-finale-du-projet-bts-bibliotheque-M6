<?php
/**
 * FICHIER : models/Stage.php
 * RÔLE : Modèle de données pour la gestion des stages en entreprise
 * BUT : Ce fichier contient la classe Stage qui gère les opérations de lecture et de création
 *       des stages. Il permet d'afficher les stages publics validés dans la bibliothèque,
 *       de créer un nouveau stage, de lire les stages d'un étudiant spécifique,
 *       et de lire les détails complets d'un stage avec les noms de l'étudiant et l'encadrant.
 *       Il interagit avec la table "stages" et fait des jointures avec "utilisateurs".
 */

// Inclusion du fichier de configuration de la base de données (Singleton PDO)
require_once __DIR__ . '/../config/database.php';

// Classe Stage : représente un stage en entreprise réalisé par un étudiant
class Stage {
    // Connexion PDO à la base de données
    private $conn;
    // Nom de la table MySQL utilisée par ce modèle
    private $table = 'stages';

    // Propriétés publiques correspondant aux colonnes de la table "stages"
    public $id;              // Identifiant unique du stage (clé primaire)
    public $entreprise;      // Nom de l'entreprise d'accueil
    public $ville;           // Ville où se déroule le stage
    public $duree;           // Durée du stage (ex: "2 mois", "6 semaines")
    public $description;     // Description des missions réalisées durant le stage
    public $domaine;         // Domaine d'activité du stage (ex: "Développement Web")
    public $annee;           // Année académique du stage
    public $visibilite;      // Visibilité : "public" ou "prive"
    public $id_etudiant;     // Clé étrangère vers l'étudiant qui effectue le stage
    public $id_encadrant;    // Clé étrangère vers l'encadrant assigné au stage
    public $etat;            // État du stage : "attente", "valide", "refuse"
    public $etudiant_nom;    // Nom de l'étudiant (récupéré par jointure SQL)
    public $encadrant_nom;   // Nom de l'encadrant (récupéré par jointure SQL)

    // Constructeur : initialise la connexion à la base de données via le Singleton
    public function __construct() {
        // Récupération de l'instance unique de la classe Database
        $database = Database::getInstance();
        // Stockage de la connexion PDO dans la propriété $conn
        $this->conn = $database->getConnection();
    }

    /**
     * Méthode pour lire les stages depuis la base de données.
     * @param bool $publicOnly - Si true, ne retourne que les stages publics et validés.
     *                           Si false, retourne tous les stages (vue admin/encadrant).
     * @return PDOStatement - Le résultat de la requête prêt à être parcouru
     */
    public function read($publicOnly = true) {
        // Requête SQL de base pour sélectionner tous les champs de la table stages
        $query = 'SELECT * FROM ' . $this->table;

        // Tableau de conditions WHERE dynamiques
        $conditions = [];
        if ($publicOnly) {
           // Pour la vue publique (bibliothèque) : seulement les stages validés et publics
           $conditions[] = 'visibilite = "public"';
           $conditions[] = 'etat = "valide"';
        }

        // Construction de la clause WHERE si des conditions existent
        if (!empty($conditions)) {
            $query .= ' WHERE ' . implode(' AND ', $conditions);
        }

        // Tri par date de création décroissante (les plus récents en premier)
        $query .= ' ORDER BY created_at DESC';

        // Préparation et exécution de la requête
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        // Retourne le statement PDO pour que le contrôleur puisse parcourir les résultats
        return $stmt;
    }

    // Méthode pour créer un nouveau stage dans la base de données
    public function create() {
        // Requête SQL INSERT avec paramètres nommés pour insérer un nouveau stage
        $query = 'INSERT INTO ' . $this->table . ' 
            SET entreprise = :entreprise, ville = :ville, duree = :duree, description = :description, 
                domaine = :domaine, annee = :annee, visibilite = :visibilite, id_etudiant = :id_etudiant, 
                etat = :etat, id_encadrant = :id_encadrant';

        // Préparation de la requête SQL
        $stmt = $this->conn->prepare($query);

        // Nettoyage des données d'entrée contre les attaques XSS
        $this->entreprise = htmlspecialchars(strip_tags($this->entreprise));
        $this->ville = htmlspecialchars(strip_tags($this->ville));
        $this->duree = htmlspecialchars(strip_tags($this->duree));
        $this->description = htmlspecialchars(strip_tags($this->description));
        $this->domaine = htmlspecialchars(strip_tags($this->domaine));
        // Valeur par défaut : un nouveau stage est en "attente" de validation
        $this->etat = $this->etat ?? 'attente';

        // Liaison de chaque paramètre nommé avec sa valeur nettoyée
        $stmt->bindParam(':entreprise', $this->entreprise);
        $stmt->bindParam(':ville', $this->ville);
        $stmt->bindParam(':duree', $this->duree);
        $stmt->bindParam(':description', $this->description);
        $stmt->bindParam(':domaine', $this->domaine);
        $stmt->bindParam(':annee', $this->annee);
        $stmt->bindParam(':visibilite', $this->visibilite);
        $stmt->bindParam(':id_etudiant', $this->id_etudiant);
        $stmt->bindParam(':etat', $this->etat);
        // L'encadrant peut être null : on utilise bindValue avec typage conditionnel
        $stmt->bindValue(':id_encadrant', $this->id_encadrant, $this->id_encadrant === null ? PDO::PARAM_NULL : PDO::PARAM_INT);

        // Exécution de la requête : retourne true si l'insertion réussit
        if($stmt->execute()) {
            return true;
        }
        // Retourne false si l'insertion échoue
        return false;
    }

    /**
     * Méthode pour lire les stages d'un étudiant spécifique.
     * @param int $id_etudiant - L'identifiant de l'étudiant
     * @return PDOStatement - Les stages de cet étudiant
     */
    public function readByStudent($id_etudiant) {
        // Requête SQL pour récupérer les stages d'un étudiant, triés par date décroissante
        $query = 'SELECT * FROM ' . $this->table . ' WHERE id_etudiant = :id_etudiant ORDER BY created_at DESC';
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison du paramètre :id_etudiant
        $stmt->bindParam(':id_etudiant', $id_etudiant);
        // Exécution et retour du résultat
        $stmt->execute();
        return $stmt;
    }

    /**
     * Méthode pour lire les détails complets d'un seul stage par son identifiant.
     * Effectue des jointures pour récupérer les noms de l'étudiant et de l'encadrant.
     * @return bool - true si le stage est trouvé, false sinon
     */
    public function readOne() {
        // Requête SQL avec double jointure LEFT JOIN sur la table utilisateurs
        // "u" pour l'étudiant, "enc" pour l'encadrant
        $query = 'SELECT s.*, u.nom AS etudiant_nom, enc.nom AS encadrant_nom 
                  FROM ' . $this->table . ' s
                  LEFT JOIN utilisateurs u ON s.id_etudiant = u.id
                  LEFT JOIN utilisateurs enc ON s.id_encadrant = enc.id
                  WHERE s.id = ? LIMIT 0,1';
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison du paramètre positionnel avec l'identifiant du stage
        $stmt->bindParam(1, $this->id);
        // Exécution de la requête
        $stmt->execute();

        // Récupération du résultat sous forme de tableau associatif
        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        // Si un stage a été trouvé, on remplit les propriétés de l'objet
        if($row) {
            $this->entreprise = $row['entreprise'];
            $this->ville = $row['ville'];
            $this->duree = $row['duree'];
            $this->description = $row['description'];
            $this->domaine = $row['domaine'];
            $this->annee = $row['annee'];
            $this->visibilite = $row['visibilite'];
            $this->id_etudiant = $row['id_etudiant'];
            // L'encadrant peut ne pas être assigné (null)
            $this->id_encadrant = $row['id_encadrant'] ?? null;
            // L'état par défaut est "attente" si non défini
            $this->etat = $row['etat'] ?? 'attente';
            // Les noms sont récupérés par jointure, peuvent être null
            $this->etudiant_nom = $row['etudiant_nom'] ?? null;
            $this->encadrant_nom = $row['encadrant_nom'] ?? null;
            return true;
        }
        // Retourne false si aucun stage n'est trouvé avec cet identifiant
        return false;
    }
}
