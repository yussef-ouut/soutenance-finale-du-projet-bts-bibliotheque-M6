import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Users,
    BookOpen,
    Settings,
    BarChart,
    UserPlus,
    FileText,
    Activity,
    Trash2,
    CheckCircle,
    Download,
    Mail,
    Lock,
    ShieldAlert,
    TrendingUp,
    Globe,
    CheckCircle2,
    XCircle,
    Database,
    Calendar,
    Settings2
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const Admin = () => {
    const [dashboardStats, setDashboardStats] = useState([
        { title: "Total Utilisateurs", value: "...", icon: Users, color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-950/50", tab: "users" },
        { title: "Projets Soumis", value: "...", icon: BookOpen, color: "text-purple-600 dark:text-purple-400", bg: "bg-purple-50 dark:bg-purple-950/50", tab: "projects" },
        { title: "Stages Actifs", value: "...", icon: Activity, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-950/50", tab: "stages" },
        { title: "Rapports Validés", value: "...", icon: FileText, color: "text-orange-600 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-950/50", tab: "reports" },
    ]);
    const [users, setUsers] = useState<any[]>([]);
    const [allProjects, setAllProjects] = useState<any[]>([]);
    const [projectsList, setProjectsList] = useState<any[]>([]);
    const [stagesList, setStagesList] = useState<any[]>([]);
    const [reportsList, setReportsList] = useState<any[]>([]);
    const [activities, setActivities] = useState<any[]>([]);
    const [systemSettings, setSystemSettings] = useState<any>({
        nom_plateforme: "PFE Hub - BTS Marrakech M6",
        annee_scolaire: "2025-2026",
        periode_soumission: "Ouverte",
        limite_rapports: "3",
        email_contact: "admin@pfehub.com",
        autoriser_inscriptions: "Oui",
        mode_maintenance: "Non",
        taille_max_rapport: "10"
    });
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("overview");
    const [userModalOpen, setUserModalOpen] = useState(false);
    const [newUser, setNewUser] = useState({ nom: "", email: "", password: "", role: "etudiant", specialite: "" });

    const { user, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const isAdminUser = user?.role && ["admin", "administrateur", "developper"].includes(user.role.toLowerCase());

    useEffect(() => {
        if (!isAuthenticated) {
            navigate("/auth");
            return;
        }
        
        if (!isAdminUser) {
            toast.error("Accès refusé. Vous n'avez pas les droits nécessaires.");
            navigate("/");
        }
    }, [isAuthenticated, isAdminUser, navigate]);

    const fetchData = async () => {
        if (!isAuthenticated || !isAdminUser) return;
        try {
            setLoading(true);
            const [statsRes, usersRes, projRes, activitiesRes, adminProjectsRes, adminStagesRes, settingsRes, reportsRes] = await Promise.all([
                api.fetch<any>("/admin/stats").catch(() => ({})),
                api.fetch<any[]>("/admin/users").catch(() => []),
                api.fetch<any[]>("/projets").catch(() => []),
                api.fetch<any[]>("/admin/activities").catch(() => []),
                api.fetch<any[]>("/admin/projects").catch(() => []),
                api.fetch<any[]>("/admin/stages").catch(() => []),
                api.fetch<any>("/admin/settings").catch(() => null),
                api.fetch<any[]>("/admin/reports").catch(() => []),
            ]);
            
            setDashboardStats([
                { title: "Total Utilisateurs", value: statsRes.users || "0", icon: Users, color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-950/30", tab: "users" },
                { title: "Projets Soumis", value: statsRes.projects || "0", icon: BookOpen, color: "text-purple-600 dark:text-purple-400", bg: "bg-purple-50 dark:bg-purple-950/30", tab: "projects" },
                { title: "Stages Actifs", value: statsRes.stages || "0", icon: Activity, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-950/30", tab: "stages" },
                { title: "Rapports Validés", value: statsRes.reports || "0", icon: FileText, color: "text-orange-600 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-950/30", tab: "reports" },
            ]);
            
            setUsers(usersRes || []);
            setAllProjects(Array.isArray(projRes) ? projRes : []);
            setActivities(activitiesRes || []);
            setProjectsList(adminProjectsRes || []);
            setStagesList(adminStagesRes || []);
            setReportsList(reportsRes || []);
            
            if (settingsRes) {
                setSystemSettings((prev: any) => ({
                    ...prev,
                    ...settingsRes
                }));
            }
        } catch (error) {
            console.error("Erreur lors de la récupération des données", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isAuthenticated && isAdminUser) {
            fetchData();
        }
    }, [isAuthenticated, isAdminUser]);

    const handleDeleteUser = async (id: string) => {
        if (!window.confirm("Êtes-vous sûr de vouloir supprimer cet utilisateur ?")) return;
        try {
            await api.fetch(`/admin/user/${id}`, { method: "DELETE" });
            fetchData();
        } catch (error) {
            console.error("Erreur suppression", error);
            toast.error("Erreur lors de la suppression de l'utilisateur.");
        }
    };

    const handleCreateUser = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.fetch('/auth/register', { method: 'POST', body: newUser });
            toast.success("Utilisateur créé avec succès !");
            setUserModalOpen(false);
            setNewUser({ nom: "", email: "", password: "", role: "etudiant", specialite: "" });
            fetchData();
        } catch (err: any) {
            toast.error(err.message || "Erreur lors de la création de l'utilisateur.");
        }
    };

    const handleValidateProject = async (id: string | number) => {
        try {
            await api.fetch(`/admin/validate/${id}`, { method: 'PUT' });
            toast.success("Projet validé avec succès !");
            fetchData();
        } catch (err: any) {
            toast.error(err.message || "Erreur lors de la validation du projet.");
        }
    };

    const handleDeleteProject = async (id: string | number) => {
        if (!window.confirm("Supprimer ce projet définitivement ? Cette action supprimera également les rapports et suivis associés.")) return;
        try {
            await api.fetch(`/admin/project/${id}`, { method: 'DELETE' });
            toast.success("Projet supprimé !");
            fetchData();
        } catch (err: any) {
            toast.error(err.message || "Erreur lors de la suppression du projet.");
        }
    };

    const handleDeleteStage = async (id: string | number) => {
        if (!window.confirm("Supprimer ce stage définitivement ?")) return;
        try {
            await api.fetch(`/admin/stage/${id}`, { method: 'DELETE' });
            toast.success("Stage supprimé !");
            fetchData();
        } catch (err: any) {
            toast.error(err.message || "Erreur lors de la suppression du stage.");
        }
    };

    const handleValidateStage = async (id: string | number) => {
        try {
            await api.fetch(`/admin/validate-stage/${id}`, { method: 'PUT' });
            toast.success("Stage validé !");
            fetchData();
        } catch (err: any) {
            toast.error(err.message || "Erreur lors de la validation du stage.");
        }
    };

    const handleRejectStage = async (id: string | number) => {
        if (!window.confirm("Refuser ce stage ? Il ne sera pas visible dans la bibliothèque publique.")) return;
        try {
            await api.fetch(`/admin/reject-stage/${id}`, { method: 'PUT' });
            toast.info("Stage refusé !");
            fetchData();
        } catch (err: any) {
            toast.error(err.message || "Erreur lors du rejet du stage.");
        }
    };

    const handleValidateReport = async (id: string | number) => {
        try {
            await api.fetch(`/admin/validate-report/${id}`, { method: 'PUT' });
            toast.success("Rapport validé avec succès !");
            fetchData();
        } catch (err: any) {
            toast.error(err.message || "Erreur lors de la validation du rapport.");
        }
    };

    const handleRejectReport = async (id: string | number) => {
        try {
            await api.fetch(`/admin/reject-report/${id}`, { method: 'PUT' });
            toast.info("Rapport marqué comme non valide.");
            fetchData();
        } catch (err: any) {
            toast.error(err.message || "Erreur lors du rejet du rapport.");
        }
    };

    const handleDeleteReport = async (id: string | number) => {
        if (!window.confirm("Supprimer ce rapport définitivement ? Cette action est irréversible.")) return;
        try {
            await api.fetch(`/admin/report/${id}`, { method: 'DELETE' });
            toast.success("Rapport supprimé avec succès.");
            fetchData();
        } catch (err: any) {
            toast.error(err.message || "Erreur lors de la suppression du rapport.");
        }
    };

    const handleSaveSettings = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.fetch("/admin/settings", {
                method: "PUT",
                body: systemSettings
            });
            toast.success("Paramètres système mis à jour avec succès !");
            fetchData();
        } catch (err: any) {
            toast.error(err.message || "Erreur lors de la mise à jour des paramètres.");
        }
    };

    const getFileUrl = (path: string) => {
        const base = 'http://localhost/php/juin-version-main/backend';
        return path.startsWith('http') ? path : `${base}${path.startsWith('/') ? '' : '/'}${path}`;
    };

    const allowedRoles = ["admin", "administrateur", "developper"];
    if (!isAuthenticated || !user?.role || !allowedRoles.includes(user.role.toLowerCase())) {
        return null;
    }

    return (
        <div className="container mx-auto px-4 py-8 space-y-8 animate-fade-in text-slate-900 dark:text-white">
            {/* Professional Admin Hero Section */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#270e30] to-[#17051f] text-white p-8 md:p-10 border border-purple-500/20 shadow-2xl shadow-purple-500/5">
                <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-pink-500/10 blur-3xl pointer-events-none" />
                
                <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div className="space-y-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-300 border border-purple-500/20">
                            🛡️ Console Globale • Administrateur
                        </span>
                        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-purple-200 bg-clip-text text-transparent">
                            Supervision & Configuration BTS
                        </h1>
                        <p className="text-slate-350 text-base max-w-xl leading-relaxed">
                            Gérez globalement les projets, supervisez les dépôts de rapports, accédez aux analyses statistiques et ajustez les paramètres d'accès de la plateforme.
                        </p>
                        <div className="pt-2 flex gap-4">
                            <Button 
                                onClick={() => navigate('/dashboard')} 
                                variant="outline" 
                                className="bg-transparent hover:bg-white/10 text-white border-white/20 hover:border-white/30 backdrop-blur-sm transition-all duration-300 rounded-xl"
                            >
                                ← Espace Personnel
                            </Button>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 shrink-0 self-stretch md:self-auto justify-end items-end md:items-center">
                        <Button 
                            variant="outline" 
                            className="gap-2 bg-slate-900 border-slate-700 hover:bg-slate-800 text-white w-full sm:w-auto h-12 rounded-xl"
                            onClick={() => setActiveTab("settings")}
                        >
                            <Settings className="h-4 w-4" /> Paramètres
                        </Button>
                        <Button className="gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white w-full sm:w-auto h-12 rounded-xl px-6 shadow-md shadow-purple-500/20" onClick={() => setUserModalOpen(true)}>
                            <UserPlus className="h-4 w-4" /> Nouvel Utilisateur
                        </Button>
                    </div>
                </div>
            </div>

            {/* Interactive Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {dashboardStats.map((stat, index) => (
                    <Card 
                        key={index} 
                        className={`border transition-all duration-300 shadow-md hover:shadow-xl cursor-pointer group rounded-2xl ${
                            activeTab === stat.tab 
                            ? 'border-purple-600 ring-2 ring-purple-600/25 bg-purple-50/20 dark:bg-purple-950/20 shadow-purple-500/5' 
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-purple-500/40'
                        }`}
                        onClick={() => setActiveTab(stat.tab)}
                    >
                        <CardContent className="p-6 flex items-center justify-between">
                            <div className="space-y-1">
                                <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">{stat.title}</p>
                                <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{stat.value}</h3>
                            </div>
                            <div className={`p-4 rounded-2xl ${stat.bg} group-hover:scale-110 transition-transform duration-300`}>
                                <stat.icon className={`h-6 w-6 ${stat.color}`} />
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                <TabsList className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 p-1 rounded-xl h-12 flex justify-start overflow-x-auto w-full gap-1">
                    <TabsTrigger value="overview" className="rounded-lg px-6 text-slate-600 dark:text-slate-400 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-950 data-[state=active]:text-purple-600 dark:data-[state=active]:text-purple-400 data-[state=active]:shadow-sm">Vue d'ensemble</TabsTrigger>
                    <TabsTrigger value="users" className="rounded-lg px-6 text-slate-600 dark:text-slate-400 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-950 data-[state=active]:text-purple-600 dark:data-[state=active]:text-purple-400 data-[state=active]:shadow-sm">Utilisateurs</TabsTrigger>
                    <TabsTrigger value="projects" className="rounded-lg px-6 text-slate-600 dark:text-slate-400 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-950 data-[state=active]:text-purple-600 dark:data-[state=active]:text-purple-400 data-[state=active]:shadow-sm">Projets</TabsTrigger>
                    <TabsTrigger value="stages" className="rounded-lg px-6 text-slate-600 dark:text-slate-400 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-950 data-[state=active]:text-purple-600 dark:data-[state=active]:text-purple-400 data-[state=active]:shadow-sm">Stages</TabsTrigger>
                    <TabsTrigger value="reports" className="rounded-lg px-6 text-slate-600 dark:text-slate-400 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-950 data-[state=active]:text-purple-600 dark:data-[state=active]:text-purple-400 data-[state=active]:shadow-sm">Rapports</TabsTrigger>
                    <TabsTrigger value="analytics" className="rounded-lg px-6 text-slate-600 dark:text-slate-400 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-950 data-[state=active]:text-purple-600 dark:data-[state=active]:text-purple-400 data-[state=active]:shadow-sm">Analyses & Stats</TabsTrigger>
                    <TabsTrigger value="settings" className="rounded-lg px-6 text-slate-600 dark:text-slate-400 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-950 data-[state=active]:text-purple-600 dark:data-[state=active]:text-purple-400 data-[state=active]:shadow-sm">Paramètres</TabsTrigger>
                </TabsList>

                {/* OVERVIEW TAB */}
                <TabsContent value="overview" className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <Card className="lg:col-span-2 shadow-md border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-lg font-bold">
                                    <BarChart className="h-5 w-5 text-purple-600 dark:text-purple-400" /> Activité Récente du Système
                                </CardTitle>
                                <CardDescription className="text-slate-500 dark:text-slate-400">Dernières actions réelles des étudiants et professeurs sur la plateforme.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                                    {activities.map((act, i) => (
                                        <div key={i} className="flex items-start gap-4 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors border border-transparent hover:border-slate-100 dark:hover:border-slate-800">
                                            <div className={`h-2.5 w-2.5 rounded-full mt-1.5 shrink-0 ${act.color || 'bg-slate-400'}`} />
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-baseline gap-2">
                                                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-200">{act.title}</p>
                                                    <span className="text-[10px] text-slate-400 dark:text-slate-555 shrink-0">
                                                        {act.date ? new Date(act.date).toLocaleDateString('fr-FR', {
                                                            day: 'numeric',
                                                            month: 'short',
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        }) : ''}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{act.description}</p>
                                            </div>
                                        </div>
                                    ))}
                                    {activities.length === 0 && (
                                        <div className="text-center py-8 text-slate-500 dark:text-slate-400 text-sm">
                                            Aucune activité récente enregistrée.
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="col-span-1 shadow-md border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-lg font-bold">
                                    <Activity className="h-5 w-5 text-purple-600 dark:text-purple-400" /> Raccourcis Administrateur
                                </CardTitle>
                                <CardDescription className="text-slate-500 dark:text-slate-400">Actions rapides d'administration.</CardDescription>
                            </CardHeader>
                            <CardContent className="grid grid-cols-1 gap-4">
                                
                                {/* Modale: Ajouter Utilisateur */}
                                <Dialog open={userModalOpen} onOpenChange={setUserModalOpen}>
                                    <DialogTrigger asChild>
                                        <Button variant="outline" className="h-16 flex items-center justify-start gap-4 bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 hover:border-purple-500/50 dark:hover:border-purple-500/50 hover:bg-slate-100 dark:hover:bg-slate-900 transition-all rounded-xl shadow-sm">
                                            <div className="p-2.5 rounded-lg bg-blue-100 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400">
                                                <UserPlus className="h-5 w-5" />
                                            </div>
                                            <div className="text-left">
                                                <p className="font-semibold text-sm">Nouvel Utilisateur</p>
                                                <p className="text-[10px] text-slate-500 dark:text-slate-400">Inscrire un compte manuellement</p>
                                            </div>
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                        <DialogHeader>
                                            <DialogTitle>Créer un Nouvel Utilisateur</DialogTitle>
                                            <DialogDescription>Saisissez les informations nécessaires pour configurer le compte.</DialogDescription>
                                        </DialogHeader>
                                        <form onSubmit={handleCreateUser} className="space-y-4">
                                            <div>
                                                <Label>Nom complet</Label>
                                                <Input required className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl" value={newUser.nom} onChange={e => setNewUser({...newUser, nom: e.target.value})} placeholder="Jean Dupont" />
                                            </div>
                                            <div>
                                                <Label>Email</Label>
                                                <Input type="email" required className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl" value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} placeholder="jean@exemple.com" />
                                            </div>
                                            <div>
                                                <Label>Mot de passe</Label>
                                                <Input type="password" required className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} />
                                            </div>
                                            <div>
                                                <Label>Rôle</Label>
                                                <select 
                                                    className="flex h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus-visible:outline-none" 
                                                    value={newUser.role} 
                                                    onChange={e => {
                                                        const newRole = e.target.value;
                                                        setNewUser({
                                                            ...newUser,
                                                            role: newRole,
                                                            specialite: newRole === 'encadrant' ? newUser.specialite : ""
                                                        });
                                                    }}
                                                >
                                                    <option value="etudiant">Étudiant</option>
                                                    <option value="encadrant">Encadrant</option>
                                                    <option value="administrateur">Administrateur</option>
                                                </select>
                                            </div>
                                            {newUser.role === 'encadrant' && (
                                                <div>
                                                    <Label>Spécialité</Label>
                                                    <select 
                                                        className="flex h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus-visible:outline-none" 
                                                        value={newUser.specialite} 
                                                        onChange={e => setNewUser({...newUser, specialite: e.target.value})}
                                                        required
                                                    >
                                                        <option value="">Sélectionnez une spécialité</option>
                                                        <option value="DWFS">DWFS (Digital Web, Full Stack)</option>
                                                        <option value="GMP">GMP (Génie Mécanique Productique)</option>
                                                        <option value="EII">EII (Électronique Informatique Industrielle)</option>
                                                        <option value="CG">CG (Comptabilité Gestion)</option>
                                                    </select>
                                                </div>
                                            )}
                                            <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-500 rounded-xl text-white">Créer le compte</Button>
                                        </form>
                                    </DialogContent>
                                </Dialog>

                                {/* Modale: Valider Projets */}
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button variant="outline" className="h-16 flex items-center justify-start gap-4 bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 hover:border-green-500/50 dark:hover:border-green-500/50 hover:bg-slate-100 dark:hover:bg-slate-900 transition-all rounded-xl shadow-sm">
                                            <div className="p-2.5 rounded-lg bg-green-100 dark:bg-green-500/10 text-green-600 dark:text-green-400">
                                                <BookOpen className="h-5 w-5" />
                                            </div>
                                            <div className="text-left">
                                                <p className="font-semibold text-sm">Validation de Projets</p>
                                                <p className="text-[10px] text-slate-500 dark:text-slate-400">{allProjects.filter(p => ['en_attente', 'attente', 'en_cours'].includes(p.etat)).length} sujet(s) en attente</p>
                                            </div>
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                        <DialogHeader>
                                            <DialogTitle>Projets en attente de validation</DialogTitle>
                                            <DialogDescription>Examinez les sujets soumis par les étudiants pour les valider globalement.</DialogDescription>
                                        </DialogHeader>
                                        <Table>
                                            <TableHeader className="border-slate-200 dark:border-slate-850">
                                                <TableRow className="border-slate-200 dark:border-slate-850 hover:bg-transparent">
                                                    <TableHead className="text-slate-700 dark:text-slate-300">Titre du projet</TableHead>
                                                    <TableHead className="text-slate-700 dark:text-slate-300">Filière</TableHead>
                                                    <TableHead className="text-right text-slate-700 dark:text-slate-300">Actions</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {allProjects.filter(p => ['en_attente', 'attente', 'en_cours'].includes(p.etat)).map(p => (
                                                    <TableRow key={p.id} className="border-slate-200 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-900/30">
                                                        <TableCell className="font-medium text-slate-900 dark:text-slate-200">{p.titre}</TableCell>
                                                        <TableCell className="text-slate-800 dark:text-slate-300">{p.filiere}</TableCell>
                                                        <TableCell className="text-right">
                                                            <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white rounded-lg" onClick={() => handleValidateProject(p.id)}>
                                                                Valider
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                                {allProjects.filter(p => ['en_attente', 'attente', 'en_cours'].includes(p.etat)).length === 0 && (
                                                    <TableRow>
                                                        <TableCell colSpan={3} className="text-center text-slate-500 dark:text-slate-400 py-8">Aucun projet en attente de validation.</TableCell>
                                                    </TableRow>
                                                )}
                                            </TableBody>
                                        </Table>
                                    </DialogContent>
                                </Dialog>

                                {/* Redirection Paramètres */}
                                <Button 
                                    variant="outline" 
                                    className="h-16 flex items-center justify-start gap-4 bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 hover:border-orange-500/50 dark:hover:border-orange-500/50 hover:bg-slate-100 dark:hover:bg-slate-900 transition-all rounded-xl shadow-sm"
                                    onClick={() => setActiveTab("settings")}
                                >
                                    <div className="p-2.5 rounded-lg bg-orange-100 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400">
                                        <Settings className="h-5 w-5" />
                                    </div>
                                    <div className="text-left">
                                        <p className="font-semibold text-sm">Paramètres Système</p>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400">Accéder aux règles générales et quotas</p>
                                    </div>
                                </Button>

                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                {/* USERS TAB */}
                <TabsContent value="users">
                    <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-md">
                        <CardHeader>
                            <CardTitle className="text-xl flex items-center gap-2 font-bold">
                                <Users className="h-5 w-5 text-purple-600 dark:text-purple-400" /> Gestion des Comptes Utilisateurs
                            </CardTitle>
                            <CardDescription className="text-slate-500 dark:text-slate-400">Consultez la liste des utilisateurs inscrits et supprimez des profils si nécessaire.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {loading ? (
                                <p className="text-center text-slate-500 dark:text-slate-400 py-8">Chargement...</p>
                            ) : (
                                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden">
                                    <Table>
                                        <TableHeader className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800">
                                            <TableRow className="hover:bg-transparent border-slate-200 dark:border-slate-800">
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Nom complet</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Adresse Email</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Rôle de l'utilisateur</TableHead>
                                                <TableHead className="text-right text-slate-700 dark:text-slate-300 font-semibold">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {users.map((u) => (
                                                <TableRow key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/30 border-slate-200 dark:border-slate-800">
                                                    <TableCell className="font-semibold text-slate-900 dark:text-slate-200">{u.nom}</TableCell>
                                                    <TableCell className="text-slate-800 dark:text-slate-300">{u.email}</TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className={
                                                            u.role === 'admin' || u.role === 'administrateur' ? 'border-purple-500/30 text-purple-700 dark:text-purple-300 bg-purple-500/5' :
                                                            u.role === 'professeur' || u.role === 'encadrant' ? 'border-blue-500/30 text-blue-700 dark:text-blue-300 bg-blue-500/5' :
                                                            'border-emerald-500/30 text-emerald-700 dark:text-emerald-300 bg-emerald-500/5'
                                                        }>
                                                            {u.role === 'administrateur' ? 'Administrateur' : u.role === 'encadrant' ? `Encadrant ${u.specialite ? `(${u.specialite})` : ''}` : 'Étudiant'}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Button 
                                                            variant="ghost" 
                                                            size="icon" 
                                                            className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                                                            onClick={() => handleDeleteUser(u.id)}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            {users.length === 0 && (
                                                <TableRow>
                                                    <TableCell colSpan={4} className="text-center text-slate-500 py-8">
                                                        Aucun utilisateur inscrit.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* PROJECTS TAB */}
                <TabsContent value="projects">
                    <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-md">
                        <CardHeader>
                            <CardTitle className="text-xl flex items-center gap-2 font-bold">
                                <BookOpen className="h-5 w-5 text-purple-600 dark:text-purple-400" /> Gestion Globale des Projets
                            </CardTitle>
                            <CardDescription className="text-slate-500 dark:text-slate-400">Consultez l'ensemble des sujets soumis, suivez leur état d'avancement et gérez les validations.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {loading ? (
                                <p className="text-center text-slate-500 dark:text-slate-400 py-8">Chargement...</p>
                            ) : (
                                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden overflow-x-auto">
                                    <Table>
                                        <TableHeader className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800">
                                            <TableRow className="hover:bg-transparent border-slate-200 dark:border-slate-800">
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Titre du Projet</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Filière / Année</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Intervenants</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">État d'avancement</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Statut</TableHead>
                                                <TableHead className="text-right text-slate-700 dark:text-slate-300 font-semibold">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {projectsList.map((p) => (
                                                <TableRow key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/30 border-slate-200 dark:border-slate-800">
                                                    <TableCell className="font-semibold text-slate-900 dark:text-slate-200 max-w-xs truncate">{p.titre}</TableCell>
                                                    <TableCell className="text-slate-800 dark:text-slate-300">{p.filiere} • {p.annee}</TableCell>
                                                    <TableCell className="text-xs space-y-0.5 text-slate-600 dark:text-slate-300">
                                                        <p>Étudiant: <span className="font-medium text-slate-900 dark:text-slate-200">{p.etudiant_nom || 'Inconnu'}</span></p>
                                                        <p>Professeur: <span className="font-medium text-purple-600 dark:text-purple-400">{p.encadrant_nom || 'Non assigné'}</span></p>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-16 bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                                                <div className="h-full bg-purple-600" style={{ width: `${p.avancement || 0}%` }} />
                                                            </div>
                                                            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">{p.avancement || 0}%</span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className={
                                                            p.etat === 'valide' || p.etat === 'termine' ? 'border-green-500/30 text-green-700 dark:text-green-400 bg-green-500/5' :
                                                            p.etat === 'refuse' ? 'border-red-500/30 text-red-700 dark:text-red-400 bg-red-500/5' :
                                                            'border-amber-500/30 text-amber-700 dark:text-amber-400 bg-amber-500/5'
                                                        }>
                                                            {p.etat === 'valide' ? 'Validé' : p.etat === 'termine' ? 'Terminé' : p.etat === 'refuse' ? 'Refusé' : 'En attente'}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-right space-x-1 whitespace-nowrap">
                                                        {['en_attente', 'attente', 'en_cours'].includes(p.etat) && (
                                                            <Button 
                                                                size="sm" 
                                                                className="bg-green-600 hover:bg-green-700 text-white rounded-lg"
                                                                onClick={() => handleValidateProject(p.id)}
                                                            >
                                                                Valider
                                                            </Button>
                                                        )}
                                                        <Button 
                                                            variant="ghost" 
                                                            size="icon" 
                                                            className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                                                            onClick={() => handleDeleteProject(p.id)}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            {projectsList.length === 0 && (
                                                <TableRow>
                                                    <TableCell colSpan={6} className="text-center text-slate-550 py-8">
                                                        Aucun projet soumis.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* STAGES TAB */}
                <TabsContent value="stages">
                    <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-md">
                        <CardHeader>
                            <CardTitle className="text-xl flex items-center gap-2 font-bold">
                                <Activity className="h-5 w-5 text-purple-600 dark:text-purple-400" /> Gestion Globale des Stages
                            </CardTitle>
                            <CardDescription className="text-slate-500 dark:text-slate-400">Supervisez les stages déclarés par les étudiants en entreprise.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {loading ? (
                                <p className="text-center text-slate-500 dark:text-slate-400 py-8">Chargement...</p>
                            ) : (
                                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden overflow-x-auto">
                                    <Table>
                                        <TableHeader className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800">
                                            <TableRow className="hover:bg-transparent border-slate-200 dark:border-slate-800">
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Entreprise</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Ville & Durée</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Domaine d'activité</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Étudiant</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Statut</TableHead>
                                                <TableHead className="text-right text-slate-700 dark:text-slate-300 font-semibold">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {stagesList.map((s) => (
                                                <TableRow key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/30 border-slate-200 dark:border-slate-800">
                                                    <TableCell className="font-semibold text-slate-900 dark:text-slate-200">{s.entreprise}</TableCell>
                                                    <TableCell className="text-slate-800 dark:text-slate-300">{s.ville} ({s.duree})</TableCell>
                                                    <TableCell className="text-slate-800 dark:text-slate-300">{s.domaine} • {s.annee}</TableCell>
                                                    <TableCell className="text-xs font-medium text-slate-900 dark:text-slate-200">{s.etudiant_nom || 'Inconnu'}</TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className={
                                                            s.etat === 'valide' ? 'border-green-500/30 text-green-700 dark:text-green-400 bg-green-500/5' :
                                                            s.etat === 'refuse' ? 'border-red-500/30 text-red-700 dark:text-red-400 bg-red-500/5' :
                                                            'border-amber-500/30 text-amber-700 dark:text-amber-400 bg-amber-500/5'
                                                        }>
                                                            {s.etat === 'valide' ? 'Validé' : s.etat === 'refuse' ? 'Refusé' : 'En attente'}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-right space-x-1 whitespace-nowrap">
                                                        {s.etat === 'attente' && (
                                                            <>
                                                                <Button 
                                                                    size="sm" 
                                                                    className="bg-green-600 hover:bg-green-700 text-white rounded-lg"
                                                                    onClick={() => handleValidateStage(s.id)}
                                                                >
                                                                    Valider
                                                                </Button>
                                                                <Button 
                                                                    size="sm" 
                                                                    variant="outline"
                                                                    className="border-red-500/30 text-red-650 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg"
                                                                    onClick={() => handleRejectStage(s.id)}
                                                                >
                                                                    Refuser
                                                                </Button>
                                                            </>
                                                        )}
                                                        <Button 
                                                            variant="ghost" 
                                                            size="icon" 
                                                            className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                                                            onClick={() => handleDeleteStage(s.id)}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            {stagesList.length === 0 && (
                                                <TableRow>
                                                    <TableCell colSpan={6} className="text-center text-slate-500 py-8">
                                                        Aucun stage déclaré.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* REPORTS TAB */}
                <TabsContent value="reports">
                    <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-md">
                        <CardHeader>
                            <CardTitle className="text-xl flex items-center gap-2 font-bold">
                                <FileText className="h-5 w-5 text-purple-600 dark:text-purple-400" /> Gestion Globale des Rapports
                            </CardTitle>
                            <CardDescription className="text-slate-500 dark:text-slate-400">
                                Téléchargez, validez, rejetez ou supprimez tous les rapports déposés par les étudiants.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {loading ? (
                                <p className="text-center text-slate-500 dark:text-slate-400 py-8">Chargement...</p>
                            ) : (
                                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden overflow-x-auto">
                                    <Table>
                                        <TableHeader className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800">
                                            <TableRow className="hover:bg-transparent border-slate-200 dark:border-slate-800">
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Titre du Rapport</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Type</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Étudiant</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Sujet Associé</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Date dépôt</TableHead>
                                                <TableHead className="text-slate-700 dark:text-slate-300 font-semibold">Statut</TableHead>
                                                <TableHead className="text-right text-slate-700 dark:text-slate-300 font-semibold">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {reportsList.map((rep) => (
                                                <TableRow key={rep.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/30 border-slate-200 dark:border-slate-800">
                                                    <TableCell className="font-semibold text-slate-900 dark:text-slate-200 max-w-xs truncate">{rep.titre}</TableCell>
                                                    <TableCell className="capitalize text-slate-300">
                                                        <Badge variant="outline" className={
                                                            rep.type === 'projet' ? 'border-purple-500/30 text-purple-700 dark:text-purple-300 bg-purple-500/5' : 'border-blue-500/30 text-blue-700 dark:text-blue-300 bg-blue-500/5'
                                                        }>
                                                            {rep.type}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-slate-800 dark:text-slate-300 text-xs">
                                                        <p className="font-semibold text-slate-900 dark:text-slate-200">{rep.etudiant_nom || 'Inconnu'}</p>
                                                        <p className="text-[10px] text-slate-500 dark:text-slate-400">{rep.etudiant_email}</p>
                                                    </TableCell>
                                                    <TableCell className="text-slate-800 dark:text-slate-300 max-w-xs truncate">
                                                        {rep.type === 'projet' ? (
                                                            <span className="text-xs text-purple-600 dark:text-purple-400">💻 Proj: {rep.projet_titre || 'Non spécifié'}</span>
                                                        ) : (
                                                            <span className="text-xs text-blue-600 dark:text-blue-400">🏢 Stage: {rep.stage_entreprise || 'Non spécifié'}</span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-slate-500 dark:text-slate-400 text-xs">
                                                        {rep.date_depot ? new Date(rep.date_depot).toLocaleDateString('fr-FR') : ''}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className={
                                                            rep.statut === 'valide' ? 'border-green-500/30 text-green-700 dark:text-green-400 bg-green-500/5' :
                                                            rep.statut === 'non_valide' ? 'border-red-500/30 text-red-700 dark:text-red-400 bg-red-500/5' :
                                                            'border-amber-500/30 text-amber-700 dark:text-amber-400 bg-amber-500/5'
                                                        }>
                                                            {rep.statut === 'valide' ? 'Validé' : rep.statut === 'non_valide' ? 'Rejeté' : 'En attente'}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-right space-x-1 whitespace-nowrap">
                                                        {rep.chemin_fichier && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white rounded-lg shadow-sm"
                                                                onClick={() => window.open(getFileUrl(rep.chemin_fichier), '_blank')}
                                                            >
                                                                <Download className="w-3.5 h-3.5 mr-1" /> Télécharger
                                                            </Button>
                                                        )}
                                                        {rep.statut === 'en_attente' && !String(rep.id).startsWith("orphan_") && (
                                                             <>
                                                                 <Button 
                                                                     size="sm" 
                                                                     className="bg-green-600 hover:bg-green-700 text-white rounded-lg"
                                                                     onClick={() => handleValidateReport(rep.id)}
                                                                 >
                                                                     Valider
                                                                 </Button>
                                                                 <Button 
                                                                     size="sm" 
                                                                     variant="outline"
                                                                     className="border-red-500/30 text-red-650 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg"
                                                                     onClick={() => handleRejectReport(rep.id)}
                                                                 >
                                                                     Rejeter
                                                                 </Button>
                                                             </>
                                                         )}
                                                        <Button 
                                                            variant="ghost" 
                                                            size="icon" 
                                                            className="text-red-550 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                                                            onClick={() => handleDeleteReport(rep.id)}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            {reportsList.length === 0 && (
                                                <TableRow>
                                                    <TableCell colSpan={7} className="text-center text-slate-500 py-8">
                                                        Aucun rapport téléversé.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* STATS TAB */}
                <TabsContent value="analytics">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Left Card: Projects Status Breakdown */}
                        <Card className="col-span-1 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-md">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2 font-bold">
                                    <TrendingUp className="h-5 w-5 text-purple-600 dark:text-purple-400" /> État des Projets
                                </CardTitle>
                                <CardDescription className="text-slate-500 dark:text-slate-400">Répartition par statut de projet</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {(() => {
                                    const projValides = projectsList.filter(p => p.etat === 'valide').length;
                                    const projAttente = projectsList.filter(p => ['en_attente', 'attente'].includes(p.etat)).length;
                                    const projEnCours = projectsList.filter(p => p.etat === 'en_cours').length;
                                    const projRefuses = projectsList.filter(p => p.etat === 'refuse').length;
                                    const projTermines = projectsList.filter(p => p.etat === 'termine').length;
                                    const total = projectsList.length || 1;

                                    const stats = [
                                        { label: "Projets Terminés", count: projTermines, color: "bg-green-500", border: "border-green-500/20" },
                                        { label: "Projets Validés / En cours", count: projValides + projEnCours, color: "bg-purple-500", border: "border-purple-500/20" },
                                        { label: "Projets En Attente", count: projAttente, color: "bg-amber-500", border: "border-amber-500/20" },
                                        { label: "Projets Refusés", count: projRefuses, color: "bg-red-500", border: "border-red-500/20" },
                                    ];

                                    return stats.map((st, i) => {
                                        const pct = (st.count / total) * 100;
                                        return (
                                            <div key={i} className="space-y-1.5">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-slate-650 dark:text-slate-300 font-semibold">{st.label}</span>
                                                    <span className="font-bold text-slate-900 dark:text-white">{st.count} ({pct.toFixed(0)}%)</span>
                                                </div>
                                                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-200/50 dark:border-slate-700/50">
                                                    <div className={`h-full ${st.color} rounded-full transition-all duration-1000`} style={{ width: `${pct}%` }} />
                                                </div>
                                            </div>
                                        );
                                    });
                                })()}
                            </CardContent>
                        </Card>

                        {/* Middle Card: Projects Filière Breakdown */}
                        <Card className="col-span-1 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-md">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2 font-bold">
                                    <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" /> Répartition par Filière
                                </CardTitle>
                                <CardDescription className="text-slate-500 dark:text-slate-400">Projets classés par filières BTS</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {(() => {
                                    const filieres = ['DWFS', 'CG', 'EII', 'GMP'];
                                    const total = projectsList.length || 1;

                                    return filieres.map((f, i) => {
                                        const count = projectsList.filter(p => p.filiere === f).length;
                                        const pct = (count / total) * 100;
                                        const colors = ['bg-indigo-500', 'bg-blue-500', 'bg-emerald-500', 'bg-orange-500'];
                                        return (
                                            <div key={i} className="space-y-1.5">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-slate-650 dark:text-slate-300 font-bold tracking-wider">{f}</span>
                                                    <span className="font-bold text-slate-900 dark:text-white">{count} {count > 1 ? 'projets' : 'projet'} ({pct.toFixed(0)}%)</span>
                                                </div>
                                                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-200/50 dark:border-slate-700/50">
                                                    <div className={`h-full ${colors[i % colors.length]} rounded-full transition-all duration-1000`} style={{ width: `${pct}%` }} />
                                                </div>
                                            </div>
                                        );
                                    });
                                })()}
                            </CardContent>
                        </Card>

                        {/* Right Card: Users and Roles breakdown */}
                        <Card className="col-span-1 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-md">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2 font-bold">
                                    <Users className="h-5 w-5 text-emerald-600 dark:text-emerald-400" /> Comptes & Rôles Actifs
                                </CardTitle>
                                <CardDescription className="text-slate-500 dark:text-slate-400">Répartition des comptes créés</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                {(() => {
                                    const totalStudents = users.filter(u => u.role === 'etudiant').length;
                                    const totalProfs = users.filter(u => u.role === 'encadrant' || u.role === 'professeur').length;
                                    const totalAdmins = users.filter(u => u.role === 'admin' || u.role === 'administrateur').length;
                                    const total = users.length || 1;

                                    const roles = [
                                        { name: "Étudiants", count: totalStudents, pct: (totalStudents / total) * 100, color: "bg-green-500", icon: Users },
                                        { name: "Encadrants (Professeurs)", count: totalProfs, pct: (totalProfs / total) * 100, color: "bg-blue-500", icon: Activity },
                                        { name: "Administrateurs", count: totalAdmins, pct: (totalAdmins / total) * 100, color: "bg-purple-500", icon: Settings2 },
                                    ];

                                    return (
                                        <div className="space-y-4">
                                            {roles.map((r, i) => (
                                                <div key={i} className="flex items-center gap-4 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/20">
                                                    <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 shrink-0">
                                                        <r.icon className="h-5 w-5" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex justify-between items-baseline">
                                                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{r.name}</p>
                                                            <span className="text-xs font-bold text-slate-500 dark:text-slate-450">{r.count} ({r.pct.toFixed(0)}%)</span>
                                                        </div>
                                                        <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
                                                            <div className={`h-full ${r.color} rounded-full`} style={{ width: `${r.pct}%` }} />
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    );
                                })()}
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                {/* SETTINGS TAB */}
                <TabsContent value="settings">
                    <form onSubmit={handleSaveSettings} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Card 1: Configuration Générale */}
                            <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-md">
                                <CardHeader>
                                    <CardTitle className="text-lg flex items-center gap-2 font-bold">
                                        <Globe className="h-5 w-5 text-purple-600 dark:text-purple-400" /> Configuration Générale
                                    </CardTitle>
                                    <CardDescription className="text-slate-500 dark:text-slate-400">Configurez l'identité visuelle et l'année scolaire de la plateforme.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label className="text-slate-700 dark:text-slate-300 font-semibold">Nom de la Plateforme</Label>
                                        <Input 
                                            required 
                                            className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus-visible:ring-purple-500 rounded-xl"
                                            value={systemSettings.nom_plateforme || ''} 
                                            onChange={e => setSystemSettings({...systemSettings, nom_plateforme: e.target.value})} 
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-slate-700 dark:text-slate-300 font-semibold">Année Universitaire</Label>
                                        <Input 
                                            required 
                                            className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus-visible:ring-purple-500 rounded-xl"
                                            value={systemSettings.annee_scolaire || ''} 
                                            onChange={e => setSystemSettings({...systemSettings, annee_scolaire: e.target.value})} 
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-slate-700 dark:text-slate-300 font-semibold">Email de Contact Administrateur</Label>
                                        <Input 
                                            type="email"
                                            required 
                                            className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus-visible:ring-purple-500 rounded-xl"
                                            value={systemSettings.email_contact || 'admin@pfehub.com'} 
                                            onChange={e => setSystemSettings({...systemSettings, email_contact: e.target.value})} 
                                        />
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Card 2: Contrôle d'Accès */}
                            <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-md">
                                <CardHeader>
                                    <CardTitle className="text-lg flex items-center gap-2 font-bold">
                                        <Lock className="h-5 w-5 text-blue-600 dark:text-blue-400" /> Contrôles d'Accès
                                    </CardTitle>
                                    <CardDescription className="text-slate-500 dark:text-slate-400">Contrôlez les inscriptions et l'accessibilité des étudiants.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label className="text-slate-700 dark:text-slate-300 font-semibold">Période de soumission des projets</Label>
                                        <select 
                                            className="flex h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                                            value={systemSettings.periode_soumission || 'Ouverte'}
                                            onChange={e => setSystemSettings({...systemSettings, periode_soumission: e.target.value})}
                                        >
                                            <option value="Ouverte">Ouverte (Les étudiants peuvent proposer des sujets)</option>
                                            <option value="Fermée">Fermée (Dépôts de projets désactivés)</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-slate-700 dark:text-slate-300 font-semibold">Autoriser les Inscriptions Étudiant</Label>
                                        <select 
                                            className="flex h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                                            value={systemSettings.autoriser_inscriptions || 'Oui'}
                                            onChange={e => setSystemSettings({...systemSettings, autoriser_inscriptions: e.target.value})}
                                        >
                                            <option value="Oui">Oui (Inscription publique activée)</option>
                                            <option value="Non">Non (Comptes créés uniquement par l'admin)</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-slate-700 dark:text-slate-300 font-semibold">Mode Maintenance</Label>
                                        <select 
                                            className="flex h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                                            value={systemSettings.mode_maintenance || 'Non'}
                                            onChange={e => setSystemSettings({...systemSettings, mode_maintenance: e.target.value})}
                                        >
                                            <option value="Non">Désactivé (Plateforme ouverte)</option>
                                            <option value="Oui">Actif (Accès restreint aux administrateurs)</option>
                                        </select>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Card 3: Limites et Fichiers */}
                            <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-md">
                                <CardHeader>
                                    <CardTitle className="text-lg flex items-center gap-2 font-bold">
                                        <ShieldAlert className="h-5 w-5 text-orange-650 dark:text-orange-400" /> Quotas & Téléchargements
                                    </CardTitle>
                                    <CardDescription className="text-slate-500 dark:text-slate-400">Paramétrez les limitations de téléversement et les rapports.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label className="text-slate-700 dark:text-slate-300 font-semibold">Limite de rapports par projet/stage</Label>
                                        <Input 
                                            type="number"
                                            required 
                                            className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus-visible:ring-purple-500 rounded-xl"
                                            value={systemSettings.limite_rapports || '3'} 
                                            onChange={e => setSystemSettings({...systemSettings, limite_rapports: e.target.value})} 
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-slate-700 dark:text-slate-300 font-semibold">Taille maximale autorisée pour un fichier (Mo)</Label>
                                        <Input 
                                            type="number"
                                            required 
                                            className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus-visible:ring-purple-500 rounded-xl"
                                            value={systemSettings.taille_max_rapport || '10'} 
                                            onChange={e => setSystemSettings({...systemSettings, taille_max_rapport: e.target.value})} 
                                        />
                                    </div>
                                    <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-3 bg-slate-50 dark:bg-slate-900/20 text-xs text-slate-500 dark:text-slate-400 space-y-1">
                                        <p className="font-semibold text-slate-800 dark:text-slate-300">💡 Remarque de sécurité :</p>
                                        <p>La taille maximale s'applique lors du téléversement applicatif. Assurez-vous que le fichier `php.ini` autorise des fichiers de taille similaire.</p>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Card 4: Diagnostics */}
                            <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-md">
                                <CardHeader>
                                    <CardTitle className="text-lg flex items-center gap-2 font-bold">
                                        <Database className="h-5 w-5 text-emerald-600 dark:text-emerald-400" /> Diagnostics Système
                                    </CardTitle>
                                    <CardDescription className="text-slate-500 dark:text-slate-400">État technique de l'application et statistiques.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3.5 text-sm text-slate-700 dark:text-slate-300">
                                    <div className="flex justify-between border-b border-slate-100 dark:border-slate-900 pb-2">
                                        <span className="text-slate-500 dark:text-slate-400">Environnement PHP</span>
                                        <span className="font-semibold text-slate-900 dark:text-slate-250">v8.3 (Apache/XAMPP)</span>
                                    </div>
                                    <div className="flex justify-between border-b border-slate-100 dark:border-slate-900 pb-2">
                                        <span className="text-slate-500 dark:text-slate-400">Base de données</span>
                                        <span className="font-semibold text-slate-900 dark:text-slate-250">MySQL 8.4 (InnoDB)</span>
                                    </div>
                                    <div className="flex justify-between border-b border-slate-100 dark:border-slate-900 pb-2">
                                        <span className="text-slate-500 dark:text-slate-400">Version API</span>
                                        <span className="font-semibold text-slate-900 dark:text-slate-250">v1.2-stable</span>
                                    </div>
                                    <div className="pt-2 text-xs text-slate-500 dark:text-slate-400 space-y-1">
                                        <p>Comptes Utilisateurs : <strong className="text-slate-900 dark:text-slate-200">{users.length}</strong></p>
                                        <p>Sujets PFE Soumis : <strong className="text-slate-900 dark:text-slate-200">{projectsList.length}</strong></p>
                                        <p>Fichiers PDF Stockés : <strong className="text-slate-900 dark:text-slate-200">{reportsList.length}</strong></p>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        <div className="flex justify-end pt-2">
                            <Button 
                                type="submit" 
                                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-xl h-12 px-8 font-semibold shadow-lg shadow-purple-600/20 transition-all duration-300"
                            >
                                Enregistrer les Paramètres
                            </Button>
                        </div>
                    </form>
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default Admin;
