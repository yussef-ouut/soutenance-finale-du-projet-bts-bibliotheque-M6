<?php
/**
 * FICHIER : models/Notification.php
 * RÔLE : Modèle de données pour la gestion des notifications en temps réel
 * BUT : Ce fichier contient la classe Notification qui gère l'envoi, la lecture et
 *       le marquage des notifications aux utilisateurs. Les notifications informent
 *       les utilisateurs des événements importants : validation de projet, nouveau rapport,
 *       message d'un encadrant, etc. Il inclut des méthodes statiques utilitaires
 *       pour envoyer facilement des notifications à un utilisateur ou à tous les admins.
 *       Il interagit avec la table "notifications" et "utilisateurs" de la base MySQL.
 */

// Inclusion du fichier de configuration de la base de données (Singleton PDO)
require_once __DIR__ . '/../config/database.php';

// Classe Notification : représente une notification envoyée à un utilisateur
class Notification {
    // Connexion PDO à la base de données
    private $conn;
    // Nom de la table MySQL utilisée par ce modèle
    private $table = 'notifications';

    // Propriétés publiques correspondant aux colonnes de la table "notifications"
    public $id;          // Identifiant unique de la notification (clé primaire)
    public $id_user;     // Clé étrangère vers l'utilisateur destinataire
    public $message;     // Contenu textuel de la notification
    public $type;        // Type de notification : "info", "success", "warning", "error"
    public $read_at;     // Date/heure de lecture (null si non lue encore)
    public $created_at;  // Date/heure de création de la notification

    // Constructeur : initialise la connexion à la base de données via le Singleton
    public function __construct() {
        // Récupération de l'instance unique de la classe Database
        $database = Database::getInstance();
        // Stockage de la connexion PDO
        $this->conn = $database->getConnection();
    }

    /**
     * Méthode pour récupérer les notifications d'un utilisateur spécifique.
     * Retourne les 50 dernières notifications triées par date décroissante.
     * @param int $userId - L'identifiant de l'utilisateur
     * @return PDOStatement - Les notifications de cet utilisateur
     */
    public function getByUser($userId) {
        // Requête SQL pour récupérer les 50 dernières notifications d'un utilisateur
        $query = 'SELECT * FROM ' . $this->table . ' 
                  WHERE id_user = :id_user 
                  ORDER BY created_at DESC 
                  LIMIT 50';
        
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison du paramètre avec typage explicite PDO::PARAM_INT
        $stmt->bindParam(':id_user', $userId, PDO::PARAM_INT);
        // Exécution et retour du résultat
        $stmt->execute();
        return $stmt;
    }

    /**
     * Méthode pour compter le nombre de notifications non lues d'un utilisateur.
     * Une notification est "non lue" si son champ read_at est NULL.
     * @param int $userId - L'identifiant de l'utilisateur
     * @return int - Le nombre de notifications non lues
     */
    public function getUnreadCount($userId) {
        // Requête SQL COUNT pour compter les notifications où read_at est NULL
        $query = 'SELECT COUNT(*) as unread FROM ' . $this->table . ' 
                  WHERE id_user = :id_user AND read_at IS NULL';
        
        // Préparation et exécution de la requête
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id_user', $userId, PDO::PARAM_INT);
        $stmt->execute();
        // Récupération du résultat sous forme de tableau associatif
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        // Retourne le nombre de notifications non lues (converti en entier, défaut 0)
        return (int)($row['unread'] ?? 0);
    }

    // Méthode pour créer une nouvelle notification dans la base de données
    public function create() {
        // Requête SQL INSERT avec paramètres nommés
        $query = 'INSERT INTO ' . $this->table . ' 
                  SET id_user = :id_user, message = :message, type = :type';

        // Préparation de la requête SQL
        $stmt = $this->conn->prepare($query);

        // Nettoyage du message pour supprimer les balises HTML (sécurité)
        $this->message = strip_tags($this->message);
        // Type par défaut : "info" si non spécifié
        $this->type = $this->type ?? 'info';

        // Liaison des paramètres nommés avec leurs valeurs
        $stmt->bindParam(':id_user', $this->id_user, PDO::PARAM_INT);
        $stmt->bindParam(':message', $this->message);
        $stmt->bindParam(':type', $this->type);

        // Exécution et retour du résultat (true si succès, false sinon)
        return $stmt->execute();
    }

