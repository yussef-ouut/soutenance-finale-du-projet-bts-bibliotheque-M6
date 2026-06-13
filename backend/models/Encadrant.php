<?php
require_once __DIR__ . '/../config/database.php';

class Encadrant {
    private $conn;
    private $table = 'utilisateurs';

    public function __construct() {
        $database = Database::getInstance();
        $this->conn = $database->getConnection();
    }

    public function getBySpecialite($specialite) {
        $query = 'SELECT id, nom, email, specialite FROM ' . $this->table . ' WHERE role = :role AND specialite = :specialite ORDER BY nom';
        $stmt = $this->conn->prepare($query);
        $stmt->bindValue(':role', 'encadrant');
        $stmt->bindValue(':specialite', $specialite);
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function getAll() {
        $query = 'SELECT id, nom, email, specialite FROM ' . $this->table . ' WHERE role = :role ORDER BY specialite, nom';
        $stmt = $this->conn->prepare($query);
        $stmt->bindValue(':role', 'encadrant');
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}
