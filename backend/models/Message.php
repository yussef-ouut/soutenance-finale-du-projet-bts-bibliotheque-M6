<?php
/**
 * FICHIER : models/Message.php
 * RÔLE : Modèle de données pour la messagerie interne liée aux projets
 * BUT : Ce fichier contient la classe Message qui gère l'envoi et la lecture des messages
 *       de type "chat projet". Les messages permettent aux étudiants et encadrants de
 *       communiquer directement au sujet d'un projet spécifique. Chaque message peut
 *       optionnellement inclure un fichier joint (chemin et nom du fichier).
 *       Il interagit avec la table "messages" et fait une jointure avec "utilisateurs"
 *       pour récupérer le nom et le rôle de l'expéditeur.
 */

// Inclusion du fichier de configuration de la base de données (Singleton PDO)
require_once __DIR__ . '/../config/database.php';

// Classe Message : représente un message échangé dans le cadre d'un projet
class Message {
    // Connexion PDO à la base de données
    private $conn;
    // Nom de la table MySQL utilisée par ce modèle
    private $table = 'messages';

    // Propriétés publiques correspondant aux colonnes de la table "messages"
    public $id;                // Identifiant unique du message (clé primaire)
    public $id_expediteur;     // Clé étrangère vers l'utilisateur qui envoie le message
    public $id_destinataire;   // Clé étrangère vers l'utilisateur destinataire
    public $sujet;             // Sujet du message (par défaut "Chat Projet")
    public $contenu;           // Contenu textuel du message
    public $type_message;      // Type du message (toujours "projet" dans cette implémentation)
    public $id_projet;         // Clé étrangère vers le projet concerné par le message
    public $lu;                // Indicateur de lecture (0 = non lu, 1 = lu)
    public $date_envoi;        // Date et heure d'envoi du message (auto-générée par MySQL)
    public $chemin_fichier;    // Chemin du fichier joint sur le serveur (optionnel)
    public $nom_fichier;       // Nom original du fichier joint (optionnel)

    // Constructeur : initialise la connexion à la base de données via le Singleton
    public function __construct() {
        // Récupération de l'instance unique de la classe Database
        $database = Database::getInstance();
        // Stockage de la connexion PDO
        $this->conn = $database->getConnection();
    }

    /**
     * Méthode pour récupérer tous les messages d'un projet spécifique.
     * Les messages sont triés par date d'envoi croissante (ordre chronologique du chat).
     * Effectue une jointure pour récupérer le nom et le rôle de l'expéditeur.
     * @param int $id_projet - L'identifiant du projet
     * @return PDOStatement - Les messages du projet
     */
    public function getByProjet($id_projet) {
        // Requête SQL avec jointure LEFT JOIN pour récupérer le nom et rôle de l'expéditeur
        $query = 'SELECT m.*, u.nom as expediteur_nom, u.role as expediteur_role 
                  FROM ' . $this->table . ' m
                  LEFT JOIN utilisateurs u ON m.id_expediteur = u.id
                  WHERE m.id_projet = :id_projet
                  ORDER BY m.date_envoi ASC';
        
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison du paramètre avec typage explicite PDO::PARAM_INT
        $stmt->bindParam(':id_projet', $id_projet, PDO::PARAM_INT);
        // Exécution et retour du résultat
        $stmt->execute();
        return $stmt;
    }

    // Méthode pour créer un nouveau message dans la base de données
    public function create() {
        // Requête SQL INSERT avec paramètres nommés
        // Le type_message est fixé à "projet" directement dans la requête
        $query = 'INSERT INTO ' . $this->table . ' 
            SET id_expediteur = :id_expediteur, 
                id_destinataire = :id_destinataire, 
                sujet = :sujet, 
                contenu = :contenu, 
                type_message = "projet", 
                id_projet = :id_projet, 
                chemin_fichier = :chemin_fichier,
                nom_fichier = :nom_fichier';

        // Préparation de la requête SQL
        $stmt = $this->conn->prepare($query);

        // Nettoyage des données d'entrée contre les attaques XSS
        // Le sujet a une valeur par défaut "Chat Projet" si non fourni
        $this->sujet = htmlspecialchars(strip_tags($this->sujet ?? 'Chat Projet'));
        // Nettoyage du contenu du message
        $this->contenu = htmlspecialchars(strip_tags($this->contenu));
        // Nettoyage du chemin et du nom du fichier joint
        $this->chemin_fichier = htmlspecialchars(strip_tags($this->chemin_fichier));
        $this->nom_fichier = htmlspecialchars(strip_tags($this->nom_fichier));

        // Liaison de chaque paramètre nommé avec sa valeur nettoyée
        $stmt->bindParam(':id_expediteur', $this->id_expediteur);
        $stmt->bindParam(':id_destinataire', $this->id_destinataire);
        $stmt->bindParam(':sujet', $this->sujet);
        $stmt->bindParam(':contenu', $this->contenu);
        $stmt->bindParam(':id_projet', $this->id_projet);
        $stmt->bindParam(':chemin_fichier', $this->chemin_fichier);
        $stmt->bindParam(':nom_fichier', $this->nom_fichier);

        // Exécution de la requête et retour du résultat (true si succès, false sinon)
        return $stmt->execute();
    }
}