    /**
     * Méthode statique utilitaire : envoyer une notification à un utilisateur en un seul appel.
     * Crée automatiquement un objet Notification et appelle la méthode create().
     * @param int $userId - L'identifiant du destinataire
     * @param string $message - Le contenu de la notification
     * @param string $type - Le type de notification (par défaut "info")
     */
    public static function sendTo($userId, $message, $type = 'info') {
        try {
            // Création d'une nouvelle instance de la classe Notification
            $n = new self();
            // Assignation de l'identifiant du destinataire (converti en entier)
            $n->id_user = (int)$userId;
            // Assignation du message
            $n->message = $message;
            // Assignation du type
            $n->type = $type;
            // Appel de la méthode create() pour insérer en base
            $n->create();
        } catch (\Exception $e) {
            // En cas d'erreur, on enregistre dans les logs du serveur (ne bloque pas l'exécution)
            error_log('Notification::sendTo error: ' . $e->getMessage());
        }
    }

    /**
     * Méthode statique utilitaire : envoyer une notification à TOUS les administrateurs.
     * Récupère la liste des admins depuis la base, puis envoie une notification à chacun.
     * @param string $message - Le contenu de la notification
     * @param string $type - Le type de notification (par défaut "info")
     */
    public static function notifyAllAdmins($message, $type = 'info') {
        try {
            // Connexion directe à la base via le Singleton (méthode statique, pas de $this)
            $db = Database::getInstance()->getConnection();
            // Requête pour récupérer tous les utilisateurs avec le rôle "administrateur"
            $stmt = $db->query("SELECT id FROM utilisateurs WHERE role = 'administrateur'");
            // Récupération de tous les identifiants des administrateurs
            $admins = $stmt->fetchAll(\PDO::FETCH_ASSOC);
            // Boucle : envoi d'une notification à chaque administrateur
            foreach ($admins as $admin) {
                self::sendTo($admin['id'], $message, $type);
            }
        } catch (\Exception $e) {
            // En cas d'erreur, on enregistre dans les logs du serveur
            error_log('Notification::notifyAllAdmins error: ' . $e->getMessage());
        }
    }

    /**
     * Méthode pour marquer une ou toutes les notifications comme lues.
     * Si un notificationId est fourni, seule cette notification est marquée.
     * Sinon, TOUTES les notifications non lues de l'utilisateur sont marquées.
     * @param int $userId - L'identifiant de l'utilisateur
     * @param int|null $notificationId - L'identifiant de la notification (optionnel)
     * @return bool - Résultat de l'exécution de la requête
     */
    public function markAsRead($userId, $notificationId = null) {
        // Si un identifiant de notification spécifique est fourni
        if ($notificationId) {
            // Requête SQL pour marquer UNE notification comme lue avec CURRENT_TIMESTAMP
            $query = 'UPDATE ' . $this->table . ' 
                      SET read_at = CURRENT_TIMESTAMP 
                      WHERE id_user = :id_user AND id = :id';
            $stmt = $this->conn->prepare($query);
            // Liaison de l'identifiant de la notification
            $stmt->bindParam(':id', $notificationId, PDO::PARAM_INT);
        } else {
            // Sinon, on marque TOUTES les notifications non lues de l'utilisateur
            $query = 'UPDATE ' . $this->table . ' 
                      SET read_at = CURRENT_TIMESTAMP 
                      WHERE id_user = :id_user AND read_at IS NULL';
            $stmt = $this->conn->prepare($query);
        }
        // Liaison de l'identifiant de l'utilisateur (commun aux deux cas)
        $stmt->bindParam(':id_user', $userId, PDO::PARAM_INT);
        // Exécution et retour du résultat
        return $stmt->execute();
    }
}
