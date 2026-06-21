<?php
/**
 * FICHIER : index.php (Point d'entrée principal de l'API)
 * RÔLE : Routeur central de l'API REST - reçoit toutes les requêtes HTTP
 * BUT : Ce fichier est le point d'entrée unique de l'API. Toutes les requêtes
 *       passent par ici grâce au fichier .htaccess. Il analyse l'URL pour
 *       déterminer quelle ressource est demandée (projets, stages, auth, etc.)
 *       et redirige vers le contrôleur approprié. Il gère aussi le mode
 *       maintenance, le chargement automatique des classes et les erreurs globales.
 */

// Journalise l'en-tête Authorization reçu pour le débogage
error_log('SERVER HTTP_AUTHORIZATION: ' . ($_SERVER['HTTP_AUTHORIZATION'] ?? 'not set'));

// Désactive l'affichage des erreurs PHP en HTML pour ne pas casser les réponses JSON
ini_set('display_errors', 0);
// Active la journalisation des erreurs dans le fichier de log PHP
ini_set('log_errors', 1);
// Active le rapport de toutes les erreurs pour le débogage
error_reporting(E_ALL);

// Définit le type de contenu par défaut de toutes les réponses en JSON UTF-8
header('Content-Type: application/json; charset=utf-8');

// Bloc try/catch global pour capturer toutes les exceptions non gérées
try {
    // Charge la configuration CORS pour autoriser les requêtes cross-origin
    require_once __DIR__ . '/../config/cors.php';
    // Charge la classe utilitaire de sécurité (nettoyage, réponses JSON)
    require_once __DIR__ . '/../utils/Security.php';
    // Charge la classe utilitaire JWT pour l'authentification par token
    require_once __DIR__ . '/../utils/JwtUtils.php';
    // Charge la classe de connexion à la base de données (Singleton)
    require_once __DIR__ . '/../config/database.php';
    
    // Chargement manuel du fichier .env si la clé JWT_SECRET n'est pas encore définie
    // Cela peut arriver si Database n'a pas encore été instancié
    if (empty($_ENV['JWT_SECRET'])) {
        // Construit le chemin vers le fichier .env
        $envPath = __DIR__ . '/../.env';
        // Vérifie que le fichier .env existe
        if (file_exists($envPath)) {
            // Lit toutes les lignes du fichier .env
            $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            // Parcourt chaque ligne pour extraire les variables
            foreach ($lines as $line) {
                // Ignore les lignes de commentaire (commençant par #)
                if (strpos(trim($line), '#') === 0) continue;
                // Vérifie que la ligne contient un '=' (format CLÉ=VALEUR)
                if (strpos($line, '=') !== false) {
                    // Sépare le nom de la variable et sa valeur
                    list($name, $value) = explode('=', $line, 2);
                    // Nettoie le nom et la valeur des espaces superflus
                    $name = trim($name);
                    $value = trim($value);
                    // Stocke la variable dans le tableau global $_ENV
                    $_ENV[$name] = $value;
                    // Rend la variable accessible via getenv()
                    putenv("$name=$value");
                }
            }
        }
    }

    // Autoloading simple des classes (sans Composer)
    // Enregistre une fonction qui charge automatiquement les fichiers de classe
    spl_autoload_register(function ($class_name) {
        // Liste des dossiers où chercher les fichiers de classe
        $dirs = [
            __DIR__ . '/../controllers/',   // Dossier des contrôleurs
            __DIR__ . '/../models/',        // Dossier des modèles
            __DIR__ . '/../services/',      // Dossier des services
            __DIR__ . '/../middleware/',     // Dossier des middlewares
            __DIR__ . '/../utils/'          // Dossier des utilitaires
        ];
        // Parcourt chaque dossier pour trouver le fichier de la classe
        foreach ($dirs as $dir) {
            // Construit le chemin complet du fichier (NomClasse.php)
            $file = $dir . $class_name . '.php';
            // Si le fichier existe, on l'inclut et on arrête la recherche
            if (file_exists($file)) {
                require_once $file;
                return;
            }
        }
    });

    // Applique les en-têtes CORS sur la requête en cours
    handleCors();

    // Récupère la méthode HTTP de la requête (GET, POST, PUT, DELETE)
    $method = $_SERVER['REQUEST_METHOD'];
    // Extrait le chemin de l'URL sans les paramètres de requête (?key=value)
    $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    
    // Découpe l'URL en segments pour analyser la route
    // Ex: "/php/backend/api/projets/mine" → ["php", "backend", "api", "projets", "mine"]
    $uri_parts = explode('/', trim($uri, '/'));
    // Cherche la position du segment 'api' dans l'URL
    // Cela permet de supporter l'API dans des sous-dossiers (ex: WAMP, XAMPP)
    $api_index = array_search('api', $uri_parts);

    // Si 'api' est trouvé dans l'URL, on traite la requête API
    if ($api_index !== false) {
        // Extrait la ressource demandée (ex: 'projets', 'auth', 'stages')
        $resource = $uri_parts[$api_index + 1] ?? '';
        // Extrait l'action demandée (ex: 'login', 'mine', 'validate')
        $action = $uri_parts[$api_index + 2] ?? '';
        // Extrait l'identifiant optionnel (ex: l'ID d'un projet)
        $id = $uri_parts[$api_index + 3] ?? null;

        // Journalise la route API pour le débogage
        error_log("API Route: Resource=$resource, Action=$action, ID=$id, Method=$method");

        /* ============================================================
         * INTERCEPTEUR DE MODE MAINTENANCE
         * Vérifie si l'application est en mode maintenance avant
         * de traiter la requête. Seuls les admins peuvent continuer.
         * ============================================================ */
        require_once __DIR__ . '/../utils/SettingsUtils.php';
        // Vérifie si le mode maintenance est activé dans les paramètres
        if (SettingsUtils::getVal('mode_maintenance') === 'Oui') {
            // Les routes d'authentification et de paramètres restent accessibles
            $isAuthOrSettingsAction = ($resource === 'auth') || ($resource === 'admin' && $action === 'settings');
            // Si la route n'est pas une exception, on vérifie les permissions
            if (!$isAuthOrSettingsAction) {
                // Récupère le token JWT de l'utilisateur
                $jwt = JwtUtils::getAuthToken();
                // Valide le token pour obtenir les données utilisateur
                $userData = JwtUtils::validate($jwt);
                // Extrait le rôle de l'utilisateur
                $role = $userData->data->role ?? '';
                // Vérifie si l'utilisateur est un administrateur ou développeur
                $isAdmin = in_array(strtolower($role), ['admin', 'administrateur', 'developper']);
                // Si l'utilisateur n'est pas admin, on bloque l'accès
                if (!$isAdmin) {
                    // Renvoie une erreur 503 (Service indisponible)
                    header("HTTP/1.1 503 Service Unavailable");
                    // Renvoie un message JSON indiquant la maintenance
                    echo json_encode([
                        'error' => true,
                        'maintenance' => true,
                        'message' => 'MAINTENANCE_ACTIVE'
                    ]);
                    exit;
                }
            }
        }

        /* ============================================================
         * ROUTAGE PRINCIPAL DE L'API
         * Chaque bloc 'elseif' correspond à une ressource de l'API
         * et redirige vers le contrôleur approprié selon la méthode HTTP
         * ============================================================ */

        // ==================== ROUTES D'AUTHENTIFICATION ====================
        // Gère le login et l'inscription des utilisateurs
        if ($resource === 'auth') {
            // Instancie le contrôleur d'authentification
            $controller = new AuthController();
            // Seules les requêtes POST sont autorisées pour l'authentification
            if ($method === 'POST') {
                // Route POST /api/auth/login → connexion d'un utilisateur
                if ($action === 'login') $controller->login();
                // Route POST /api/auth/register → inscription d'un nouvel utilisateur
                elseif ($action === 'register') $controller->register();
                // Action non reconnue
                else Security::jsonResponse(['message' => 'Auth action not found'], 404);
            } else {
                // Méthode HTTP non autorisée pour cette ressource
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }

        // ==================== ROUTES DES PROJETS (PFE) ====================
        // Gère la création, lecture, modification et suppression des projets
        } elseif ($resource === 'projets') {
            // Instancie le contrôleur des projets
            $controller = new ProjectController();
            // Requêtes GET : lecture des projets
            if ($method === 'GET') {
                // Route GET /api/projets/mine → projets de l'utilisateur connecté
                if ($action === 'mine') $controller->getMine();
                // Route GET /api/projets/{id} → un projet spécifique par son ID
                elseif ($action && $action !== 'public') $controller->getOne($action);
                // Route GET /api/projets → tous les projets
                else $controller->getAll();
            // Requêtes POST : création d'un nouveau projet
            } elseif ($method === 'POST') {
                $controller->create();
            // Requêtes PUT : modification d'un projet existant
            } elseif ($method === 'PUT') {
                // Route PUT /api/projets/progress/{id} → mise à jour de la progression
                if ($action === 'progress' && $id) {
                    $controller->updateProgress($id);
                // Route alternative PUT /api/projets/{id}/progress
                } elseif ($id === 'progress' && $action) {
                    $controller->updateProgress($action);
                // Route PUT /api/projets/{action}/{id} → mise à jour avec ID en 3ème position
                } elseif ($id) {
                    $controller->update($id);
                // Route PUT /api/projets/{id} → mise à jour avec ID en 2ème position
                } elseif ($action) {
                    $controller->update($action);
                // Aucun ID fourni pour la mise à jour
                } else {
                    Security::jsonResponse(['message' => 'ID missing for update'], 400);
                }
            // Requêtes DELETE : suppression d'un projet
            } elseif ($method === 'DELETE') {
                // Route DELETE /api/projets/{action}/{id} → suppression par ID
                if ($id) {
                    $controller->delete($id);
                } else {
                    // Aucun ID fourni pour la suppression
                    Security::jsonResponse(['message' => 'ID missing for delete'], 400);
                }
            } else {
                // Méthode HTTP non autorisée pour les projets
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }

        // ==================== ROUTES DES STAGES ====================
        // Gère la consultation et la création des stages
        } elseif ($resource === 'stages') {
            // Instancie le contrôleur des stages
            $controller = new StageController();
            // Requêtes GET : lecture des stages
            if ($method === 'GET') {
                // Route GET /api/stages/mine → stages de l'utilisateur connecté
                if ($action === 'mine') $controller->getMine();
                // Route GET /api/stages/{id} → un stage spécifique
                elseif ($action && $action !== 'public') $controller->getOne($action);
                // Route GET /api/stages → tous les stages
                else $controller->getAll();
            // Requêtes POST : création d'un nouveau stage
            } elseif ($method === 'POST') {
                $controller->create();
            } else {
                // Méthode HTTP non autorisée pour les stages
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }

        // ==================== ROUTES DES RAPPORTS ====================
        // Gère la consultation et le dépôt des rapports
        } elseif ($resource === 'rapports') {
            // Instancie le contrôleur des rapports
            $controller = new ReportController();
            // Requêtes GET : lecture des rapports
            if ($method === 'GET') {
                // Route GET /api/rapports/mine → rapports de l'utilisateur connecté
                if ($action === 'mine') $controller->getMine();
                // Route GET /api/rapports/projet/{id} → rapports d'un projet spécifique
                elseif ($action === 'projet' && $id) $controller->getByProject($id);
                // Route GET /api/rapports/stage/{id} → rapports d'un stage spécifique
                elseif ($action === 'stage' && $id) $controller->getByStage($id);
                // Route GET /api/rapports → tous les rapports
                else $controller->getAll();
            // Requêtes POST : dépôt d'un nouveau rapport
            } elseif ($method === 'POST') {
                $controller->create();
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }

        // ==================== ROUTES DU SUIVI ====================
        // Gère le suivi de l'avancement des étudiants
        } elseif ($resource === 'suivi') {
            // Instancie le contrôleur de suivi
            $controller = new SuiviController();
            // Requêtes GET : consulter le suivi d'un étudiant
            if ($method === 'GET') {
                $controller->getByStudent();
            // Requêtes POST : créer une nouvelle entrée de suivi
            } elseif ($method === 'POST') {
                $controller->create();
            // Requêtes PUT : valider une entrée de suivi
            } elseif ($method === 'PUT' && $action === 'validate') {
                // Route PUT /api/suivi/validate/{id} → validation par l'encadrant
                if ($id) $controller->validate($id);
                else Security::jsonResponse(['message' => 'ID missing'], 400);
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }

        // ==================== ROUTES D'ADMINISTRATION ====================
        // Gère toutes les fonctionnalités réservées aux administrateurs
        } elseif ($resource === 'admin') {
            // Instancie le contrôleur d'administration
            $controller = new AdminController();
            // Requêtes GET : consultation des données d'administration
            if ($method === 'GET') {
                // Route GET /api/admin/users → liste de tous les utilisateurs
                if ($action === 'users') $controller->getAllUsers();
                // Route GET /api/admin/stats → statistiques du tableau de bord
                elseif ($action === 'stats') $controller->getStats();
                // Route GET /api/admin/reports → tous les rapports
                elseif ($action === 'reports') $controller->getAllReports();
                // Route GET /api/admin/activities → activités récentes
                elseif ($action === 'activities') $controller->getRecentActivities();
                // Route GET /api/admin/projects → tous les projets
                elseif ($action === 'projects') $controller->getAllProjects();
                // Route GET /api/admin/stages → tous les stages
                elseif ($action === 'stages') $controller->getAllStages();
                // Route GET /api/admin/settings → paramètres de la plateforme
                elseif ($action === 'settings') $controller->getSettings();
                // Action admin non reconnue
                else Security::jsonResponse(['message' => 'Admin action not found'], 404);

            // Requêtes DELETE : suppression d'un utilisateur par l'admin
            } elseif ($method === 'DELETE' && $action === 'user' && $id) {
                $controller->deleteUser($id);
            // Suppression d'un projet par l'admin
            } elseif ($method === 'DELETE' && $action === 'project' && $id) {
                $controller->deleteProject($id);
            // Suppression d'un stage par l'admin
            } elseif ($method === 'DELETE' && $action === 'stage' && $id) {
                $controller->deleteStage($id);
            // Suppression d'un rapport par l'admin
            } elseif ($method === 'DELETE' && $action === 'report' && $id) {
                $controller->deleteReport($id);

            // Requêtes PUT : validation/rejet des projets, stages et rapports par l'admin
            } elseif ($method === 'PUT' && $action === 'validate' && $id) {
                // Validation d'un projet
                $controller->validateProject($id);
            } elseif ($method === 'PUT' && $action === 'validate-stage' && $id) {
                // Validation d'un stage
                $controller->validateStage($id);
            } elseif ($method === 'PUT' && $action === 'reject-stage' && $id) {
                // Rejet d'un stage
                $controller->rejectStage($id);
            } elseif ($method === 'PUT' && $action === 'validate-report' && $id) {
                // Validation d'un rapport
                $controller->validateReport($id);
            } elseif ($method === 'PUT' && $action === 'reject-report' && $id) {
                // Rejet d'un rapport
                $controller->rejectReport($id);
            } elseif ($method === 'PUT' && $action === 'settings') {
                // Mise à jour des paramètres de la plateforme
                $controller->updateSettings();
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }

        // ==================== ROUTES DU PROFESSEUR (ENCADRANT) ====================
        // Gère les fonctionnalités réservées aux professeurs/encadrants
        } elseif ($resource === 'professor') {
            // Instancie le contrôleur du professeur
            $controller = new ProfessorController();
            // Requêtes GET : consultation des données de l'encadrant
            if ($method === 'GET') {
                // Route GET /api/professor/students → étudiants encadrés
                if ($action === 'students') $controller->getMyStudents();
                // Route GET /api/professor/projects → projets à valider
                elseif ($action === 'projects') $controller->getAllProjectsForValidation();
                // Route GET /api/professor/stages → stages à valider
                elseif ($action === 'stages') $controller->getAllStagesForValidation();
                // Route GET /api/professor/reports → rapports à consulter
                elseif ($action === 'reports') $controller->getAllReports();
                // Route GET /api/professor/suivis → suivis à valider
                elseif ($action === 'suivis') $controller->getMySuivisToValidate();
                // Action professeur non reconnue
                else Security::jsonResponse(['message' => 'Professor action not found'], 404);

            // Requêtes PUT : validation/rejet par le professeur
            } elseif ($method === 'PUT') {
                // Validation d'un projet par l'encadrant
                if ($action === 'validate' && $id) $controller->validateProject($id);
                // Rejet d'un projet par l'encadrant
                elseif ($action === 'reject' && $id) $controller->rejectProject($id);
                // Validation d'un rapport par l'encadrant
                elseif ($action === 'validate-report' && $id) $controller->validateReport($id);
                // Rejet d'un rapport par l'encadrant
                elseif ($action === 'reject-report' && $id) $controller->rejectReport($id);
                // Validation d'un stage par l'encadrant
                elseif ($action === 'validate-stage' && $id) $controller->validateStage($id);
                // Rejet d'un stage par l'encadrant
                elseif ($action === 'reject-stage' && $id) $controller->rejectStage($id);
                // Action PUT non reconnue
                else Security::jsonResponse(['message' => 'Professor action not found'], 404);

            // Requêtes DELETE : suppression d'un rapport par le professeur
            } elseif ($method === 'DELETE' && $action === 'report' && $id) {
                $controller->deleteReport($id);

            // Requêtes POST : actions spécifiques du professeur
            } elseif ($method === 'POST') {
                // Route POST /api/professor/assign → assigner un encadrant à un projet
                if ($action === 'assign') $controller->assignToProject();
                // Route POST /api/professor/comment → ajouter un commentaire d'encadrant
                elseif ($action === 'comment') $controller->addProfessorComment();
                // Action POST non reconnue
                else Security::jsonResponse(['message' => 'Professor action not found'], 404);
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }

        // ==================== ROUTES D'UPLOAD DE FICHIERS ====================
        // Gère le téléversement de rapports et d'images de projets
        } elseif ($resource === 'upload') {
            // Instancie le contrôleur d'upload de fichiers
            $controller = new FileUploadController();
            // Requêtes POST : envoi de fichiers
            if ($method === 'POST') {
                // Route POST /api/upload/report → upload d'un fichier rapport (PDF)
                if ($action === 'report') $controller->uploadReport();
                // Route POST /api/upload/image → upload d'une image de projet
                elseif ($action === 'image') $controller->uploadProjectImage();
                // Action d'upload non reconnue
                else Security::jsonResponse(['message' => 'Upload action not found'], 404);
            // Requêtes DELETE : suppression d'un fichier
            } elseif ($method === 'DELETE') {
                $controller->deleteFile();
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }

        // ==================== ROUTES DES NOTIFICATIONS ====================
        // Gère les notifications envoyées aux utilisateurs
        } elseif ($resource === 'notifications') {
            // Instancie le contrôleur des notifications
            $controller = new NotificationController();
            // Requêtes GET : lecture des notifications
            if ($method === 'GET') {
                // Route GET /api/notifications/unread → nombre de notifications non lues
                if ($action === 'unread') $controller->getUnreadCount();
                // Route GET /api/notifications → toutes les notifications de l'utilisateur
                else $controller->getUserNotifications();
            // Requêtes POST : création d'une notification
            } elseif ($method === 'POST') {
                $controller->createNotification();
            // Requêtes PUT : marquer une notification comme lue
            } elseif ($method === 'PUT') {
                $controller->markAsRead();
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }

        // ==================== ROUTES DE LA MESSAGERIE ====================
        // Gère les messages privés entre utilisateurs
        } elseif ($resource === 'messages') {
            // Instancie le contrôleur de messagerie
            $controller = new MessageController();
            // Requêtes GET : lecture des messages
            if ($method === 'GET') {
                // Route GET /api/messages/inbox → boîte de réception
                if ($action === 'inbox') $controller->getInbox();
                // Route GET /api/messages/sent → messages envoyés
                elseif ($action === 'sent') $controller->getSent();
                // Route GET /api/messages/unread → nombre de messages non lus
                elseif ($action === 'unread') $controller->getUnreadCount();
                // Route GET /api/messages/contacts → liste des contacts disponibles
                elseif ($action === 'contacts') $controller->getContacts();
                // Action de messagerie non reconnue
                else Security::jsonResponse(['message' => 'Message action not found'], 404);
            // Requêtes POST : envoi et conversation
            } elseif ($method === 'POST') {
                // Route POST /api/messages/send → envoyer un nouveau message
                if ($action === 'send') $controller->sendMessage();
                // Route POST /api/messages/conversation → récupérer une conversation
                elseif ($action === 'conversation') $controller->getConversation();
                // Action POST non reconnue
                else Security::jsonResponse(['message' => 'Message action not found'], 404);
            // Requêtes PUT : marquer un message comme lu
            } elseif ($method === 'PUT') {
                // Route PUT /api/messages/read → marquer comme lu
                if ($action === 'read') $controller->markAsRead();
                else Security::jsonResponse(['message' => 'Message action not found'], 404);
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }

        // ==================== ROUTE DES PARAMÈTRES PUBLICS ====================
        // Renvoie les paramètres de la plateforme accessibles sans authentification
        } elseif ($resource === 'settings' && $action === 'public') {
            // Charge l'utilitaire de paramètres
            require_once __DIR__ . '/../utils/SettingsUtils.php';
            // Renvoie les paramètres publics avec leurs valeurs par défaut
            Security::jsonResponse([
                'nom_plateforme' => SettingsUtils::getVal('nom_plateforme', 'PFE Hub - BTS Marrakech M6'),
                'annee_scolaire' => SettingsUtils::getVal('annee_scolaire', '2025-2026'),
                'periode_soumission' => SettingsUtils::getVal('periode_soumission', 'Ouverte'),
                'autoriser_inscriptions' => SettingsUtils::getVal('autoriser_inscriptions', 'Oui'),
                'mode_maintenance' => SettingsUtils::getVal('mode_maintenance', 'Non')
            ]);

        // ==================== ROUTES DES ENCADRANTS ====================
        // Permet de récupérer la liste des professeurs encadrants
        } elseif ($resource === 'encadrants') {
            // Instancie le contrôleur des encadrants
            $controller = new EncadrantController();
            // Requêtes GET uniquement
            if ($method === 'GET') {
                // Route GET /api/encadrants/{spécialité} → encadrants par spécialité
                if ($action) $controller->getBySpecialite($action);
                // Route GET /api/encadrants → tous les encadrants
                else $controller->getAll();
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }

        // ==================== ROUTES DU CHAT EN TEMPS RÉEL ====================
        // Gère le chat de groupe associé à chaque projet
        } elseif ($resource === 'chat') {
            // Instancie le contrôleur de chat
            $controller = new ChatController();
            // Vérifie que la route contient 'projet' et un ID de projet
            if ($action === 'projet' && $id) {
                // Requête GET : récupérer les messages du chat du projet
                if ($method === 'GET') {
                    $controller->getMessages($id);
                // Requête POST : envoyer un message dans le chat du projet
                } elseif ($method === 'POST') {
                    $controller->sendMessage($id);
                } else {
                    Security::jsonResponse(['message' => 'Method not allowed'], 405);
                }
            } else {
                // Route de chat invalide (projet ou ID manquant)
                Security::jsonResponse(['message' => 'Invalid chat route'], 404);
            }

        // ==================== RESSOURCE NON TROUVÉE ====================
        } else {
            // La ressource demandée n'existe pas dans l'API
            Security::jsonResponse(['message' => 'Resource not found: ' . $resource], 404);
        }

    // Si 'api' n'est pas trouvé dans l'URL, on affiche un message de bienvenue
    } else {
        Security::jsonResponse(['message' => 'Welcome to PFE Hub API']);
    }

// Gestion globale des exceptions non capturées
} catch (Exception $e) {
    // Journalise l'erreur dans le fichier de log PHP
    error_log("API Error: " . $e->getMessage());
    // Renvoie un code HTTP 500 (Erreur interne du serveur)
    header("HTTP/1.1 500 Internal Server Error");
    // Renvoie les détails de l'erreur en JSON pour faciliter le débogage
    echo json_encode([
        'error' => true,                           // Indique qu'une erreur s'est produite
        'message' => $e->getMessage(),              // Message d'erreur détaillé
        'file' => basename($e->getFile()),          // Nom du fichier où l'erreur s'est produite
        'line' => $e->getLine()                     // Numéro de ligne de l'erreur
    ]);
}
