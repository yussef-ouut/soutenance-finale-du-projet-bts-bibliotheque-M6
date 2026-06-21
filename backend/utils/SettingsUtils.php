<?php
/**
 * FICHIER : SettingsUtils.php
 * RÔLE : Utilitaire pour la lecture des paramètres de l'application
 * BUT : Ce fichier permet de récupérer les valeurs de configuration dynamiques
 *       stockées dans la table 'settings' de la base de données.
 *       Ces paramètres incluent : le nom de la plateforme, l'année scolaire,
 *       le mode maintenance, etc. Si la table n'existe pas, elle est créée
 *       automatiquement lors du premier appel.
 */

// Inclusion de la classe Database pour accéder à la base de données
require_once __DIR__ . '/../config/database.php';

// Classe utilitaire pour lire les paramètres depuis la base de données
class SettingsUtils {

    /**
     * Récupère la valeur d'un paramètre par sa clé depuis la table 'settings'
     * @param string $cle - Le nom du paramètre à récupérer (ex: 'nom_plateforme')
     * @param mixed $default - La valeur par défaut si le paramètre n'existe pas
     * @return string|null - La valeur du paramètre ou la valeur par défaut
     */
    public static function getVal($cle, $default = null) {
        // Bloc try/catch pour gérer les erreurs de base de données
        try {
            // Récupère la connexion PDO via le Singleton Database
            $db = Database::getInstance()->getConnection();
            
            // Crée la table 'settings' si elle n'existe pas encore
            // Cela évite une erreur SQL lors du premier lancement de l'application
            $db->exec("
                CREATE TABLE IF NOT EXISTS settings (
                    cle VARCHAR(100) PRIMARY KEY,
                    valeur TEXT NOT NULL
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
            ");
            
            // Prépare une requête SQL sécurisée pour récupérer la valeur du paramètre
            $stmt = $db->prepare("SELECT valeur FROM settings WHERE cle = ?");
            // Exécute la requête avec la clé fournie en paramètre
            $stmt->execute([$cle]);
            // Récupère le résultat sous forme de tableau associatif
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            // Retourne la valeur trouvée ou la valeur par défaut si le paramètre n'existe pas
            return $row ? $row['valeur'] : $default;
        } catch (Exception $e) {
            // En cas d'erreur (ex: BDD inaccessible), retourne la valeur par défaut
            return $default;
        }
    }
}
