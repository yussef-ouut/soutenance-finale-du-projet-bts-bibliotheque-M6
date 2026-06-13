<?php
require_once __DIR__ . '/../config/database.php';

class Project {
    private $conn;
    private $table = 'projets';

    public $id;
    public $titre;
    public $description;
    public $filiere;
    public $annee;
    public $etat;
    public $visibilite;
    public $image_url;
    public $id_etudiant;
    public $nom_etudiant;
    public $nom_encadrant;
    public $id_encadrant;
    public $avancement;

    public function __construct() {
        $database = Database::getInstance();
        $this->conn = $database->getConnection();
    }

    public function read($publicOnly = true) {
        $query = 'SELECT p.*, enc.nom as nom_encadrant FROM ' . $this->table . ' p LEFT JOIN utilisateurs enc ON p.id_encadrant = enc.id';
        
        $conditions = [];
        if ($publicOnly) {
           // Bibliothèque : uniquement les projets validés par un encadrant
           $conditions[] = 'p.visibilite = "public"';
           $conditions[] = "p.etat IN ('valide', 'termine')";
        }
        
        if (!empty($conditions)) {
            $query .= ' WHERE ' . implode(' AND ', $conditions);
        }
        
        $query .= ' ORDER BY p.created_at DESC';

        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        return $stmt;
    }

    public function readByStudent($id_etudiant) {
        $query = 'SELECT p.*, enc.nom as nom_encadrant FROM ' . $this->table . ' p LEFT JOIN utilisateurs enc ON p.id_encadrant = enc.id WHERE p.id_etudiant = :id_etudiant ORDER BY p.created_at DESC';
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id_etudiant', $id_etudiant);
        $stmt->execute();
        return $stmt;
    }

    public function create() {
        $query = 'INSERT INTO ' . $this->table . ' 
            SET titre = :titre, description = :description, filiere = :filiere, 
                annee = :annee, etat = :etat, visibilite = :visibilite, id_etudiant = :id_etudiant, id_encadrant = :id_encadrant';

        $stmt = $this->conn->prepare($query);

        
        $this->titre = htmlspecialchars(strip_tags($this->titre));
        $this->description = htmlspecialchars(strip_tags($this->description));
        
        
        $this->etat = $this->etat ?? 'en_attente';
        $this->visibilite = $this->visibilite ?? 'prive';

        $stmt->bindParam(':titre', $this->titre);
        $stmt->bindParam(':description', $this->description);
        $stmt->bindParam(':filiere', $this->filiere);
        $stmt->bindParam(':annee', $this->annee);
        $stmt->bindParam(':etat', $this->etat);
        $stmt->bindParam(':visibilite', $this->visibilite);
        $stmt->bindParam(':id_etudiant', $this->id_etudiant);
        $stmt->bindParam(':id_encadrant', $this->id_encadrant);

        try {
            if($stmt->execute()) {
                return true;
            }
            error_log("Project Create Execute Failed: " . print_r($stmt->errorInfo(), true));
        } catch (PDOException $e) {
            error_log("Project Create Exception: " . $e->getMessage());
            // Fallback si l'ENUM n'a pas encore été migré
            if (strpos($e->getMessage(), 'etat') !== false || strpos($e->getMessage(), '1265') !== false) {
                $this->etat = 'en_cours';
                $stmt->bindParam(':etat', $this->etat);
                if ($stmt->execute()) {
                    return true;
                }
            }
        }
        return false;
    }

    // Update an existing project by id
    public function update() {
        $query = 'UPDATE ' . $this->table . ' SET titre = :titre, description = :description, filiere = :filiere, annee = :annee, visibilite = :visibilite WHERE id = :id';
        $stmt = $this->conn->prepare($query);
        // Sanitize inputs
        $this->titre = htmlspecialchars(strip_tags($this->titre));
        $this->description = htmlspecialchars(strip_tags($this->description));
        $this->filiere = htmlspecialchars(strip_tags($this->filiere));
        $stmt->bindParam(':titre', $this->titre);
        $stmt->bindParam(':description', $this->description);
        $stmt->bindParam(':filiere', $this->filiere);
        $stmt->bindParam(':annee', $this->annee);
        $stmt->bindParam(':visibilite', $this->visibilite);
        $stmt->bindParam(':id', $this->id);
        try {
            if($stmt->execute()) {
                return true;
            }
            error_log('Project Update Execute Failed: ' . print_r($stmt->errorInfo(), true));
        } catch (PDOException $e) {
            error_log('Project Update Exception: ' . $e->getMessage());
        }
        return false;
    }

    // Delete a project by id
    public function delete() {
        $query = 'DELETE FROM ' . $this->table . ' WHERE id = :id';
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $this->id);
        try {
            if($stmt->execute()) {
                return true;
            }
            error_log('Project Delete Execute Failed: ' . print_r($stmt->errorInfo(), true));
        } catch (PDOException $e) {
            error_log('Project Delete Exception: ' . $e->getMessage());
        }
        return false;
    }

    public function readOne() {
        $query = 'SELECT p.*, 
                         etudiant.nom as nom_etudiant,
                         encadrant.nom as nom_encadrant
                  FROM ' . $this->table . ' p
                  LEFT JOIN utilisateurs etudiant ON p.id_etudiant = etudiant.id
                  LEFT JOIN utilisateurs encadrant ON p.id_encadrant = encadrant.id
                  WHERE p.id = ? LIMIT 0,1';

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $this->id);
        $stmt->execute();

        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        if($row) {
            $this->titre        = $row['titre'];
            $this->description  = $row['description'];
            $this->filiere      = $row['filiere'];
            $this->annee        = $row['annee'];
            $this->etat         = $row['etat'];
            $this->visibilite   = $row['visibilite'];
            $this->id_etudiant  = $row['id_etudiant'];
            $this->id_encadrant = $row['id_encadrant'] ?? null;
            $this->nom_etudiant = $row['nom_etudiant'] ?? null;
            $this->nom_encadrant = $row['nom_encadrant'] ?? null;
            $this->avancement    = $row['avancement'] ?? 0;
            return true;
        }
        return false;
    }

    public function validateForLibrary($id) {
        $query = 'UPDATE ' . $this->table . ' SET etat = "valide", visibilite = "public" WHERE id = :id';
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $id);
        return $stmt->execute();
    }

    public function reject($id) {
        $query = 'UPDATE ' . $this->table . ' SET etat = "refuse", visibilite = "prive" WHERE id = :id';
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $id);
        return $stmt->execute();
    }

    public function isPublishedInLibrary() {
        return $this->visibilite === 'public'
            && in_array($this->etat, ['valide', 'termine'], true);
    }

    public function updateAvancement($id, $pourcentage) {
        $query = 'UPDATE ' . $this->table . ' SET avancement = :avancement WHERE id = :id';
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':avancement', $pourcentage, PDO::PARAM_INT);
        $stmt->bindParam(':id', $id, PDO::PARAM_INT);
        return $stmt->execute();
    }
}
