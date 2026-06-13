import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { Lock } from 'lucide-react';

interface User {
    id: number;
    nom: string;
    email: string;
    role: 'etudiant' | 'encadrant' | 'administrateur';
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    login: (token: string, user: User) => void;
    logout: () => void;
    isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(() => {
        const storedUser = localStorage.getItem('user');
        return storedUser ? JSON.parse(storedUser) : null;
    });
    const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
    const [isMaintenance, setIsMaintenance] = useState(false);
    const [currentPath, setCurrentPath] = useState(window.location.pathname);

    useEffect(() => {
        const handleLocationChange = () => {
            setCurrentPath(window.location.pathname);
        };
        window.addEventListener('popstate', handleLocationChange);
        
        // Custom event for programmatic routing tracking if needed
        const handleRoutePush = () => {
            setCurrentPath(window.location.pathname);
        };
        window.addEventListener('pushstate', handleRoutePush);
        window.addEventListener('replacestate', handleRoutePush);

        return () => {
            window.removeEventListener('popstate', handleLocationChange);
            window.removeEventListener('pushstate', handleRoutePush);
            window.removeEventListener('replacestate', handleRoutePush);
        };
    }, []);

    useEffect(() => {
        // Check maintenance status on startup
        api.fetch<any>('/settings/public')
            .then(res => {
                if (res && res.mode_maintenance === 'Oui') {
                    // Check if current user is admin
                    const isAdmin = user?.role && ['admin', 'administrateur', 'developper'].includes(user.role.toLowerCase());
                    if (!isAdmin) {
                        setIsMaintenance(true);
                    } else {
                        setIsMaintenance(false);
                    }
                } else {
                    setIsMaintenance(false);
                }
            })
            .catch(() => {});

        const handleMaintenance = () => {
            const storedUser = localStorage.getItem('user');
            const parsedUser = storedUser ? JSON.parse(storedUser) : null;
            const isAdmin = parsedUser?.role && ['admin', 'administrateur', 'developper'].includes(parsedUser.role.toLowerCase());
            if (!isAdmin) {
                setIsMaintenance(true);
            } else {
                setIsMaintenance(false);
            }
        };

        window.addEventListener('maintenance-mode', handleMaintenance);
        return () => window.removeEventListener('maintenance-mode', handleMaintenance);
    }, [user]);

    const login = (newToken: string, newUser: User) => {
        setToken(newToken);
        setUser(newUser);
        localStorage.setItem('token', newToken);
        localStorage.setItem('user', JSON.stringify(newUser));
        
        // Immediately check if the logged in user is admin to bypass maintenance
        const isAdmin = ['admin', 'administrateur', 'developper'].includes(newUser.role.toLowerCase());
        if (isAdmin) {
            setIsMaintenance(false);
        }
        
        toast.success('Connexion réussie !');
    };

    const logout = () => {
        setToken(null);
        setUser(null);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setIsMaintenance(false);
        toast.info('Vous avez été déconnecté.');
    };

    const isAuthPage = currentPath === '/auth';

    if (isMaintenance && !isAuthPage) {
        return (
            <div className="min-h-screen w-full bg-slate-950 flex items-center justify-center p-4 text-white relative overflow-hidden select-none">
                {/* Glowing light blobs */}
                <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-pink-500/10 blur-3xl pointer-events-none" />
                
                <div className="relative z-10 max-w-md w-full text-center space-y-6 bg-slate-900/50 backdrop-blur-xl border border-white/5 p-8 rounded-3xl shadow-2xl shadow-purple-500/5">
                    <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
                        <Lock className="h-10 w-10 text-white animate-pulse" />
                    </div>
                    
                    <div className="space-y-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-300 border border-purple-500/20">
                            ⚙️ Mode Maintenance
                        </span>
                        <h2 className="text-2xl font-black tracking-tight text-white mt-2">Plateforme en Maintenance</h2>
                        <p className="text-slate-400 text-sm leading-relaxed">
                            Nous effectuons actuellement des mises à jour sur notre système. L'accès est temporairement restreint pour les étudiants et encadrants.
                        </p>
                    </div>

                    <div className="pt-2">
                        <div className="text-xs text-slate-500 dark:text-slate-550 border-t border-white/5 pt-4">
                            Veuillez contacter l'administrateur à <a href="mailto:admin@pfehub.com" className="text-purple-400 hover:underline">admin@pfehub.com</a> pour plus d'informations.
                        </div>
                    </div>
                    
                    <div className="pt-2 flex justify-center">
                        <button 
                            onClick={() => {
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

    return (
        <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!token }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
