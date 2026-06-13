import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ProjectForm } from "@/components/forms/ProjectForm";
import { StageForm } from "@/components/forms/StageForm";
import { SuiviForm } from "@/components/forms/SuiviForm";
import { ReportUploadForm } from "@/components/forms/ReportUploadForm";
import { api } from "@/lib/api";
import { getReportFileUrl } from "@/lib/uploadReport";
import { Badge } from "@/components/ui/badge";
import { Sparkles, BookOpen, Briefcase, Activity, Plus, FileText, ExternalLink, GraduationCap } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const Dashboard = () => {
    const { user, isAuthenticated, logout } = useAuth();
    const navigate = useNavigate();
    const [myProjects, setMyProjects] = useState<any[]>([]);
    const [myStages, setMyStages] = useState<any[]>([]);
    const [mySuivis, setMySuivis] = useState<any[]>([]);
    const [myReports, setMyReports] = useState<any[]>([]);
    const [isProjectDialogOpen, setIsProjectDialogOpen] = useState(false);
    const [isStageDialogOpen, setIsStageDialogOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("projects");
    
    const visibleProjects = myProjects.filter(p => !['refuse', 'refusé'].includes(p.etat));

    const fetchMyData = () => {
        setIsLoading(true);
        Promise.all([
            api.fetch<any>('/projets/mine')
                .then(data => setMyProjects(Array.isArray(data) ? data : []))
                .catch(() => setMyProjects([])),
            api.fetch<any>('/stages/mine')
                .then(data => setMyStages(Array.isArray(data) ? data : []))
                .catch(() => setMyStages([])),
            api.fetch<any>('/suivi')
                .then(data => setMySuivis(Array.isArray(data) ? data : []))
                .catch(() => setMySuivis([])),
            api.fetch<any[]>('/rapports/mine')
                .then(data => setMyReports(Array.isArray(data) ? data : []))
                .catch(() => setMyReports([]))
        ]).finally(() => setIsLoading(false));
    };

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/auth');
            return;
        }
        fetchMyData();
    }, [isAuthenticated, navigate]);

    if (!user || isLoading) {
        return (
            <div className="container py-8 flex items-center justify-center min-h-[60vh]">
                <div className="text-center space-y-4">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                    <p className="text-muted-foreground">Chargement de votre espace...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="container py-8 space-y-8 animate-fade-in">
            {/* Hero Section */}
            {user.role === 'etudiant' && (
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#12102e] to-[#0f0e20] text-white p-8 md:p-10 border border-indigo-500/20 shadow-2xl shadow-indigo-500/5">
                    {/* Decorative glowing gradient blobs */}
                    <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
                    <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />
                    
                    <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
                        {/* Left Info */}
                        <div className="lg:col-span-2 space-y-4">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                                🎓 Espace Étudiant PFE
                            </span>
                            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
                                Bonjour, {user.nom} 👋
                            </h1>
                            <p className="text-slate-400 text-base max-w-xl leading-relaxed">
                                Bienvenue sur votre portail universitaire. Suivez l'avancement de votre Projet de Fin d'Études, collaborez avec votre encadrant et déposez vos rapports en toute simplicité.
                            </p>
                            <div className="pt-2 flex gap-4">
                                <Button 
                                    onClick={logout} 
                                    variant="outline" 
                                    className="bg-transparent hover:bg-white/10 text-white border-white/20 hover:border-white/30 backdrop-blur-sm transition-all duration-300 rounded-xl"
                                >
                                    Déconnexion
                                </Button>
                            </div>
                        </div>

                        {/* Right Summary */}
                        <div className="flex flex-col gap-4 bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-md justify-center text-center">
                            <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider font-mono">Espace Académique</div>
                            <div className="text-indigo-300 font-bold flex items-center justify-center gap-2 text-sm bg-indigo-500/10 border border-indigo-500/20 py-2 rounded-xl">
                                PORTAIL BTS • PFE
                            </div>
                            <p className="text-[11px] text-slate-400">Cliquez sur les grandes cartes de statistiques ci-dessous pour gérer vos projets, stages et rapports.</p>
                        </div>
                    </div>
                </div>
            )}

            {user.role === 'encadrant' && (
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#0a1e36] to-[#071322] text-white p-8 md:p-10 border border-blue-500/20 shadow-2xl shadow-blue-500/5">
                    <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
                    <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />
                    
                    <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
                        <div className="lg:col-span-2 space-y-4">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-300 border border-blue-500/20">
                                👨‍🏫 Espace Encadrant • Professeur
                            </span>
                            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-blue-200 bg-clip-text text-transparent">
                                Bonjour, Prof. {user.nom} 👋
                            </h1>
                            <p className="text-slate-400 text-base max-w-xl leading-relaxed">
                                Suivez vos étudiants attribués, pilotez les avancements des projets en temps réel, communiquez via le chat et validez les rapports déposés.
                            </p>
                            <div className="pt-2 flex flex-wrap gap-4">
                                <Button 
                                    onClick={() => navigate('/professor')} 
                                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-medium shadow-md shadow-blue-500/20 transition-all duration-300 rounded-xl px-6"
                                >
                                    Accéder à mon Espace Encadrant →
                                </Button>
                                <Button 
                                    onClick={logout} 
                                    variant="outline" 
                                    className="bg-transparent hover:bg-white/10 text-white border-white/20 hover:border-white/30 backdrop-blur-sm transition-all duration-300 rounded-xl"
                                >
                                    Déconnexion
                                </Button>
                            </div>
                        </div>

                        <div className="flex flex-col gap-4 bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-md justify-center text-center">
                            <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Statut de connexion</div>
                            <div className="text-emerald-400 font-bold flex items-center justify-center gap-2 text-sm bg-emerald-500/10 border border-emerald-500/20 py-2 rounded-xl">
                                <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping" />
                                SESSION ACTIVE
                            </div>
                            <p className="text-[11px] text-slate-400">Pour gérer vos étudiants et valider les projets, veuillez cliquer sur le bouton d'accès.</p>
                        </div>
                    </div>
                </div>
            )}

            {user.role === 'administrateur' && (
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#270e30] to-[#17051f] text-white p-8 md:p-10 border border-purple-500/20 shadow-2xl shadow-purple-500/5">
                    <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />
                    <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-pink-500/10 blur-3xl pointer-events-none" />
                    
                    <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
                        <div className="lg:col-span-2 space-y-4">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-300 border border-purple-500/20">
                                🛡️ Administration • Contrôle
                            </span>
                            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-purple-200 bg-clip-text text-transparent">
                                Bonjour, {user.nom} 👋
                            </h1>
                            <p className="text-slate-400 text-base max-w-xl leading-relaxed">
                                Supervision de la plateforme BTS : création et gestion des comptes utilisateurs, statistiques en temps réel et validation globale des soutenances.
                            </p>
                            <div className="pt-2 flex flex-wrap gap-4">
                                <Button 
                                    onClick={() => navigate('/admin')} 
                                    className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-medium shadow-md shadow-purple-500/20 transition-all duration-300 rounded-xl px-6"
                                >
                                    Accéder au Panneau d'Administration →
                                </Button>
                                <Button 
                                    onClick={logout} 
                                    variant="outline" 
                                    className="bg-transparent hover:bg-white/10 text-white border-white/20 hover:border-white/30 backdrop-blur-sm transition-all duration-300 rounded-xl"
                                >
                                    Déconnexion
                                </Button>
                            </div>
                        </div>

                        <div className="flex flex-col gap-4 bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-md justify-center text-center">
                            <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Statut Privilège</div>
                            <div className="text-purple-300 font-bold flex items-center justify-center gap-2 text-sm bg-purple-500/10 border border-purple-500/20 py-2 rounded-xl">
                                ACCÈS CONTRÔLEUR TOTAL
                            </div>
                            <p className="text-[11px] text-slate-400">Pour ajouter un utilisateur ou configurer le système, cliquez sur le bouton d'accès direct.</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Student Interactive Large Stats Cards */}
            {user.role === 'etudiant' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    {/* 1. Mes Projets */}
                    <div 
                        className={`cursor-pointer group relative overflow-hidden rounded-2xl p-6 transition-all duration-300 border bg-white dark:bg-slate-950 flex flex-col justify-between h-40 shadow-sm hover:shadow-xl ${
                            activeTab === 'projects' 
                            ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-gradient-to-br from-white to-indigo-50/20 dark:from-slate-950 dark:to-indigo-950/10' 
                            : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400/50'
                        }`}
                        onClick={() => setActiveTab('projects')}
                    >
                        <div className="flex justify-between items-start">
                            <div className="space-y-1">
                                <span className="text-sm font-semibold tracking-tight text-slate-500 dark:text-slate-400">Mes Projets</span>
                                <div className="text-xs text-muted-foreground">Projets de fin d'études</div>
                            </div>
                            <div className={`p-3 rounded-xl transition-colors duration-300 ${activeTab === 'projects' ? 'bg-indigo-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-indigo-500 group-hover:text-white'}`}>
                                <BookOpen className="w-5 h-5" />
                            </div>
                        </div>
                        <div>
                            <div className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-baseline gap-2">
                                {visibleProjects.length}
                            </div>
                            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1 mt-2">
                                Gérer mes projets {activeTab === 'projects' ? '• Sélectionné' : '→'}
                            </span>
                        </div>
                    </div>

                    {/* 2. Mes Stages */}
                    <div 
                        className={`cursor-pointer group relative overflow-hidden rounded-2xl p-6 transition-all duration-300 border bg-white dark:bg-slate-950 flex flex-col justify-between h-40 shadow-sm hover:shadow-xl ${
                            activeTab === 'stages' 
                            ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-gradient-to-br from-white to-emerald-50/20 dark:from-slate-950 dark:to-emerald-950/10' 
                            : 'border-slate-200 dark:border-slate-800 hover:border-emerald-400/50'
                        }`}
                        onClick={() => setActiveTab('stages')}
                    >
                        <div className="flex justify-between items-start">
                            <div className="space-y-1">
                                <span className="text-sm font-semibold tracking-tight text-slate-500 dark:text-slate-400">Mes Stages</span>
                                <div className="text-xs text-muted-foreground">Stages en entreprise</div>
                            </div>
                            <div className={`p-3 rounded-xl transition-colors duration-300 ${activeTab === 'stages' ? 'bg-emerald-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-emerald-500 group-hover:text-white'}`}>
                                <Briefcase className="w-5 h-5" />
                            </div>
                        </div>
                        <div>
                            <div className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-baseline gap-2">
                                {myStages.length}
                            </div>
                            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-2">
                                Gérer mes stages {activeTab === 'stages' ? '• Sélectionné' : '→'}
                            </span>
                        </div>
                    </div>

                    {/* 3. Suivi Hebdomadaire */}
                    <div 
                        className={`cursor-pointer group relative overflow-hidden rounded-2xl p-6 transition-all duration-300 border bg-white dark:bg-slate-950 flex flex-col justify-between h-40 shadow-sm hover:shadow-xl ${
                            activeTab === 'suivi' 
                            ? 'border-amber-500 ring-2 ring-amber-500/20 bg-gradient-to-br from-white to-amber-50/20 dark:from-slate-950 dark:to-amber-950/10' 
                            : 'border-slate-200 dark:border-slate-800 hover:border-amber-400/50'
                        }`}
                        onClick={() => setActiveTab('suivi')}
                    >
                        <div className="flex justify-between items-start">
                            <div className="space-y-1">
                                <span className="text-sm font-semibold tracking-tight text-slate-500 dark:text-slate-400">Suivi Hebdo</span>
                                <div className="text-xs text-muted-foreground">Progression et rapports</div>
                            </div>
                            <div className={`p-3 rounded-xl transition-colors duration-300 ${activeTab === 'suivi' ? 'bg-amber-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-amber-500 group-hover:text-white'}`}>
                                <Activity className="w-5 h-5" />
                            </div>
                        </div>
                        <div>
                            <div className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-baseline gap-2">
                                {mySuivis.length}
                            </div>
                            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1 mt-2">
                                Gérer mon suivi {activeTab === 'suivi' ? '• Sélectionné' : '→'}
                            </span>
                        </div>
                    </div>

                    {/* 4. Mes Rapports */}
                    <div 
                        className={`cursor-pointer group relative overflow-hidden rounded-2xl p-6 transition-all duration-300 border bg-white dark:bg-slate-950 flex flex-col justify-between h-40 shadow-sm hover:shadow-xl ${
                            activeTab === 'rapports' 
                            ? 'border-purple-500 ring-2 ring-purple-500/20 bg-gradient-to-br from-white to-purple-50/20 dark:from-slate-950 dark:to-purple-950/10' 
                            : 'border-slate-200 dark:border-slate-800 hover:border-purple-400/50'
                        }`}
                        onClick={() => setActiveTab('rapports')}
                    >
                        <div className="flex justify-between items-start">
                            <div className="space-y-1">
                                <span className="text-sm font-semibold tracking-tight text-slate-500 dark:text-slate-400">Mes Rapports</span>
                                <div className="text-xs text-muted-foreground">Dépôt de rapports PDF</div>
                            </div>
                            <div className={`p-3 rounded-xl transition-colors duration-300 ${activeTab === 'rapports' ? 'bg-purple-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-purple-500 group-hover:text-white'}`}>
                                <FileText className="w-5 h-5" />
                            </div>
                        </div>
                        <div>
                            <div className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-baseline gap-2">
                                {myReports.length}
                            </div>
                            <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 flex items-center gap-1 mt-2">
                                Déposer un rapport {activeTab === 'rapports' ? '• Sélectionné' : '→'}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {user.role === 'etudiant' && (
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
                        <TabsList className="bg-background border p-1 rounded-xl h-12">
                            <TabsTrigger value="projects" className="px-6 gap-2"><BookOpen className="w-4 h-4" /> Mes Projets</TabsTrigger>
                            <TabsTrigger value="stages" className="px-6 gap-2"><Briefcase className="w-4 h-4" /> Mes Stages</TabsTrigger>
                            <TabsTrigger value="suivi" className="px-6 gap-2"><Activity className="w-4 h-4" /> Suivi</TabsTrigger>
                            <TabsTrigger value="rapports" className="px-6 gap-2"><FileText className="w-4 h-4" /> Mes Rapports</TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent value="projects" className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Summary Card */}
                            <Card className="md:col-span-1 bg-gradient-to-br from-blue-50 to-white dark:from-slate-900 dark:to-slate-800 border-none shadow-md">
                                <CardHeader>
                                    <CardTitle className="text-lg">Statut Actuel</CardTitle>
                                    <CardDescription>Vos soumissions de projets</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-4xl font-bold text-primary mb-2">{visibleProjects.length}</div>
                                    <p className="text-sm text-muted-foreground">Projet(s) soumis cette année</p>

                                    <Dialog open={isProjectDialogOpen} onOpenChange={setIsProjectDialogOpen}>
                                        <DialogTrigger asChild>
                                            <Button className="w-full mt-6 gap-2">
                                                <Plus className="w-4 h-4" /> Nouveau Projet
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent>
                                            <DialogHeader>
                                                <DialogTitle>Soumettre un nouveau projet</DialogTitle>
                                                <DialogDescription>Remplissez les détails de votre projet de fin d'études.</DialogDescription>
                                            </DialogHeader>
                                            <ProjectForm onSuccess={() => { fetchMyData(); setIsProjectDialogOpen(false); }} />
                                        </DialogContent>
                                    </Dialog>
                                </CardContent>
                            </Card>

                            {/* Projects List */}
                            <div className="md:col-span-2 grid gap-4">
                                {visibleProjects.length === 0 ? (
                                    <Card className="border-dashed border-2 flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
                                        <BookOpen className="w-12 h-12 mb-4 opacity-20" />
                                        <h3 className="text-lg font-semibold">Aucun projet</h3>
                                        <p>Vous n'avez pas encore soumis de projet (ou ils ont été refusés).</p>
                                    </Card>
                                ) : (
                                    visibleProjects.map((p) => (
                                        <Card 
                                            key={p.id} 
                                            className="hover:shadow-lg hover:border-primary/50 border border-slate-200 dark:border-slate-800 transition-all duration-300 group cursor-pointer"
                                            onClick={() => navigate(`/projet/${p.id}`)}
                                        >
                                            <CardContent className="p-6 flex justify-between items-start gap-4">
                                                <div className="flex-1 space-y-3">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <h3 className="font-bold text-lg group-hover:text-primary transition-colors duration-300">
                                                            {p.titre}
                                                        </h3>
                                                        <Badge variant={p.visibilite === 'public' ? 'default' : 'secondary'} className="capitalize">
                                                            {p.visibilite}
                                                        </Badge>
                                                    </div>
                                                    <p className="text-muted-foreground text-sm line-clamp-2 leading-relaxed">
                                                        {p.description}
                                                    </p>
                                                    <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap pt-1">
                                                        <span className="bg-secondary px-2.5 py-1 rounded-md font-medium">{p.filiere}</span>
                                                        <span className="bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md font-medium">Année: {p.annee}</span>
                                                        {p.nom_encadrant && (
                                                            <span className="flex items-center gap-1 bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 px-2.5 py-1 rounded-md font-medium border border-violet-100 dark:border-violet-900/30">
                                                                <GraduationCap className="w-3.5 h-3.5" />
                                                                Prof. {p.nom_encadrant}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex flex-col items-end justify-between h-full min-h-[80px] shrink-0">
                                                    <Badge className={`${
                                                        ['valide', 'termine'].includes(p.etat) ? 'bg-green-500' : 'bg-orange-500'
                                                        } text-white capitalize px-3 py-1 rounded-full text-xs font-semibold shadow-sm`}>
                                                        {p.etat === 'en_attente' ? 'en attente' : p.etat?.replace('_', ' ')}
                                                    </Badge>
                                                    
                                                    <span className="text-primary text-sm font-semibold inline-flex items-center gap-1 group-hover:translate-x-1.5 transition-all duration-300 mt-auto pt-4">
                                                        Voir détails →
                                                    </span>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))
                                )}
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="stages" className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Summary Card */}
                            <Card className="md:col-span-1 bg-gradient-to-br from-emerald-50 to-white dark:from-slate-900 dark:to-slate-800 border-none shadow-md">
                                <CardHeader>
                                    <CardTitle className="text-lg">Vos Stages</CardTitle>
                                    <CardDescription>Suivi de vos demandes</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-4xl font-bold text-emerald-600 mb-2">{myStages.length}</div>
                                    <p className="text-sm text-muted-foreground">Stage(s) enregistré(s)</p>

                                    <Dialog open={isStageDialogOpen} onOpenChange={setIsStageDialogOpen}>
                                        <DialogTrigger asChild>
                                            <Button className="w-full mt-6 gap-2 bg-emerald-600 hover:bg-emerald-700">
                                                <Plus className="w-4 h-4" /> Ajouter un Stage
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent>
                                            <DialogHeader>
                                                <DialogTitle>Ajouter un stage</DialogTitle>
                                                <DialogDescription>Détails de votre stage (entreprise, durée...).</DialogDescription>
                                            </DialogHeader>
                                            <StageForm onSuccess={() => { fetchMyData(); setIsStageDialogOpen(false); }} />
                                        </DialogContent>
                                    </Dialog>
                                </CardContent>
                            </Card>

                            <div className="md:col-span-2 grid gap-4">
                                {myStages.length === 0 ? (
                                    <Card className="border-dashed border-2 flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
                                        <Briefcase className="w-12 h-12 mb-4 opacity-20" />
                                        <h3 className="text-lg font-semibold">Aucun stage</h3>
                                        <p>Aucun stage enregistré pour le moment.</p>
                                    </Card>
                                ) : (
                                    myStages.map((s) => (
                                        <Card key={s.id} className="hover:shadow-md transition-shadow">
                                            <CardContent className="p-6">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <h3 className="font-bold text-lg">{s.entreprise}</h3>
                                                        <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                                                            <span>📍 {s.ville}</span>
                                                            <span>•</span>
                                                            <span>⏱️ {s.duree}</span>
                                                        </p>
                                                    </div>
                                                    <div className="flex gap-2 flex-wrap items-center">
                                                        <Badge variant="outline" className="capitalize">{s.visibilite}</Badge>
                                                        <Badge variant="outline" className={`capitalize font-semibold ${
                                                            s.etat === 'valide' ? 'border-green-500/30 text-green-700 bg-green-500/5 dark:text-green-400' :
                                                            s.etat === 'refuse' ? 'border-red-500/30 text-red-700 bg-red-500/5 dark:text-red-400' :
                                                            'border-amber-500/30 text-amber-700 bg-amber-500/5 dark:text-amber-400'
                                                        }`}>
                                                            {s.etat === 'valide' ? 'Validé' : s.etat === 'refuse' ? 'Refusé' : 'En attente'}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))
                                )}
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="suivi" className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-6">
                            <Card className="shadow-md border-none bg-gradient-to-br from-orange-50 to-white dark:from-slate-900 dark:to-slate-800">
                                <CardHeader>
                                    <CardTitle>Mettre à jour l'avancement</CardTitle>
                                    <CardDescription>Rapportez votre progression hebdomadaire</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <SuiviForm onSuccess={fetchMyData} projectIds={visibleProjects} stageIds={myStages} />
                                </CardContent>
                            </Card>
                            
                            <Card className="shadow-md">
                                <CardHeader>
                                    <CardTitle>Historique des suivis</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {mySuivis.length === 0 ? <p className="text-muted-foreground">Aucun suivi enregistré.</p> : (
                                        <div className="space-y-4">
                                            {mySuivis.map((suivi: any) => (
                                                <div key={suivi.id} className="border-l-4 border-primary pl-4 py-2">
                                                    <div className="flex justify-between items-center mb-1">
                                                        <span className="font-bold text-lg text-primary">{suivi.pourcentage_avancement}%</span>
                                                        <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded-full">
                                                            {new Date(suivi.date_suivi).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-gray-700 dark:text-gray-300">{suivi.description_travaux}</p>
                                                    {suivi.commentaire_encadrant && (
                                                        <div className="mt-2 bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg text-sm border border-yellow-100 dark:border-yellow-900/50">
                                                            <strong className="text-yellow-700 dark:text-yellow-500">Note de l'encadrant:</strong>
                                                            <p className="mt-1">{suivi.commentaire_encadrant}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    <TabsContent value="rapports" className="space-y-6">
                        <div className="grid md:grid-cols-2 gap-6">
                            <Card className="shadow-md border-none bg-gradient-to-br from-purple-50 to-white dark:from-slate-900 dark:to-slate-800">
                                <CardHeader>
                                    <CardTitle>Déposer un rapport</CardTitle>
                                    <CardDescription>Envoyez votre rapport PDF lié à un projet ou stage</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <ReportUploadForm
                                        projects={visibleProjects}
                                        stages={myStages}
                                        onSuccess={fetchMyData}
                                    />
                                </CardContent>
                            </Card>

                            <Card className="shadow-md">
                                <CardHeader>
                                    <CardTitle>Mes rapports déposés</CardTitle>
                                    <CardDescription>{myReports.length} document(s)</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {myReports.length === 0 ? (
                                        <p className="text-muted-foreground text-sm">Aucun rapport déposé pour le moment.</p>
                                    ) : (
                                        <div className="space-y-3">
                                            {myReports.map((r) => (
                                                <div key={r.id} className="p-3 rounded-lg border bg-secondary/30">
                                                    <div className="flex justify-between items-start gap-2">
                                                        <div>
                                                            <p className="font-medium text-sm">{r.titre}</p>
                                                            <p className="text-xs text-muted-foreground mt-1">
                                                                {r.projet_titre ? `Projet: ${r.projet_titre}` : r.stage_entreprise ? `Stage: ${r.stage_entreprise}` : r.type}
                                                                {" • "}
                                                                {r.date_depot ? new Date(r.date_depot).toLocaleDateString("fr-FR") : ""}
                                                            </p>
                                                        </div>
                                                        <Badge variant="outline" className={
                                                            r.statut === "valide" ? "border-green-500 text-green-700" :
                                                            r.statut === "non_valide" ? "border-red-500 text-red-700" :
                                                            "border-orange-500 text-orange-700"
                                                        }>
                                                            {r.statut === "valide" ? "Validé" : r.statut === "non_valide" ? "Refusé" : "En attente"}
                                                        </Badge>
                                                    </div>
                                                    {getReportFileUrl(r.chemin_fichier) && (
                                                        <a
                                                            href={getReportFileUrl(r.chemin_fichier)!}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center gap-1 text-xs text-primary mt-2 hover:underline"
                                                        >
                                                            <ExternalLink className="w-3 h-3" /> Voir le PDF
                                                        </a>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>
                </Tabs>
            )}

            {user.role === 'encadrant' && (
                <Card>
                    <CardHeader>
                        <CardTitle>Espace Encadrant</CardTitle>
                        <CardDescription>Veuillez utiliser la page dédiée "Professeur" pour une meilleure expérience.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button onClick={() => navigate('/professor')}>Aller à l'espace Professeur</Button>
                    </CardContent>
                </Card>
            )}

            {user.role === 'administrateur' && (
                <Card>
                    <CardHeader>
                        <CardTitle>Espace Administrateur</CardTitle>
                        <CardDescription>Veuillez utiliser la page dédiée "Admin" pour une meilleure expérience.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button onClick={() => navigate('/admin')}>Aller à l'espace Admin</Button>
                    </CardContent>
                </Card>
            )}
        </div>
    );
};

export default Dashboard;
