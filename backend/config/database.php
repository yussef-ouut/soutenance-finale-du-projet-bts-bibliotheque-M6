<?php
/**
 * FICHIER : database.php
 * RÔLE : Configuration et connexion à la base de données MySQL
 * BUT : Ce fichier utilise le pattern Singleton pour créer une seule connexion PDO
 *       partagée par tous les modèles de l'application. Cela évite d'ouvrir
 *       plusieurs connexions inutiles et améliore les performances.
 *       Les paramètres de connexion sont chargés depuis le fichier .env.
 */

// Classe qui gère la connexion unique à la base de données
class Database {
    // Variable statique qui stocke l'unique instance de la classe (Pattern Singleton)
    private static $instance = null;
    // Variable qui stocke l'objet de connexion PDO à MySQL
    private $conn;

    // Adresse du serveur MySQL (ex: localhost)
    private $host;
    // Nom de la base de données à utiliser
    private $db_name;
    // Nom d'utilisateur pour se connecter à MySQL
    private $username;
    // Mot de passe pour se connecter à MySQL
    private $password;

    // Constructeur privé : empêche la création d'instances depuis l'extérieur (Singleton)
    private function __construct() {
        // Charge les variables d'environnement depuis le fichier .env
        $this->loadEnv();
        
        // Récupère l'hôte depuis .env ou utilise 'localhost' par défaut
        $this->host = $_ENV['DB_HOST'] ?? 'localhost';
        // Récupère le nom de la base depuis .env ou utilise 'db_version_juin' par défaut
        $this->db_name = $_ENV['DB_NAME'] ?? 'db_version_juin';
        // Récupère le nom d'utilisateur depuis .env ou utilise 'root' par défaut
        $this->username = $_ENV['DB_USER'] ?? 'root';
        // Récupère le mot de passe depuis .env ou utilise une chaîne vide par défaut
        $this->password = $_ENV['DB_PASS'] ?? '';

        // Bloc try/catch pour gérer les erreurs de connexion
        try {
            // Crée une nouvelle connexion PDO avec les paramètres chargés
            $this->conn = new PDO(
                "mysql:host=" . $this->host . ";dbname=" . $this->db_name . ";charset=utf8mb4",
                $this->username,
                $this->password
            );
            // Active le mode d'erreur par exception pour détecter les problèmes SQL
            $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            // Configure le mode de récupération par défaut en tableau associatif
            $this->conn->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
        } catch(PDOException $e) {
            // Ne pas afficher l'erreur directement pour ne pas casser les réponses JSON
            // On relance une exception avec le message d'erreur
            throw new Exception("Connection Error: " . $e->getMessage());
        }
    }

    // Méthode statique qui retourne l'unique instance de Database (Pattern Singleton)
    // Si l'instance n'existe pas encore, elle est créée ; sinon on réutilise l'existante
    public static function getInstance() {
        // Vérifie si une instance existe déjà
        if (!self::$instance) {
            // Crée la première et unique instance de Database
            self::$instance = new Database();
        }
        // Retourne l'instance unique
        return self::$instance;
    }

    // Méthode publique qui retourne l'objet de connexion PDO
    // Les contrôleurs et modèles utilisent cette méthode pour exécuter des requêtes SQL
    public function getConnection() {
        return $this->conn;
    }

    // Méthode privée qui lit et charge le fichier .env
    // Le fichier .env contient les variables sensibles (mot de passe, clé secrète, etc.)
    private function loadEnv() {
        // Construit le chemin vers le fichier .env situé un niveau au-dessus du dossier config
        $path = __DIR__ . '/../.env';
        // Vérifie que le fichier .env existe avant de le lire
        if (file_exists($path)) {
            // Lit toutes les lignes du fichier en ignorant les lignes vides
            $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            // Parcourt chaque ligne du fichier .env
            foreach ($lines as $line) {
                // Ignore les lignes de commentaire (commençant par #)
                if (strpos(trim($line), '#') === 0) continue;
                // Vérifie que la ligne contient un signe '=' (format CLÉ=VALEUR)
                if (strpos($line, '=') !== false) {
                    // Sépare la ligne en nom de variable et valeur (max 2 parties)
                    list($name, $value) = explode('=', $line, 2);
                    // Supprime les espaces autour du nom de la variable
                    $name = trim($name);
                    // Supprime les espaces autour de la valeur
                    $value = trim($value);
                    // Stocke la variable dans le tableau global $_ENV
                    $_ENV[$name] = $value;
                    // Rend la variable accessible via la fonction getenv()
                    putenv("$name=$value");
                }
            }
        }
    }
}
