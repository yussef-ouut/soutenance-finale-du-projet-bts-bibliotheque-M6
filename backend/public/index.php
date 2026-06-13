<?php
error_log('SERVER HTTP_AUTHORIZATION: ' . ($_SERVER['HTTP_AUTHORIZATION'] ?? 'not set'));

// Désactiver l'affichage des erreurs HTML pour renvoyer du JSON pur
ini_set('display_errors', 0);
ini_set('log_errors', 1);
error_reporting(E_ALL);

// Garantir que la réponse est toujours du JSON
header('Content-Type: application/json; charset=utf-8');

try {
    require_once __DIR__ . '/../config/cors.php';
    require_once __DIR__ . '/../utils/Security.php';
    require_once __DIR__ . '/../utils/JwtUtils.php';
    require_once __DIR__ . '/../config/database.php';
    
    // Manual .env loader if not already loaded
    if (empty($_ENV['JWT_SECRET'])) {
        $envPath = __DIR__ . '/../.env';
        if (file_exists($envPath)) {
            $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            foreach ($lines as $line) {
                if (strpos(trim($line), '#') === 0) continue;
                if (strpos($line, '=') !== false) {
                    list($name, $value) = explode('=', $line, 2);
                    $name = trim($name);
                    $value = trim($value);
                    $_ENV[$name] = $value;
                    putenv("$name=$value");
                }
            }
        }
    }

    // Autoloading simple (since we don't have composer)
    spl_autoload_register(function ($class_name) {
        $dirs = [
            __DIR__ . '/../controllers/',
            __DIR__ . '/../models/',
            __DIR__ . '/../services/',
            __DIR__ . '/../middleware/',
            __DIR__ . '/../utils/'
        ];
        foreach ($dirs as $dir) {
            $file = $dir . $class_name . '.php';
            if (file_exists($file)) {
                require_once $file;
                return;
            }
        }
    });

    handleCors();

    $method = $_SERVER['REQUEST_METHOD'];
    $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    
    // Find the 'api' part in the URI to support subdirectories (like in WAMP)
    $uri_parts = explode('/', trim($uri, '/'));
    $api_index = array_search('api', $uri_parts);

    if ($api_index !== false) {
        $resource = $uri_parts[$api_index + 1] ?? '';
        $action = $uri_parts[$api_index + 2] ?? '';
        $id = $uri_parts[$api_index + 3] ?? null;

        error_log("API Route: Resource=$resource, Action=$action, ID=$id, Method=$method");

        // Central Maintenance Mode Interceptor
        require_once __DIR__ . '/../utils/SettingsUtils.php';
        if (SettingsUtils::getVal('mode_maintenance') === 'Oui') {
            $isAuthOrSettingsAction = ($resource === 'auth') || ($resource === 'admin' && $action === 'settings');
            if (!$isAuthOrSettingsAction) {
                $jwt = JwtUtils::getAuthToken();
                $userData = JwtUtils::validate($jwt);
                $role = $userData->data->role ?? '';
                $isAdmin = in_array(strtolower($role), ['admin', 'administrateur', 'developper']);
                if (!$isAdmin) {
                    header("HTTP/1.1 503 Service Unavailable");
                    echo json_encode([
                        'error' => true,
                        'maintenance' => true,
                        'message' => 'MAINTENANCE_ACTIVE'
                    ]);
                    exit;
                }
            }
        }

        // Route mapping
        if ($resource === 'auth') {
            $controller = new AuthController();
            if ($method === 'POST') {
                if ($action === 'login') $controller->login();
                elseif ($action === 'register') $controller->register();
                else Security::jsonResponse(['message' => 'Auth action not found'], 404);
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }
        } elseif ($resource === 'projets') {
            $controller = new ProjectController();
            if ($method === 'GET') {
                if ($action === 'mine') $controller->getMine();
                elseif ($action && $action !== 'public') $controller->getOne($action);
                else $controller->getAll();
            } elseif ($method === 'POST') {
                $controller->create();
            } elseif ($method === 'PUT') {
                // Expect ID in URL for update
                if ($action === 'progress' && $id) {
                    $controller->updateProgress($id);
                } elseif ($id === 'progress' && $action) {
                    $controller->updateProgress($action);
                } elseif ($id) {
                    $controller->update($id);
                } elseif ($action) {
                    $controller->update($action);
                } else {
                    Security::jsonResponse(['message' => 'ID missing for update'], 400);
                }
            } elseif ($method === 'DELETE') {
                // Expect ID in URL for delete
                if ($id) {
                    $controller->delete($id);
                } else {
                    Security::jsonResponse(['message' => 'ID missing for delete'], 400);
                }
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }
        } elseif ($resource === 'stages') {
            $controller = new StageController();
            if ($method === 'GET') {
                if ($action === 'mine') $controller->getMine();
                elseif ($action && $action !== 'public') $controller->getOne($action);
                else $controller->getAll();
            } elseif ($method === 'POST') {
                $controller->create();
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }
        } elseif ($resource === 'rapports') {
            $controller = new ReportController();
            if ($method === 'GET') {
                if ($action === 'mine') $controller->getMine();
                elseif ($action === 'projet' && $id) $controller->getByProject($id);
                elseif ($action === 'stage' && $id) $controller->getByStage($id);
                else $controller->getAll();
            } elseif ($method === 'POST') {
                $controller->create();
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }
        } elseif ($resource === 'suivi') {
            $controller = new SuiviController();
            if ($method === 'GET') {
                $controller->getByStudent();
            } elseif ($method === 'POST') {
                $controller->create();
            } elseif ($method === 'PUT' && $action === 'validate') {
                if ($id) $controller->validate($id);
                else Security::jsonResponse(['message' => 'ID missing'], 400);
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }
        } elseif ($resource === 'admin') {
            $controller = new AdminController();
            if ($method === 'GET') {
                if ($action === 'users') $controller->getAllUsers();
                elseif ($action === 'stats') $controller->getStats();
                elseif ($action === 'reports') $controller->getAllReports();
                elseif ($action === 'activities') $controller->getRecentActivities();
                elseif ($action === 'projects') $controller->getAllProjects();
                elseif ($action === 'stages') $controller->getAllStages();
                elseif ($action === 'settings') $controller->getSettings();
                else Security::jsonResponse(['message' => 'Admin action not found'], 404);
            } elseif ($method === 'DELETE' && $action === 'user' && $id) {
                $controller->deleteUser($id);
            } elseif ($method === 'DELETE' && $action === 'project' && $id) {
                $controller->deleteProject($id);
            } elseif ($method === 'DELETE' && $action === 'stage' && $id) {
                $controller->deleteStage($id);
            } elseif ($method === 'DELETE' && $action === 'report' && $id) {
                $controller->deleteReport($id);
            } elseif ($method === 'PUT' && $action === 'validate' && $id) {
                $controller->validateProject($id);
            } elseif ($method === 'PUT' && $action === 'validate-stage' && $id) {
                $controller->validateStage($id);
            } elseif ($method === 'PUT' && $action === 'reject-stage' && $id) {
                $controller->rejectStage($id);
            } elseif ($method === 'PUT' && $action === 'validate-report' && $id) {
                $controller->validateReport($id);
            } elseif ($method === 'PUT' && $action === 'reject-report' && $id) {
                $controller->rejectReport($id);
            } elseif ($method === 'PUT' && $action === 'settings') {
                $controller->updateSettings();
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }
        } elseif ($resource === 'professor') {
            $controller = new ProfessorController();
            if ($method === 'GET') {
                if ($action === 'students') $controller->getMyStudents();
                elseif ($action === 'projects') $controller->getAllProjectsForValidation();
                elseif ($action === 'stages') $controller->getAllStagesForValidation();
                elseif ($action === 'reports') $controller->getAllReports();
                elseif ($action === 'suivis') $controller->getMySuivisToValidate();
                else Security::jsonResponse(['message' => 'Professor action not found'], 404);
            } elseif ($method === 'PUT') {
                if ($action === 'validate' && $id) $controller->validateProject($id);
                elseif ($action === 'reject' && $id) $controller->rejectProject($id);
                elseif ($action === 'validate-report' && $id) $controller->validateReport($id);
                elseif ($action === 'reject-report' && $id) $controller->rejectReport($id);
                elseif ($action === 'validate-stage' && $id) $controller->validateStage($id);
                elseif ($action === 'reject-stage' && $id) $controller->rejectStage($id);
                else Security::jsonResponse(['message' => 'Professor action not found'], 404);
            } elseif ($method === 'DELETE' && $action === 'report' && $id) {
                $controller->deleteReport($id);
            } elseif ($method === 'POST') {
                if ($action === 'assign') $controller->assignToProject();
                elseif ($action === 'comment') $controller->addProfessorComment();
                else Security::jsonResponse(['message' => 'Professor action not found'], 404);
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }
        } elseif ($resource === 'upload') {
            $controller = new FileUploadController();
            if ($method === 'POST') {
                if ($action === 'report') $controller->uploadReport();
                elseif ($action === 'image') $controller->uploadProjectImage();
                else Security::jsonResponse(['message' => 'Upload action not found'], 404);
            } elseif ($method === 'DELETE') {
                $controller->deleteFile();
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }
        } elseif ($resource === 'notifications') {
            $controller = new NotificationController();
            if ($method === 'GET') {
                if ($action === 'unread') $controller->getUnreadCount();
                else $controller->getUserNotifications();
            } elseif ($method === 'POST') {
                $controller->createNotification();
            } elseif ($method === 'PUT') {
                $controller->markAsRead();
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }
        } elseif ($resource === 'messages') {
            $controller = new MessageController();
            if ($method === 'GET') {
                if ($action === 'inbox') $controller->getInbox();
                elseif ($action === 'sent') $controller->getSent();
                elseif ($action === 'unread') $controller->getUnreadCount();
                elseif ($action === 'contacts') $controller->getContacts();
                else Security::jsonResponse(['message' => 'Message action not found'], 404);
            } elseif ($method === 'POST') {
                if ($action === 'send') $controller->sendMessage();
                elseif ($action === 'conversation') $controller->getConversation();
                else Security::jsonResponse(['message' => 'Message action not found'], 404);
            } elseif ($method === 'PUT') {
                if ($action === 'read') $controller->markAsRead();
                else Security::jsonResponse(['message' => 'Message action not found'], 404);
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }
        } elseif ($resource === 'settings' && $action === 'public') {
            require_once __DIR__ . '/../utils/SettingsUtils.php';
            Security::jsonResponse([
                'nom_plateforme' => SettingsUtils::getVal('nom_plateforme', 'PFE Hub - BTS Marrakech M6'),
                'annee_scolaire' => SettingsUtils::getVal('annee_scolaire', '2025-2026'),
                'periode_soumission' => SettingsUtils::getVal('periode_soumission', 'Ouverte'),
                'autoriser_inscriptions' => SettingsUtils::getVal('autoriser_inscriptions', 'Oui'),
                'mode_maintenance' => SettingsUtils::getVal('mode_maintenance', 'Non')
            ]);
        } elseif ($resource === 'encadrants') {
            $controller = new EncadrantController();
            if ($method === 'GET') {
                if ($action) $controller->getBySpecialite($action);
                else $controller->getAll();
            } else {
                Security::jsonResponse(['message' => 'Method not allowed'], 405);
            }
        } elseif ($resource === 'chat') {
            $controller = new ChatController();
            if ($action === 'projet' && $id) {
                if ($method === 'GET') {
                    $controller->getMessages($id);
                } elseif ($method === 'POST') {
                    $controller->sendMessage($id);
                } else {
                    Security::jsonResponse(['message' => 'Method not allowed'], 405);
                }
            } else {
                Security::jsonResponse(['message' => 'Invalid chat route'], 404);
            }
        } else {
            Security::jsonResponse(['message' => 'Resource not found: ' . $resource], 404);
        }
    } else {
        Security::jsonResponse(['message' => 'Welcome to PFE Hub API']);
    }
} catch (Exception $e) {
    error_log("API Error: " . $e->getMessage());
    header("HTTP/1.1 500 Internal Server Error");
    echo json_encode([
        'error' => true,
        'message' => $e->getMessage(),
        'file' => basename($e->getFile()),
        'line' => $e->getLine()
    ]);
}

