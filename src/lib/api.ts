/**
 * FICHIER : api.ts
 * RÔLE : Module centralisé pour communiquer avec l'API REST du backend PHP
 * BUT : Ce fichier fournit une fonction api.fetch() qui simplifie les appels HTTP
 *       vers le backend. Il gère automatiquement :
 *       - L'ajout du token JWT dans les headers (authentification)
 *       - L'envoi du corps de la requête en JSON
 *       - Le décodage des entités HTML dans les réponses
 *       - La gestion du mode maintenance (événement personnalisé)
 *       - La gestion des erreurs HTTP
 */

// URL de base de l'API Backend - pointe vers le serveur XAMPP local
// Toutes les requêtes seront préfixées par cette URL (ex: /projets => http://localhost/.../api/projets)
const API_BASE_URL = 'http://localhost/php/juin-version-main/backend/public/api';

// Type pour les méthodes HTTP acceptées par notre API
type RequestMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

/**
 * Interface ApiRequestOptions : options disponibles pour personnaliser une requête API
 * - method : méthode HTTP (GET par défaut, POST pour créer, PUT pour modifier, DELETE pour supprimer)
 * - body : données à envoyer au backend (sera converti en JSON automatiquement)
 * - headers : en-têtes HTTP supplémentaires
 */
interface ApiRequestOptions {
    method?: RequestMethod;
    body?: any;
    headers?: Record<string, string>;
}

/**
 * Fonction decodeHtml : décode les entités HTML dans une chaîne de caractères
 * Le backend PHP peut encoder certains caractères spéciaux (ex: &amp; au lieu de &)
 * Cette fonction les reconvertit en caractères normaux pour l'affichage
 * @param str - La chaîne à décoder
 * @returns La chaîne décodée
 */
function decodeHtml(str: any): any {
    // Si ce n'est pas une chaîne, on retourne la valeur telle quelle
    if (typeof str !== 'string') return str;
    // Remplacement de chaque entité HTML par son caractère correspondant
    return str
        .replace(/&quot;/g, '"')     // &quot; => guillemet double "
        .replace(/&#039;/g, "'")     // &#039; => apostrophe '
        .replace(/&apos;/g, "'")     // &apos; => apostrophe '
        .replace(/&lt;/g, '<')       // &lt; => inférieur <
        .replace(/&gt;/g, '>')       // &gt; => supérieur >
        .replace(/&amp;/g, '&');     // &amp; => esperluette & (traité en dernier)
}

/**
 * Fonction decodeResponse : décode récursivement toutes les entités HTML dans une réponse API
 * Parcourt les objets, tableaux et chaînes imbriqués pour tout décoder
 * @param data - Les données de la réponse API (peut être un objet, tableau, chaîne, etc.)
 * @returns Les données avec toutes les entités HTML décodées
 */
function decodeResponse<T>(data: T): T {
    // Si la donnée est null ou undefined, on la retourne telle quelle
    if (data === null || data === undefined) return data;
    // Si c'est une chaîne de caractères, on décode les entités HTML
    if (typeof data === 'string') {
        return decodeHtml(data) as unknown as T;
    }
    // Si c'est un tableau, on décode chaque élément récursivement
    if (Array.isArray(data)) {
        return data.map(decodeResponse) as unknown as T;
    }
    // Si c'est un objet, on décode chaque propriété récursivement
    if (typeof data === 'object') {
        const res: any = {};
        for (const key in data) {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                res[key] = decodeResponse(data[key]);
            }
        }
        return res as T;
    }
    // Pour tout autre type (nombre, booléen...), on retourne la valeur telle quelle
    return data;
}

/**
 * Objet api : point d'accès principal pour toutes les requêtes vers le backend
 * Utilisation : api.fetch<TypeRetour>('/endpoint', { method: 'POST', body: {...} })
 */
export const api = {
    /**
     * Fonction fetch : envoie une requête HTTP vers l'API backend
     * @param endpoint - Le chemin de l'API (ex: '/projets', '/auth/login')
     * @param options - Les options de la requête (method, body, headers)
     * @returns Les données de la réponse, typées selon le générique <T>
     * @throws Error si la réponse HTTP n'est pas OK (status >= 400)
     */
    fetch: async <T>(endpoint: string, options: ApiRequestOptions = {}): Promise<T> => {
        // Extraction des options avec valeurs par défaut (GET si pas de method spécifiée)
        const { method = 'GET', body, headers = {} } = options;

        // Récupération du token JWT depuis le localStorage pour authentifier la requête
        const token = localStorage.getItem('token');
        if (token) {
            // Ajout du header Authorization avec le schéma Bearer (standard JWT)
            headers['Authorization'] = `Bearer ${token}`;
        }

        // Si un corps de requête est fourni, on indique qu'on envoie du JSON
        if (body) {
            headers['Content-Type'] = 'application/json';
        }

        // Envoi de la requête HTTP vers le backend avec fetch() natif du navigateur
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method,        // Méthode HTTP (GET, POST, PUT, DELETE)
            headers,       // En-têtes HTTP (Authorization, Content-Type, etc.)
            body: body ? JSON.stringify(body) : undefined, // Corps JSON si présent
        });

        // Lecture de la réponse JSON du backend
        const data = await response.json();

        // Gestion des erreurs : si le statut HTTP indique une erreur (4xx, 5xx)
        if (!response.ok) {
            // Cas spécial : le backend signale que le mode maintenance est actif
            if (data.message === 'MAINTENANCE_ACTIVE') {
                // Émission d'un événement personnalisé pour que AuthContext active l'écran de maintenance
                window.dispatchEvent(new CustomEvent('maintenance-mode'));
            }
            // Lancement d'une erreur avec le message du backend (ou un message par défaut)
            throw new Error(data.message || 'An error occurred');
        }

        // Décodage des entités HTML dans la réponse et retour des données typées
        return decodeResponse(data);
    }
};
