<?php
/**
 * FICHIER : AuthController.php
 * RÔLE : Contrôleur d'authentification - gère l'inscription et la connexion des utilisateurs
 * BUT : Ce fichier traite les requêtes d'inscription (register) et de connexion (login).
 *       Il vérifie les données reçues, crée les comptes, vérifie les mots de passe,
 *       et génère des tokens JWT pour authentifier les utilisateurs connectés.
 *       Il gère aussi les paramètres d'inscription et le mode maintenance.
 */

// Inclusion du modèle User pour interagir avec la table 'utilisateurs' en base de données
require_once __DIR__ . '/../models/User.php';
// Inclusion de la classe utilitaire de sécurité (hashage, vérification mot de passe, réponses JSON)
require_once __DIR__ . '/../utils/Security.php';
// Inclusion de la classe utilitaire JWT pour générer et valider les tokens d'authentification
require_once __DIR__ . '/../utils/JwtUtils.php'; // We will create this next

// Classe contrôleur qui gère l'authentification (inscription + connexion)
class AuthController {

    /**
     * Méthode d'inscription d'un nouvel utilisateur
     * Accessible via POST /api/auth/register
     */
    public function register() {
        // Charger les paramètres de la plateforme (autoriser_inscriptions, etc.)
        require_once __DIR__ . '/../utils/SettingsUtils.php';
        
        // Variable pour savoir si c'est un administrateur qui crée le compte
        $isAdminCreating = false;
        // Récupérer le token JWT de la requête (s'il existe)
        $jwt = JwtUtils::getAuthToken();
        // Si un token est présent, vérifier s'il appartient à un admin
        if ($jwt) {
            // Valider le token et récupérer les données utilisateur
            $userData = JwtUtils::validate($jwt);
            // Vérifier si l'utilisateur est admin, administrateur ou développeur
            if ($userData && in_array(strtolower($userData->data->role ?? ''), ['admin', 'administrateur', 'developper'])) {
                // Marquer que c'est un admin qui crée le compte (pas de restriction d'inscription)
                $isAdminCreating = true;
            }
        }
        
        // Si ce n'est PAS un admin ET que les inscriptions publiques sont désactivées dans les paramètres
        if (!$isAdminCreating && SettingsUtils::getVal('autoriser_inscriptions') === 'Non') {
            // Renvoyer un message d'erreur 403 (Interdit) car les inscriptions sont fermées
            Security::jsonResponse(['message' => 'Les inscriptions publiques sont actuellement désactivées par l\'administrateur.'], 403);
            return;
        }

        // Lire les données JSON envoyées dans le corps de la requête HTTP (nom, email, password)
        $data = json_decode(file_get_contents("php://input"));

        // Vérifier que les champs obligatoires sont remplis (nom, email, mot de passe)
        if(!empty($data->nom) && !empty($data->email) && !empty($data->password)) {
            // Créer une nouvelle instance du modèle User
            $user = new User();
            // Assigner le nom nettoyé (trim supprime les espaces inutiles)
            $user->nom = trim($data->nom);
            // Assigner l'email nettoyé
            $user->email = trim($data->email);
            // Hasher le mot de passe avec bcrypt avant de le stocker en base (sécurité)
            $user->mot_de_passe = Security::hashPassword(trim($data->password));
            // Définir le rôle : par défaut 'etudiant' si non spécifié
            $user->role = $data->role ?? 'etudiant'; // Default to student
            // Assigner la spécialité si elle est fournie, sinon null
            $user->specialite = isset($data->specialite) ? trim($data->specialite) : null;

            try {
                // Vérifier si un compte avec cet email existe déjà en base de données
                if($user->emailExists()) {
                    // Si l'email est déjà utilisé, renvoyer une erreur 400
                    Security::jsonResponse(['message' => 'Cet email est déjà utilisé.'], 400);
                    return;
                }

                // Tenter de créer l'utilisateur en base de données
                if($user->create()) {
                    // Auto-login : récupérer les détails de l'utilisateur créé (notamment son ID)
                    $user->emailExists(); 
                    
                    // Préparer le payload (contenu) du token JWT
                    $payload = [
                        'iss' => $_ENV['APP_URL'] ?? 'http://localhost', // Émetteur du token (URL de l'application)
                        'iat' => time(),                                 // Date de création du token (timestamp actuel)
                        'exp' => time() + (60*60*24),                    // Date d'expiration : 24 heures après la création
                        'data' => [                                      // Données de l'utilisateur embarquées dans le token
                            'id' => $user->id,                           // ID unique de l'utilisateur
                            'nom' => $user->nom,                         // Nom de l'utilisateur
                            'email' => $user->email,                     // Email de l'utilisateur
                            'role' => $user->role,                       // Rôle (etudiant, encadrant, administrateur)
                            'specialite' => $user->specialite            // Spécialité (filière)
                        ]
                    ];

                    // Générer le token JWT à partir du payload
                    $jwt = JwtUtils::generate($payload);

                    // Renvoyer la réponse de succès avec le token et les infos utilisateur
                    Security::jsonResponse([
                        'message' => 'Compte créé avec succès !',
                        'token' => $jwt,               // Token JWT pour les futures requêtes authentifiées
                        'user' => [                     // Infos utilisateur pour le frontend React
                            'id' => $user->id,
                            'nom' => $user->nom,
                            'role' => $user->role
                        ]
                    ]);
                } else {
                    // Si la création échoue, renvoyer une erreur 503 (Service indisponible)
                    Security::jsonResponse(['message' => 'Erreur lors de la création de l\'utilisateur.'], 503);
                }
            } catch (PDOException $e) {
                // Capturer les erreurs de base de données (connexion, contraintes SQL, etc.)
                Security::jsonResponse(['message' => 'Erreur de base de données : ' . $e->getMessage()], 500);
            } catch (Exception $e) {
                // Capturer toute autre erreur système inattendue
                Security::jsonResponse(['message' => 'Erreur système : ' . $e->getMessage()], 500);
            }
        } else {
            // Si des champs obligatoires manquent, renvoyer une erreur 400 (Requête invalide)
            Security::jsonResponse(['message' => 'Données incomplètes (nom, email, mot de passe requis).'], 400);
        }
    }

