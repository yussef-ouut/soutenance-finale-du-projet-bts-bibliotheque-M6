<?php
/**
 * FICHIER : models/Project.php
 * RÔLE : Modèle de données pour la gestion des Projets de Fin d'Études (PFE)
 * BUT : Ce fichier contient la classe Project qui gère toutes les opérations CRUD
 *       (Créer, Lire, Mettre à jour, Supprimer) sur les projets. Il permet aussi
 *       la validation/refus des projets par les encadrants, la gestion de la visibilité
 *       (public/privé) pour la bibliothèque, et le suivi du pourcentage d'avancement.
 *       Il interagit avec la table "projets" et fait des jointures avec "utilisateurs".
 */

// Inclusion du fichier de configuration de la base de données (Singleton PDO)
require_once __DIR__ . '/../config/database.php';

// Classe Project : représente un projet de fin d'études
class Project {
    // Connexion PDO à la base de données
    private $conn;
    // Nom de la table MySQL utilisée par ce modèle
    private $table = 'projets';

    // Propriétés publiques correspondant aux colonnes de la table "projets"
    public $id;              // Identifiant unique du projet (clé primaire)
    public $titre;           // Titre du projet
    public $description;     // Description détaillée du projet
    public $filiere;         // Filière du projet (ex: "SRI", "RSR", "ID")
    public $annee;           // Année académique du projet
    public $etat;            // État du projet : "en_attente", "valide", "refuse", "termine"
    public $visibilite;      // Visibilité : "public" (visible dans la bibliothèque) ou "prive"
    public $image_url;       // URL de l'image associée au projet (optionnel)
    public $id_etudiant;     // Clé étrangère vers l'étudiant qui a créé le projet
    public $nom_etudiant;    // Nom de l'étudiant (récupéré par jointure SQL)
    public $nom_encadrant;   // Nom de l'encadrant (récupéré par jointure SQL)
    public $id_encadrant;    // Clé étrangère vers l'encadrant assigné au projet
    public $avancement;      // Pourcentage d'avancement du projet (0 à 100)

    // Constructeur : initialise la connexion à la base de données via le Singleton
    public function __construct() {
        // Récupération de l'instance unique de la classe Database
        $database = Database::getInstance();
        // Stockage de la connexion PDO
        $this->conn = $database->getConnection();
    }

    /**
     * Méthode pour lire les projets depuis la base de données.
     * @param bool $publicOnly - Si true, ne retourne que les projets publics et validés (bibliothèque).
     *                           Si false, retourne tous les projets (vue admin/encadrant).
     * @return PDOStatement - Le résultat de la requête prêt à être parcouru
     */
    public function read($publicOnly = true) {
        // Requête SQL avec jointure LEFT JOIN pour récupérer le nom de l'encadrant
        $query = 'SELECT p.*, enc.nom as nom_encadrant FROM ' . $this->table . ' p LEFT JOIN utilisateurs enc ON p.id_encadrant = enc.id';
        
        // Tableau de conditions WHERE dynamiques
        $conditions = [];
        if ($publicOnly) {
           // Bibliothèque : uniquement les projets validés par un encadrant
           $conditions[] = 'p.visibilite = "public"';
           // Seuls les projets avec état "valide" ou "termine" sont affichés
           $conditions[] = "p.etat IN ('valide', 'termine')";
        }
        
        // Construction de la clause WHERE si des conditions existent
        if (!empty($conditions)) {
            $query .= ' WHERE ' . implode(' AND ', $conditions);
        }
        
        // Tri par date de création décroissante (les plus récents en premier)
        $query .= ' ORDER BY p.created_at DESC';

        // Préparation et exécution de la requête
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        // Retourne le statement PDO (le contrôleur parcourra les résultats)
        return $stmt;
    }

    /**
     * Méthode pour lire les projets d'un étudiant spécifique.
     * @param int $id_etudiant - L'identifiant de l'étudiant
     * @return PDOStatement - Les projets de cet étudiant
     */
    public function readByStudent($id_etudiant) {
        // Requête SQL avec jointure pour récupérer le nom de l'encadrant, filtrée par étudiant
        $query = 'SELECT p.*, enc.nom as nom_encadrant FROM ' . $this->table . ' p LEFT JOIN utilisateurs enc ON p.id_encadrant = enc.id WHERE p.id_etudiant = :id_etudiant ORDER BY p.created_at DESC';
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison du paramètre :id_etudiant
        $stmt->bindParam(':id_etudiant', $id_etudiant);
        // Exécution et retour du résultat
        $stmt->execute();
        return $stmt;
    }

