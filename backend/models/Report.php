<?php
/**
 * FICHIER : models/Report.php
 * RÔLE : Modèle de données pour la gestion des rapports (de stage et de projet)
 * BUT : Ce fichier contient la classe Report qui gère toutes les opérations CRUD sur les rapports.
 *       Un rapport peut être lié à un projet (PFE) OU à un stage. Il permet de lire les rapports
 *       validés (bibliothèque), tous les rapports (admin), les rapports par projet/stage/étudiant,
 *       créer, supprimer, valider et refuser des rapports. Le fichier PDF du rapport est stocké
 *       sur le serveur et son chemin est enregistré dans la colonne "chemin_fichier".
 *       Il interagit avec les tables "rapports", "utilisateurs", "projets" et "stages".
 */

// Inclusion du fichier de configuration de la base de données (Singleton PDO)
require_once __DIR__ . '/../config/database.php';

// Classe Report : représente un rapport de stage ou de projet
class Report {
    // Connexion PDO à la base de données
    private $conn;
    // Nom de la table MySQL utilisée par ce modèle
    private $table = 'rapports';

    // Propriétés publiques correspondant aux colonnes de la table "rapports"
    public $id;              // Identifiant unique du rapport (clé primaire)
    public $titre;           // Titre du rapport
    public $type;            // Type du rapport : "projet" ou "stage"
    public $date_depot;      // Date de dépôt du rapport (générée automatiquement par CURDATE())
    public $statut;          // Statut : "en_attente", "valide", "non_valide"
    public $id_etudiant;     // Clé étrangère vers l'étudiant qui a déposé le rapport
    // Les clés étrangères vers projet et stage peuvent être null
    public $id_projet;       // Clé étrangère vers le projet associé (null si c'est un rapport de stage)
    public $id_stage;        // Clé étrangère vers le stage associé (null si c'est un rapport de projet)
    public $chemin_fichier;  // Chemin du fichier PDF stocké sur le serveur

    // Constructeur : initialise la connexion à la base de données via le Singleton
    public function __construct() {
        // Récupération de l'instance unique de la classe Database
        $database = Database::getInstance();
        // Stockage de la connexion PDO
        $this->conn = $database->getConnection();
    }

    /**
     * Méthode pour lire les rapports depuis la base de données.
     * Effectue des jointures multiples pour enrichir les données avec les infos
     * de l'étudiant, du projet et du stage.
     * @param bool $validatedOnly - Si true, ne retourne que les rapports validés (bibliothèque).
     * @return PDOStatement - Le résultat de la requête prêt à être parcouru
     */
    public function read($validatedOnly = true) {
        // Requête SQL complexe avec trois jointures LEFT JOIN :
        // - "u" : table utilisateurs pour le nom et la filière de l'étudiant
        // - "p" : table projets pour les infos du projet associé
        // - "s" : table stages pour les infos du stage associé
        $query = 'SELECT r.*, 
                         u.nom AS etudiant_nom, 
                         u.specialite AS student_filiere,
                         p.filiere AS projet_filiere, 
                         p.annee AS projet_annee,
                         p.description AS projet_description,
                         p.titre AS projet_titre,
                         s.annee AS stage_annee,
                         s.description AS stage_description,
                         s.entreprise AS stage_entreprise
                  FROM ' . $this->table . ' r
                  LEFT JOIN utilisateurs u ON r.id_etudiant = u.id
                  LEFT JOIN projets p ON r.id_projet = p.id
                  LEFT JOIN stages s ON r.id_stage = s.id';
        // Si on ne veut que les rapports validés (vue bibliothèque)
        if ($validatedOnly) {
           $query .= ' WHERE r.statut = "valide"';
        }
        // Tri par date de dépôt décroissante (les plus récents en premier)
        $query .= ' ORDER BY r.date_depot DESC';

        // Préparation et exécution de la requête
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        // Retourne le statement PDO
        return $stmt;
    }

