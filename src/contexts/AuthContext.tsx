/**
 * FICHIER : AuthContext.tsx
 * RÔLE : Contexte d'authentification global de l'application (React Context API)
 * BUT : Ce fichier gère l'état de connexion de l'utilisateur dans toute l'application.
 *       Il stocke le token JWT et les informations utilisateur (nom, email, rôle),
 *       fournit les fonctions login() et logout(), vérifie le mode maintenance,
 *       et persiste la session dans le localStorage du navigateur.
 *       Tous les composants enfants peuvent accéder à ces données via le hook useAuth().
 */

// Importation de React et des hooks nécessaires pour créer un contexte global
import React, { createContext, useContext, useState, useEffect } from 'react';
// Importation du module API pour communiquer avec le backend PHP
import { api } from '@/lib/api';
// Importation de la bibliothèque toast pour afficher des notifications à l'utilisateur
import { toast } from 'sonner';
// Importation de l'icône de cadenas pour l'écran de maintenance
import { Lock } from 'lucide-react';

/**
 * Interface User : définit la structure des données d'un utilisateur connecté
 * - id : identifiant unique en base de données
 * - nom : nom complet de l'utilisateur
 * - email : adresse email de connexion
 * - role : rôle de l'utilisateur (etudiant, encadrant ou administrateur)
 */
interface User {
    id: number;
    nom: string;
    email: string;
    role: 'etudiant' | 'encadrant' | 'administrateur';
}

/**
 * Interface AuthContextType : définit les données et fonctions exposées par le contexte
 * - user : les informations de l'utilisateur connecté (ou null si déconnecté)
 * - token : le token JWT pour authentifier les requêtes API (ou null)
 * - login : fonction pour connecter un utilisateur
 * - logout : fonction pour déconnecter l'utilisateur
 * - isAuthenticated : booléen indiquant si l'utilisateur est connecté
 */
interface AuthContextType {
    user: User | null;
    token: string | null;
    login: (token: string, user: User) => void;
    logout: () => void;
    isAuthenticated: boolean;
}