    /**
     * Méthode de connexion d'un utilisateur existant
     * Accessible via POST /api/auth/login
     */
    public function login() {
        // Lire les données JSON de la requête (email et mot de passe)
        $data = json_decode(file_get_contents("php://input"));

        // Vérifier que l'email et le mot de passe sont fournis
        if(!empty($data->email) && !empty($data->password)) {
            // Créer une instance du modèle User pour la recherche
            $user = new User();
            // Assigner l'email nettoyé pour la recherche en base
            $user->email = trim($data->email);

            // Vérifier si un utilisateur avec cet email existe en base de données
            if($user->emailExists()) {
                // Vérifier si le mot de passe saisi correspond au hash stocké en base
                $verification = Security::verifyPassword(trim($data->password), $user->mot_de_passe);
                
                // DÉBOGAGE : Journaliser les tentatives de connexion (à supprimer en production)
                error_log("Login Attempt: " . $data->email);
                error_log("Input Password: " . $data->password);
                error_log("Stored Hash: " . $user->mot_de_passe);
                error_log("Verification Result: " . ($verification ? 'TRUE' : 'FALSE'));

                // Si le mot de passe est correct
                if($verification) {
                    // Charger les paramètres pour vérifier le mode maintenance
                    require_once __DIR__ . '/../utils/SettingsUtils.php';
                    // Vérifier si l'utilisateur est administrateur
                    $isAdmin = in_array(strtolower($user->role), ['admin', 'administrateur', 'developper']);
                    // Si le mode maintenance est actif ET que l'utilisateur n'est PAS admin
                    if (!$isAdmin && SettingsUtils::getVal('mode_maintenance') === 'Oui') {
                        // Bloquer la connexion avec un message spécial de maintenance
                        Security::jsonResponse(['message' => 'MAINTENANCE_ACTIVE'], 503);
                        return;
                    }

                    // Préparer le payload du token JWT avec les infos de l'utilisateur connecté
                    $payload = [
                        'iss' => $_ENV['APP_URL'] ?? 'http://localhost', // Émetteur du token
                        'iat' => time(),                                 // Date de création
                        'exp' => time() + (60*60*24),                    // Expiration dans 24 heures
                        'data' => [                                      // Données utilisateur
                            'id' => $user->id,                           // ID de l'utilisateur
                            'nom' => $user->nom,                         // Nom complet
                            'email' => $user->email,                     // Adresse email
                            'role' => $user->role,                       // Rôle dans la plateforme
                            'specialite' => $user->specialite            // Spécialité/filière
                        ]
                    ];

                // Générer le token JWT pour cette session
                $jwt = JwtUtils::generate($payload);

                // Renvoyer la réponse de succès avec le token et les données utilisateur
                Security::jsonResponse([
                    'message' => 'Connexion réussie',
                    'token' => $jwt,               // Token à stocker côté frontend pour les requêtes futures
                    'user' => [                     // Infos de l'utilisateur pour l'affichage
                        'id' => $user->id,
                        'nom' => $user->nom,
                        'role' => $user->role
                    ]
                ]);
            } else {
                // Si le mot de passe est incorrect, renvoyer une erreur 401
                Security::jsonResponse(['message' => 'Email ou mot de passe incorrect.'], 401);
            }
        } else {
            // Si aucun utilisateur trouvé avec cet email, renvoyer la même erreur (sécurité)
            Security::jsonResponse(['message' => 'Email ou mot de passe incorrect.'], 401);
        }
        } else {
            // Si l'email ou le mot de passe manque dans la requête
            Security::jsonResponse(['message' => 'Données incomplètes.'], 400);
        }
    }
}