    /**
     * Méthode pour lire TOUS les rapports (vue administrateur).
     * Pas de filtre sur le statut, tous les rapports sont retournés.
     * @return PDOStatement - Tous les rapports avec les infos associées
     */
    public function readAllForAdmin() {
        // Requête SQL avec jointures pour récupérer le nom/email de l'étudiant,
        // le titre du projet et le nom de l'entreprise du stage
        $query = 'SELECT r.*, 
                         u.nom AS etudiant_nom, 
                         u.email AS etudiant_email,
                         p.titre AS projet_titre,
                         s.entreprise AS stage_entreprise
                  FROM ' . $this->table . ' r
                  LEFT JOIN utilisateurs u ON r.id_etudiant = u.id
                  LEFT JOIN projets p ON r.id_projet = p.id
                  LEFT JOIN stages s ON r.id_stage = s.id
                  ORDER BY r.created_at DESC';

        // Préparation et exécution de la requête
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        // Retourne le statement PDO
        return $stmt;
    }

    /**
     * Méthode pour lire un seul rapport par son identifiant.
     * @param int $id - L'identifiant du rapport à lire
     * @return array|false - Le rapport sous forme de tableau associatif, ou false si non trouvé
     */
    public function readOne($id) {
        // Requête SQL avec jointures pour récupérer toutes les infos associées
        $query = 'SELECT r.*, 
                         u.nom AS etudiant_nom, 
                         u.email AS etudiant_email,
                         p.titre AS projet_titre,
                         s.entreprise AS stage_entreprise
                  FROM ' . $this->table . ' r
                  LEFT JOIN utilisateurs u ON r.id_etudiant = u.id
                  LEFT JOIN projets p ON r.id_projet = p.id
                  LEFT JOIN stages s ON r.id_stage = s.id
                  WHERE r.id = ? LIMIT 1';

        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison du paramètre positionnel avec l'identifiant du rapport
        $stmt->bindParam(1, $id);
        // Exécution et retour du résultat en tableau associatif
        $stmt->execute();
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    /**
     * Méthode pour lire les rapports associés à un projet spécifique.
     * @param int $id_projet - L'identifiant du projet
     * @param bool $includePending - Si true, inclut aussi les rapports en attente
     * @return PDOStatement - Les rapports du projet
     */
    public function readByProjet($id_projet, $includePending = false) {
        // Requête SQL de base filtrée par identifiant de projet
        $query = 'SELECT * FROM ' . $this->table . ' WHERE id_projet = ?';
        // Si on n'inclut pas les rapports en attente, on filtre sur le statut "valide"
        if (!$includePending) {
            $query .= ' AND statut = "valide"';
        }
        // Tri par date de dépôt décroissante
        $query .= ' ORDER BY date_depot DESC';
        // Préparation et exécution
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $id_projet);
        $stmt->execute();
        return $stmt;
    }

    /**
     * Méthode pour lire les rapports d'un étudiant spécifique.
     * @param int $id_etudiant - L'identifiant de l'étudiant
     * @return PDOStatement - Les rapports de cet étudiant avec les infos projet/stage
     */
    public function readByStudent($id_etudiant) {
        // Requête SQL avec jointures pour récupérer le titre du projet et le nom de l'entreprise
        $query = 'SELECT r.*, p.titre AS projet_titre, s.entreprise AS stage_entreprise
                  FROM ' . $this->table . ' r
                  LEFT JOIN projets p ON r.id_projet = p.id
                  LEFT JOIN stages s ON r.id_stage = s.id
                  WHERE r.id_etudiant = ?
                  ORDER BY r.created_at DESC';
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison du paramètre positionnel avec l'identifiant de l'étudiant
        $stmt->bindParam(1, $id_etudiant);
        // Exécution et retour du résultat
        $stmt->execute();
        return $stmt;
    }