    // Méthode pour créer un nouveau projet dans la base de données
    public function create() {
        // Requête SQL INSERT avec paramètres nommés pour insérer un nouveau projet
        $query = 'INSERT INTO ' . $this->table . ' 
            SET titre = :titre, description = :description, filiere = :filiere, 
                annee = :annee, etat = :etat, visibilite = :visibilite, id_etudiant = :id_etudiant, id_encadrant = :id_encadrant';

        // Préparation de la requête SQL
        $stmt = $this->conn->prepare($query);

        // Nettoyage du titre et de la description contre les attaques XSS
        $this->titre = htmlspecialchars(strip_tags($this->titre));
        $this->description = htmlspecialchars(strip_tags($this->description));
        
        // Valeurs par défaut : un nouveau projet est "en_attente" et "prive"
        $this->etat = $this->etat ?? 'en_attente';
        $this->visibilite = $this->visibilite ?? 'prive';

        // Liaison de chaque paramètre nommé avec sa valeur
        $stmt->bindParam(':titre', $this->titre);
        $stmt->bindParam(':description', $this->description);
        $stmt->bindParam(':filiere', $this->filiere);
        $stmt->bindParam(':annee', $this->annee);
        $stmt->bindParam(':etat', $this->etat);
        $stmt->bindParam(':visibilite', $this->visibilite);
        $stmt->bindParam(':id_etudiant', $this->id_etudiant);
        $stmt->bindParam(':id_encadrant', $this->id_encadrant);

        // Bloc try-catch pour gérer les erreurs d'exécution
        try {
            // Tentative d'exécution de la requête
            if($stmt->execute()) {
                return true;
            }
            // Si l'exécution échoue sans exception, on enregistre l'erreur dans les logs
            error_log("Project Create Execute Failed: " . print_r($stmt->errorInfo(), true));
        } catch (PDOException $e) {
            // En cas d'exception PDO, on enregistre le message d'erreur
            error_log("Project Create Exception: " . $e->getMessage());
            // Fallback : si l'erreur vient de la valeur ENUM "etat" non migrée en base
            if (strpos($e->getMessage(), 'etat') !== false || strpos($e->getMessage(), '1265') !== false) {
                // On essaie avec la valeur "en_cours" comme état par défaut alternatif
                $this->etat = 'en_cours';
                $stmt->bindParam(':etat', $this->etat);
                // Nouvelle tentative d'exécution avec l'état corrigé
                if ($stmt->execute()) {
                    return true;
                }
            }
        }
        // Retourne false si toutes les tentatives échouent
        return false;
    }

    // Méthode pour mettre à jour un projet existant par son identifiant
    public function update() {
        // Requête SQL UPDATE pour modifier les champs du projet
        $query = 'UPDATE ' . $this->table . ' SET titre = :titre, description = :description, filiere = :filiere, annee = :annee, visibilite = :visibilite WHERE id = :id';
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Nettoyage des données d'entrée contre les attaques XSS
        $this->titre = htmlspecialchars(strip_tags($this->titre));
        $this->description = htmlspecialchars(strip_tags($this->description));
        $this->filiere = htmlspecialchars(strip_tags($this->filiere));
        // Liaison des paramètres nommés avec les nouvelles valeurs
        $stmt->bindParam(':titre', $this->titre);
        $stmt->bindParam(':description', $this->description);
        $stmt->bindParam(':filiere', $this->filiere);
        $stmt->bindParam(':annee', $this->annee);
        $stmt->bindParam(':visibilite', $this->visibilite);
        $stmt->bindParam(':id', $this->id);
        // Bloc try-catch pour gérer les erreurs
        try {
            // Tentative d'exécution de la mise à jour
            if($stmt->execute()) {
                return true;
            }
            // En cas d'échec, enregistrement dans les logs du serveur
            error_log('Project Update Execute Failed: ' . print_r($stmt->errorInfo(), true));
        } catch (PDOException $e) {
            // Enregistrement de l'exception dans les logs
            error_log('Project Update Exception: ' . $e->getMessage());
        }
        // Retourne false si la mise à jour échoue
        return false;
    }

    // Méthode pour supprimer un projet par son identifiant
    public function delete() {
        // Requête SQL DELETE pour supprimer le projet
        $query = 'DELETE FROM ' . $this->table . ' WHERE id = :id';
        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison de l'identifiant du projet à supprimer
        $stmt->bindParam(':id', $this->id);
        // Bloc try-catch pour gérer les erreurs de suppression
        try {
            // Tentative d'exécution de la suppression
            if($stmt->execute()) {
                return true;
            }
            // Enregistrement de l'erreur dans les logs en cas d'échec
            error_log('Project Delete Execute Failed: ' . print_r($stmt->errorInfo(), true));
        } catch (PDOException $e) {
            // Enregistrement de l'exception dans les logs
            error_log('Project Delete Exception: ' . $e->getMessage());
        }
        // Retourne false si la suppression échoue
        return false;
    }