// Création du contexte React avec une valeur initiale undefined
// Ce contexte sera rempli par le AuthProvider ci-dessous
const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Composant AuthProvider : fournit le contexte d'authentification à tous les composants enfants
 * Il enveloppe toute l'application dans App.tsx pour que chaque page puisse accéder
 * aux données utilisateur et au token JWT via le hook useAuth().
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    // État de l'utilisateur connecté - initialisé depuis le localStorage (persistance de session)
    // Si un utilisateur était connecté avant, on le récupère automatiquement au chargement
    const [user, setUser] = useState<User | null>(() => {
        const storedUser = localStorage.getItem('user');
        return storedUser ? JSON.parse(storedUser) : null;
    });
    // État du token JWT - récupéré depuis le localStorage au chargement
    const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
    // État du mode maintenance - si activé, bloque l'accès aux non-admins
    const [isMaintenance, setIsMaintenance] = useState(false);
    // État du chemin URL actuel - utilisé pour autoriser l'accès à /auth même en maintenance
    const [currentPath, setCurrentPath] = useState(window.location.pathname);

    /**
     * useEffect : écoute les changements de navigation pour mettre à jour currentPath
     * Cela permet de savoir si l'utilisateur est sur la page /auth (autorisée en maintenance)
     */
    useEffect(() => {
        // Gestionnaire pour le bouton "retour" du navigateur
        const handleLocationChange = () => {
            setCurrentPath(window.location.pathname);
        };
        // Écoute de l'événement popstate (navigation arrière/avant du navigateur)
        window.addEventListener('popstate', handleLocationChange);
        
        // Événements personnalisés pour la navigation programmatique (pushState, replaceState)
        const handleRoutePush = () => {
            setCurrentPath(window.location.pathname);
        };
        window.addEventListener('pushstate', handleRoutePush);
        window.addEventListener('replacestate', handleRoutePush);

        // Nettoyage : suppression des écouteurs quand le composant est démonté
        return () => {
            window.removeEventListener('popstate', handleLocationChange);
            window.removeEventListener('pushstate', handleRoutePush);
            window.removeEventListener('replacestate', handleRoutePush);
        };
    }, []);

    /**
     * useEffect : vérifie le mode maintenance au démarrage et quand l'utilisateur change
     * Appelle l'API Backend GET /settings/public pour vérifier si le mode maintenance est actif
     * Si oui, seuls les administrateurs peuvent accéder à la plateforme
     */
    useEffect(() => {
        // Appel API vers le backend pour récupérer les paramètres publics du site
        api.fetch<any>('/settings/public')
            .then(res => {
                // Vérifie si le mode maintenance est activé ("Oui")
                if (res && res.mode_maintenance === 'Oui') {
                    // Vérifie si l'utilisateur actuel est un administrateur
                    const isAdmin = user?.role && ['admin', 'administrateur', 'developper'].includes(user.role.toLowerCase());
                    if (!isAdmin) {
                        // Si l'utilisateur n'est PAS admin, on active l'écran de maintenance
                        setIsMaintenance(true);
                    } else {
                        // Si l'utilisateur est admin, il peut accéder normalement
                        setIsMaintenance(false);
                    }
                } else {
                    // Le mode maintenance est désactivé
                    setIsMaintenance(false);
                }
            })
            .catch(() => {}); // En cas d'erreur API, on ne fait rien (le site reste accessible)

        /**
         * Gestionnaire d'événement personnalisé "maintenance-mode"
         * Déclenché par le module api.ts quand le backend retourne MAINTENANCE_ACTIVE
         */
        const handleMaintenance = () => {
            // Re-vérifie le rôle de l'utilisateur depuis le localStorage
            const storedUser = localStorage.getItem('user');
            const parsedUser = storedUser ? JSON.parse(storedUser) : null;
            const isAdmin = parsedUser?.role && ['admin', 'administrateur', 'developper'].includes(parsedUser.role.toLowerCase());
            if (!isAdmin) {
                // L'utilisateur n'est pas admin : on bloque l'accès
                setIsMaintenance(true);
            } else {
                // L'utilisateur est admin : accès autorisé
                setIsMaintenance(false);
            }
        };

        // Écoute de l'événement personnalisé 'maintenance-mode' émis par api.ts
        window.addEventListener('maintenance-mode', handleMaintenance);
        // Nettoyage : suppression de l'écouteur au démontage du composant
        return () => window.removeEventListener('maintenance-mode', handleMaintenance);
    }, [user]); // Se ré-exécute quand l'utilisateur change (connexion/déconnexion)

    /**
     * Fonction login : connecte un utilisateur
     * - Stocke le token JWT et les infos utilisateur dans le state React et le localStorage
     * - Si l'utilisateur est admin, désactive le mode maintenance
     * - Affiche une notification de succès
     */
    const login = (newToken: string, newUser: User) => {
        // Mise à jour du state React avec le nouveau token et utilisateur
        setToken(newToken);
        setUser(newUser);
        // Sauvegarde dans le localStorage pour persister la session entre les rechargements de page
        localStorage.setItem('token', newToken);
        localStorage.setItem('user', JSON.stringify(newUser));
        
        // Vérification immédiate du rôle pour contourner le mode maintenance si admin
        const isAdmin = ['admin', 'administrateur', 'developper'].includes(newUser.role.toLowerCase());
        if (isAdmin) {
            setIsMaintenance(false);
        }
        
        // Affichage d'une notification toast de succès
        toast.success('Connexion réussie !');
    };

    /**
     * Fonction logout : déconnecte l'utilisateur
     * - Supprime le token et les infos utilisateur du state React et du localStorage
     * - Désactive le mode maintenance
     * - Affiche une notification d'information
     */
    const logout = () => {
        // Réinitialisation du state React
        setToken(null);
        setUser(null);
        // Suppression des données de session du localStorage
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        // Désactivation du mode maintenance (au cas où)
        setIsMaintenance(false);
        // Notification de déconnexion
        toast.info('Vous avez été déconnecté.');
    };

    // Vérifie si la page actuelle est la page d'authentification (toujours autorisée)
    const isAuthPage = currentPath === '/auth';

    /**
     * Si le mode maintenance est actif ET que l'utilisateur n'est PAS sur la page /auth,
     * on affiche un écran de maintenance plein écran avec un design sombre et élégant
     */
    if (isMaintenance && !isAuthPage) {
        return (
            // Conteneur principal plein écran avec fond sombre
            <div className="min-h-screen w-full bg-slate-950 flex items-center justify-center p-4 text-white relative overflow-hidden select-none">
                {/* Effets visuels : halos lumineux décoratifs en arrière-plan */}
                <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-pink-500/10 blur-3xl pointer-events-none" />
                
                {/* Carte centrale avec le message de maintenance */}
                <div className="relative z-10 max-w-md w-full text-center space-y-6 bg-slate-900/50 backdrop-blur-xl border border-white/5 p-8 rounded-3xl shadow-2xl shadow-purple-500/5">
                    {/* Icône de cadenas animée (pulse) */}
                    <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
                        <Lock className="h-10 w-10 text-white animate-pulse" />
                    </div>
                    
                    {/* Texte d'information sur la maintenance */}
                    <div className="space-y-2">
                        {/* Badge "Mode Maintenance" */}
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-300 border border-purple-500/20">
                            ⚙️ Mode Maintenance
                        </span>
                        {/* Titre principal */}
                        <h2 className="text-2xl font-black tracking-tight text-white mt-2">Plateforme en Maintenance</h2>
                        {/* Message explicatif */}
                        <p className="text-slate-400 text-sm leading-relaxed">
                            Nous effectuons actuellement des mises à jour sur notre système. L'accès est temporairement restreint pour les étudiants et encadrants.
                        </p>
                    </div>

                    {/* Lien de contact pour l'administrateur */}
                    <div className="pt-2">
                        <div className="text-xs text-slate-500 dark:text-slate-550 border-t border-white/5 pt-4">
                            Veuillez contacter l'administrateur à <a href="mailto:admin@pfehub.com" className="text-purple-400 hover:underline">admin@pfehub.com</a> pour plus d'informations.
                        </div>
                    </div>
                    
                    {/* Bouton pour accéder à la page de connexion administrateur */}
                    <div className="pt-2 flex justify-center">
                        <button 
                            onClick={() => {
                                // Vide le localStorage et redirige vers la page d'authentification
                                localStorage.clear();
                                setIsMaintenance(false);
                                window.location.href = "/auth";
                            }}
                            className="bg-transparent hover:bg-white/5 text-slate-350 hover:text-white border border-white/10 px-5 py-2.5 rounded-xl text-sm transition-all"
                        >
                            Connexion Administrateur
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    /**
     * Rendu normal (pas en maintenance) : fournit le contexte d'authentification
     * à tous les composants enfants de l'application via AuthContext.Provider
     * Les valeurs exposées sont : user, token, login, logout, isAuthenticated
     */
    return (
        <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!token }}>
            {children}
        </AuthContext.Provider>
    );
};

/**
 * Hook personnalisé useAuth : permet à n'importe quel composant d'accéder
 * au contexte d'authentification (user, token, login, logout, isAuthenticated).
 * Lance une erreur si utilisé en dehors du AuthProvider.
 * 
 * Exemple d'utilisation dans un composant :
 *   const { user, isAuthenticated, logout } = useAuth();
 */
export const useAuth = () => {
    // Récupération du contexte d'authentification
    const context = useContext(AuthContext);
    // Vérification que le hook est utilisé à l'intérieur d'un AuthProvider
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