    /**
     * Méthode pour lire les rapports associés à un stage spécifique.
     * @param int $id_stage - L'identifiant du stage
     * @param bool $includePending - Si true, inclut aussi les rapports en attente
     * @return PDOStatement - Les rapports du stage
     */
    public function readByStage($id_stage, $includePending = false) {
        // Requête SQL de base filtrée par identifiant de stage
        $query = 'SELECT * FROM ' . $this->table . ' WHERE id_stage = ?';
        // Si on n'inclut pas les rapports en attente, on filtre sur le statut "valide"
        if (!$includePending) {
            $query .= ' AND statut = "valide"';
        }
        // Tri par date de dépôt décroissante
        $query .= ' ORDER BY date_depot DESC';
        // Préparation et exécution
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $id_stage);
        $stmt->execute();
        return $stmt;
    }

    // Méthode pour créer un nouveau rapport dans la base de données
    public function create() {
        // Requête SQL INSERT avec paramètres nommés
        // CURDATE() génère automatiquement la date du jour pour le champ date_depot
        $query = 'INSERT INTO ' . $this->table . ' 
            SET titre = :titre, type = :type, date_depot = CURDATE(), 
                id_etudiant = :id_etudiant, id_projet = :id_projet, id_stage = :id_stage,
                chemin_fichier = :chemin_fichier, statut = :statut';

        // Préparation de la requête SQL
        $stmt = $this->conn->prepare($query);

        // Nettoyage du titre contre les attaques XSS
        $this->titre = htmlspecialchars(strip_tags($this->titre));
        // Valeur par défaut : un nouveau rapport est "en_attente" de validation
        $this->statut = $this->statut ?? 'en_attente';

        // Liaison des paramètres avec bindValue (valeur immédiate, pas référence)
        $stmt->bindValue(':titre', $this->titre);
        $stmt->bindValue(':type', $this->type);
        $stmt->bindValue(':id_etudiant', $this->id_etudiant, PDO::PARAM_INT);
        // id_projet peut être null (si le rapport est lié à un stage)
        $stmt->bindValue(':id_projet', $this->id_projet, $this->id_projet === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
        // id_stage peut être null (si le rapport est lié à un projet)
        $stmt->bindValue(':id_stage', $this->id_stage, $this->id_stage === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
        // chemin_fichier peut être null si aucun fichier n'est joint
        $stmt->bindValue(':chemin_fichier', $this->chemin_fichier, $this->chemin_fichier === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $stmt->bindValue(':statut', $this->statut);

        // Exécution de la requête : retourne true si l'insertion réussit
        if($stmt->execute()) {
            return true;
        }
        // Retourne false si l'insertion échoue
        return false;
    }

    // Méthode pour supprimer un rapport par son identifiant
    public function delete() {
        // Requête SQL DELETE avec paramètre nommé
        $query = 'DELETE FROM ' . $this->table . ' WHERE id = :id';
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison de l'identifiant du rapport à supprimer
        $stmt->bindParam(':id', $this->id);
        
        // Exécution : retourne true si la suppression réussit
        if($stmt->execute()) {
            return true;
        }
        // Retourne false si la suppression échoue
        return false;
    }

    /**
     * Méthode pour valider un rapport (changer son statut à "valide").
     * Utilisée par l'encadrant ou l'administrateur.
     * @param int $id - L'identifiant du rapport à valider
     * @return bool - Résultat de l'exécution de la requête
     */
    public function validateReport($id) {
        // Requête SQL UPDATE pour passer le statut à "valide"
        $stmt = $this->conn->prepare('UPDATE ' . $this->table . ' SET statut = "valide" WHERE id = :id');
        $stmt->bindParam(':id', $id);
        // Exécution et retour du résultat
        return $stmt->execute();
    }

    /**
     * Méthode pour refuser un rapport (changer son statut à "non_valide").
     * Utilisée par l'encadrant ou l'administrateur.
     * @param int $id - L'identifiant du rapport à refuser
     * @return bool - Résultat de l'exécution de la requête
     */
    public function rejectReport($id) {
        // Requête SQL UPDATE pour passer le statut à "non_valide"
        $stmt = $this->conn->prepare('UPDATE ' . $this->table . ' SET statut = "non_valide" WHERE id = :id');
        $stmt->bindParam(':id', $id);
        // Exécution et retour du résultat
        return $stmt->execute();
    }
}