    /**
     * Méthode pour lire un seul projet par son identifiant.
     * Effectue des jointures pour récupérer les noms de l'étudiant et de l'encadrant.
     * @return bool - true si le projet est trouvé, false sinon
     */
    public function readOne() {
        // Requête SQL avec double jointure LEFT JOIN sur la table utilisateurs
        // Une jointure pour l'étudiant, une autre pour l'encadrant
        $query = 'SELECT p.*, 
                         etudiant.nom as nom_etudiant,
                         encadrant.nom as nom_encadrant
                  FROM ' . $this->table . ' p
                  LEFT JOIN utilisateurs etudiant ON p.id_etudiant = etudiant.id
                  LEFT JOIN utilisateurs encadrant ON p.id_encadrant = encadrant.id
                  WHERE p.id = ? LIMIT 0,1';

        // Préparation de la requête
        $stmt = $this->conn->prepare($query);
        // Liaison du paramètre positionnel avec l'identifiant du projet
        $stmt->bindParam(1, $this->id);
        // Exécution de la requête
        $stmt->execute();

        // Récupération du résultat sous forme de tableau associatif
        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        // Si un projet a été trouvé, on remplit les propriétés de l'objet
        if($row) {
            $this->titre        = $row['titre'];
            $this->description  = $row['description'];
            $this->filiere      = $row['filiere'];
            $this->annee        = $row['annee'];
            $this->etat         = $row['etat'];
            $this->visibilite   = $row['visibilite'];
            $this->id_etudiant  = $row['id_etudiant'];
            // L'encadrant peut ne pas être assigné (null)
            $this->id_encadrant = $row['id_encadrant'] ?? null;
            // Les noms sont récupérés par jointure, peuvent être null
            $this->nom_etudiant = $row['nom_etudiant'] ?? null;
            $this->nom_encadrant = $row['nom_encadrant'] ?? null;
            // Pourcentage d'avancement, par défaut 0 si non défini
            $this->avancement    = $row['avancement'] ?? 0;
            return true;
        }
        // Retourne false si aucun projet n'est trouvé avec cet identifiant
        return false;
    }

    /**
     * Méthode pour valider un projet et le rendre visible dans la bibliothèque.
     * Change l'état à "valide" et la visibilité à "public".
     * @param int $id - L'identifiant du projet à valider
     * @return bool - Résultat de l'exécution de la requête
     */
    public function validateForLibrary($id) {
        // Requête SQL UPDATE pour passer l'état à "valide" et la visibilité à "public"
        $query = 'UPDATE ' . $this->table . ' SET etat = "valide", visibilite = "public" WHERE id = :id';
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $id);
        // Exécution et retour du résultat (true/false)
        return $stmt->execute();
    }

    /**
     * Méthode pour refuser un projet soumis par un étudiant.
     * Change l'état à "refuse" et la visibilité à "prive".
     * @param int $id - L'identifiant du projet à refuser
     * @return bool - Résultat de l'exécution de la requête
     */
    public function reject($id) {
        // Requête SQL UPDATE pour passer l'état à "refuse" et la visibilité à "prive"
        $query = 'UPDATE ' . $this->table . ' SET etat = "refuse", visibilite = "prive" WHERE id = :id';
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $id);
        // Exécution et retour du résultat
        return $stmt->execute();
    }

    /**
     * Méthode pour vérifier si un projet est publié dans la bibliothèque.
     * Un projet est publié s'il est "public" ET son état est "valide" ou "termine".
     * @return bool - true si le projet est visible dans la bibliothèque
     */
    public function isPublishedInLibrary() {
        // Vérification des deux conditions : visibilité publique ET état validé/terminé
        return $this->visibilite === 'public'
            && in_array($this->etat, ['valide', 'termine'], true);
    }

    /**
     * Méthode pour mettre à jour le pourcentage d'avancement d'un projet.
     * @param int $id - L'identifiant du projet
     * @param int $pourcentage - Le nouveau pourcentage d'avancement (0-100)
     * @return bool - Résultat de l'exécution de la requête
     */
    public function updateAvancement($id, $pourcentage) {
        // Requête SQL UPDATE pour modifier uniquement le champ avancement
        $query = 'UPDATE ' . $this->table . ' SET avancement = :avancement WHERE id = :id';
        $stmt = $this->conn->prepare($query);
        // Liaison avec typage explicite PDO::PARAM_INT pour les entiers
        $stmt->bindParam(':avancement', $pourcentage, PDO::PARAM_INT);
        $stmt->bindParam(':id', $id, PDO::PARAM_INT);
        // Exécution et retour du résultat
        return $stmt->execute();
    }
}
