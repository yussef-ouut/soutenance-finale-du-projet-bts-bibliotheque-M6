<?php
require_once __DIR__ . '/../config/database.php';

class Report {
    private $conn;
    private $table = 'rapports';

    public $id;
    public $titre;
    public $type;
    public $date_depot;
    public $statut;
    public $id_etudiant;
    // Foreign keys can be null
    public $id_projet;
    public $id_stage;
    public $chemin_fichier;

    public function __construct() {
        $database = Database::getInstance();
        $this->conn = $database->getConnection();
    }

    public function read($validatedOnly = true) {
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
        if ($validatedOnly) {
           $query .= ' WHERE r.statut = "valide"';
        }
        $query .= ' ORDER BY r.date_depot DESC';

        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        return $stmt;
    }

    public function readAllForAdmin() {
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

        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        return $stmt;
    }

    public function readOne($id) {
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

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $id);
        $stmt->execute();
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function readByProjet($id_projet, $includePending = false) {
        $query = 'SELECT * FROM ' . $this->table . ' WHERE id_projet = ?';
        if (!$includePending) {
            $query .= ' AND statut = "valide"';
        }
        $query .= ' ORDER BY date_depot DESC';
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $id_projet);
        $stmt->execute();
        return $stmt;
    }

    public function readByStudent($id_etudiant) {
        $query = 'SELECT r.*, p.titre AS projet_titre, s.entreprise AS stage_entreprise
                  FROM ' . $this->table . ' r
                  LEFT JOIN projets p ON r.id_projet = p.id
                  LEFT JOIN stages s ON r.id_stage = s.id
                  WHERE r.id_etudiant = ?
                  ORDER BY r.created_at DESC';
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $id_etudiant);
        $stmt->execute();
        return $stmt;
    }

    public function readByStage($id_stage, $includePending = false) {
        $query = 'SELECT * FROM ' . $this->table . ' WHERE id_stage = ?';
        if (!$includePending) {
            $query .= ' AND statut = "valide"';
        }
        $query .= ' ORDER BY date_depot DESC';
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $id_stage);
        $stmt->execute();
        return $stmt;
    }

    public function create() {
        $query = 'INSERT INTO ' . $this->table . ' 
            SET titre = :titre, type = :type, date_depot = CURDATE(), 
                id_etudiant = :id_etudiant, id_projet = :id_projet, id_stage = :id_stage,
                chemin_fichier = :chemin_fichier, statut = :statut';

        $stmt = $this->conn->prepare($query);

        $this->titre = htmlspecialchars(strip_tags($this->titre));
        $this->statut = $this->statut ?? 'en_attente';

        $stmt->bindValue(':titre', $this->titre);
        $stmt->bindValue(':type', $this->type);
        $stmt->bindValue(':id_etudiant', $this->id_etudiant, PDO::PARAM_INT);
        $stmt->bindValue(':id_projet', $this->id_projet, $this->id_projet === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
        $stmt->bindValue(':id_stage', $this->id_stage, $this->id_stage === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
        $stmt->bindValue(':chemin_fichier', $this->chemin_fichier, $this->chemin_fichier === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $stmt->bindValue(':statut', $this->statut);

        if($stmt->execute()) {
            return true;
        }
        return false;
    }

    public function delete() {
        $query = 'DELETE FROM ' . $this->table . ' WHERE id = :id';
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $this->id);
        
        if($stmt->execute()) {
            return true;
        }
        return false;
    }

    public function validateReport($id) {
        $stmt = $this->conn->prepare('UPDATE ' . $this->table . ' SET statut = "valide" WHERE id = :id');
        $stmt->bindParam(':id', $id);
        return $stmt->execute();
    }

    public function rejectReport($id) {
        $stmt = $this->conn->prepare('UPDATE ' . $this->table . ' SET statut = "non_valide" WHERE id = :id');
        $stmt->bindParam(':id', $id);
        return $stmt->execute();
    }
}
