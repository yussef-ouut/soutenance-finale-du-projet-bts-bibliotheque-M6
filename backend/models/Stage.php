<?php
require_once __DIR__ . '/../config/database.php';

class Stage {
    private $conn;
    private $table = 'stages';

    public $id;
    public $entreprise;
    public $ville;
    public $duree;
    public $description;
    public $domaine;
    public $annee;
    public $visibilite;
    public $id_etudiant;
    public $id_encadrant;
    public $etat;
    public $etudiant_nom;
    public $encadrant_nom;

    public function __construct() {
        $database = Database::getInstance();
        $this->conn = $database->getConnection();
    }

    public function read($publicOnly = true) {
        $query = 'SELECT * FROM ' . $this->table;

        $conditions = [];
        if ($publicOnly) {
           // Pour la vue publique: seulement les stages validés et publics
           $conditions[] = 'visibilite = "public"';
           $conditions[] = 'etat = "valide"';
        }

        if (!empty($conditions)) {
            $query .= ' WHERE ' . implode(' AND ', $conditions);
        }

        $query .= ' ORDER BY created_at DESC';

        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        return $stmt;
    }

    public function create() {
        $query = 'INSERT INTO ' . $this->table . ' 
            SET entreprise = :entreprise, ville = :ville, duree = :duree, description = :description, 
                domaine = :domaine, annee = :annee, visibilite = :visibilite, id_etudiant = :id_etudiant, 
                etat = :etat, id_encadrant = :id_encadrant';

        $stmt = $this->conn->prepare($query);

        $this->entreprise = htmlspecialchars(strip_tags($this->entreprise));
        $this->ville = htmlspecialchars(strip_tags($this->ville));
        $this->duree = htmlspecialchars(strip_tags($this->duree));
        $this->description = htmlspecialchars(strip_tags($this->description));
        $this->domaine = htmlspecialchars(strip_tags($this->domaine));
        $this->etat = $this->etat ?? 'attente';

        $stmt->bindParam(':entreprise', $this->entreprise);
        $stmt->bindParam(':ville', $this->ville);
        $stmt->bindParam(':duree', $this->duree);
        $stmt->bindParam(':description', $this->description);
        $stmt->bindParam(':domaine', $this->domaine);
        $stmt->bindParam(':annee', $this->annee);
        $stmt->bindParam(':visibilite', $this->visibilite);
        $stmt->bindParam(':id_etudiant', $this->id_etudiant);
        $stmt->bindParam(':etat', $this->etat);
        $stmt->bindValue(':id_encadrant', $this->id_encadrant, $this->id_encadrant === null ? PDO::PARAM_NULL : PDO::PARAM_INT);

        if($stmt->execute()) {
            return true;
        }
        return false;
    }

    public function readByStudent($id_etudiant) {
        $query = 'SELECT * FROM ' . $this->table . ' WHERE id_etudiant = :id_etudiant ORDER BY created_at DESC';
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id_etudiant', $id_etudiant);
        $stmt->execute();
        return $stmt;
    }

    public function readOne() {
        $query = 'SELECT s.*, u.nom AS etudiant_nom, enc.nom AS encadrant_nom 
                  FROM ' . $this->table . ' s
                  LEFT JOIN utilisateurs u ON s.id_etudiant = u.id
                  LEFT JOIN utilisateurs enc ON s.id_encadrant = enc.id
                  WHERE s.id = ? LIMIT 0,1';
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $this->id);
        $stmt->execute();

        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        if($row) {
            $this->entreprise = $row['entreprise'];
            $this->ville = $row['ville'];
            $this->duree = $row['duree'];
            $this->description = $row['description'];
            $this->domaine = $row['domaine'];
            $this->annee = $row['annee'];
            $this->visibilite = $row['visibilite'];
            $this->id_etudiant = $row['id_etudiant'];
            $this->id_encadrant = $row['id_encadrant'] ?? null;
            $this->etat = $row['etat'] ?? 'attente';
            $this->etudiant_nom = $row['etudiant_nom'] ?? null;
            $this->encadrant_nom = $row['encadrant_nom'] ?? null;
            return true;
        }
        return false;
    }
}
