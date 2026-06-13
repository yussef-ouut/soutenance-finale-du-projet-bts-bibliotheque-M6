<?php
require_once __DIR__ . '/../config/database.php';

class Message {
    private $conn;
    private $table = 'messages';

    public $id;
    public $id_expediteur;
    public $id_destinataire;
    public $sujet;
    public $contenu;
    public $type_message;
    public $id_projet;
    public $lu;
    public $date_envoi;
    public $chemin_fichier;
    public $nom_fichier;

    public function __construct() {
        $database = Database::getInstance();
        $this->conn = $database->getConnection();
    }

    public function getByProjet($id_projet) {
        $query = 'SELECT m.*, u.nom as expediteur_nom, u.role as expediteur_role 
                  FROM ' . $this->table . ' m
                  LEFT JOIN utilisateurs u ON m.id_expediteur = u.id
                  WHERE m.id_projet = :id_projet
                  ORDER BY m.date_envoi ASC';
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id_projet', $id_projet, PDO::PARAM_INT);
        $stmt->execute();
        return $stmt;
    }

    public function create() {
        $query = 'INSERT INTO ' . $this->table . ' 
            SET id_expediteur = :id_expediteur, 
                id_destinataire = :id_destinataire, 
                sujet = :sujet, 
                contenu = :contenu, 
                type_message = "projet", 
                id_projet = :id_projet, 
                chemin_fichier = :chemin_fichier,
                nom_fichier = :nom_fichier';

        $stmt = $this->conn->prepare($query);

        $this->sujet = htmlspecialchars(strip_tags($this->sujet ?? 'Chat Projet'));
        $this->contenu = htmlspecialchars(strip_tags($this->contenu));
        $this->chemin_fichier = htmlspecialchars(strip_tags($this->chemin_fichier));
        $this->nom_fichier = htmlspecialchars(strip_tags($this->nom_fichier));

        $stmt->bindParam(':id_expediteur', $this->id_expediteur);
        $stmt->bindParam(':id_destinataire', $this->id_destinataire);
        $stmt->bindParam(':sujet', $this->sujet);
        $stmt->bindParam(':contenu', $this->contenu);
        $stmt->bindParam(':id_projet', $this->id_projet);
        $stmt->bindParam(':chemin_fichier', $this->chemin_fichier);
        $stmt->bindParam(':nom_fichier', $this->nom_fichier);

        return $stmt->execute();
    }
}
