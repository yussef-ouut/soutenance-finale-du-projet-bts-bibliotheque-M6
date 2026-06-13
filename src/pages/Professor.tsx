import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Clock,
    FileText,
    Users,
    ClipboardList,
    CheckCircle,
    XCircle,
    Trash2,
    Eye,
    ExternalLink,
    GraduationCap,
    Search,
    UserCheck,
    Briefcase,
} from "lucide-react";
import { api } from "@/lib/api";
import { getReportFileUrl } from "@/lib/uploadReport";
import { toast } from "sonner";
import { SPECIALITES } from "@/lib/constants";

const PROFESSOR_ROLES = ["encadrant", "professeur"];

const statutLabels: Record<string, string> = {
    valide: "Validé",
    en_attente: "En attente",
    non_valide: "Refusé",
};

interface PendingProject {
    id: number;
    titre: string;
    description: string;
    filiere: string;
    annee: number | string;
    etudiant_nom: string;
    etat: string;
}

const CLASS_STUDENTS = [
  { id: 1, nom: "Hassan Najihi", email: "hassan.najihi@gmail.com", genre: "Masculin", projet: "Plateforme de E-learning", statut: "Encadré" },
  { id: 2, nom: "Zakaria benmouden", email: "zakaria.benmouden@gmail.com", genre: "Masculin", projet: "Gestion de Bibliothèque", statut: "En recherche" },
  { id: 3, nom: "soufianne lassri", email: "soufianne.lassri@gmail.com", genre: "Masculin", projet: "Application de Télémédecine", statut: "Encadré" },
  { id: 4, nom: "youneess abouchouker", email: "youneess.abouchouker@gmail.com", genre: "Masculin", projet: "Réseau Social Universitaire", statut: "Encadré" },
  { id: 5, nom: "hamza sadouq", email: "hamza.sadouq@gmail.com", genre: "Masculin", projet: "Système de Recommandation IA", statut: "En recherche" },
  { id: 6, nom: "ahmed amarir", email: "ahmed.amarir@gmail.com", genre: "Masculin", projet: "E-commerce de Produits Artisanaux", statut: "Encadré" },
  { id: 7, nom: "youssef aotarid", email: "youssef@gmail.com", genre: "Masculin", projet: "Bibliothèque Numérique BTS M6", statut: "Encadré par vous" },
  { id: 8, nom: "hida yassir", email: "yassir.hida@gmail.com", genre: "Masculin", projet: "Bibliothèque Numérique BTS M6", statut: "Encadré par vous" },
  { id: 9, nom: "ALAA EDDINE IZIKI", email: "alaa.iziki@gmail.com", genre: "Masculin", projet: "Dashboard de Monitoring IoT", statut: "Encadré" },
  { id: 10, nom: "rabie hafit", email: "rabie.hafit@gmail.com", genre: "Masculin", projet: "Plateforme Freelance", statut: "En recherche" },
  { id: 11, nom: "hanane ben badaaa", email: "hanane.benbadaaa@gmail.com", genre: "Féminin", projet: "Application de Gestion Scolaire", statut: "Encadrée" },
  { id: 12, nom: "aya idrissi", email: "aya.idrissi@gmail.com", genre: "Féminin", projet: "Portail de Stages BTS", statut: "Encadrée" },
  { id: 13, nom: "imane bouhrid", email: "imane.bouhrid@gmail.com", genre: "Féminin", projet: "Application Mobile de Covoiturage", statut: "Encadrée" },
  { id: 14, nom: "asmaae roughi", email: "asmaae.roughi@gmail.com", genre: "Féminin", projet: "Gestionnaire de Tâches Collaboratif", statut: "Encadrée" },
  { id: 15, nom: "zakaria ouhmou", email: "zakaria.ouhmou@gmail.com", genre: "Masculin", projet: "Système d'Emploi du Temps Dynamique", statut: "En recherche" },
  { id: 16, nom: "abdellah mouakil", email: "abdellah.mouakil@gmail.com", genre: "Masculin", projet: "Plateforme de Portfolio pour Étudiants", statut: "Encadré" }
];

const Professor = () => {
    const { user, isAuthenticated } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const defaultTab = searchParams.get("tab") === "rapports" ? "rapports" : "validations";
    const [activeTab, setActiveTab] = useState(defaultTab);
    const [accessGranted, setAccessGranted] = useState(false);
    const [pendingProjects, setPendingProjects] = useState<PendingProject[]>([]);
    const [pendingStages, setPendingStages] = useState<any[]>([]);
    const [reports, setReports] = useState<any[]>([]);
    const [students, setStudents] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [validatingId, setValidatingId] = useState<number | string | null>(null);
    const [selectedReport, setSelectedReport] = useState<any | null>(null);
    const [reportConsultOpen, setReportConsultOpen] = useState(false);
    const [classSearchQuery, setClassSearchQuery] = useState("");
    const [classGenderFilter, setClassGenderFilter] = useState("Tous");

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [projectsRes, studentsRes, reportsRes, stagesRes] = await Promise.all([
                api.fetch<PendingProject[]>("/professor/projects"),
                api.fetch<any[]>("/professor/students"),
                api.fetch<any[]>("/professor/reports"),
                api.fetch<any[]>("/professor/stages"),
            ]);
            setPendingProjects(Array.isArray(projectsRes) ? projectsRes : []);
            setStudents(Array.isArray(studentsRes) ? studentsRes : []);
            setReports(Array.isArray(reportsRes) ? reportsRes : []);
            setPendingStages(Array.isArray(stagesRes) ? stagesRes : []);
        } catch (error: any) {
            toast.error(error.message || "Impossible de charger les données.");
            setPendingProjects([]);
            setReports([]);
            setPendingStages([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate("/auth", { replace: true });
            return;
        }

        const role = user?.role?.toLowerCase() ?? "";
        if (!PROFESSOR_ROLES.includes(role)) {
            alert("Accès refusé. Cette page est réservée aux encadrants.");
            navigate("/", { replace: true });
            return;
        }

        setAccessGranted(true);
        fetchData();
    }, [isAuthenticated, user, navigate, fetchData]);

    const handleValidateProject = async (id: number) => {
        setValidatingId(id);
        try {
            await api.fetch(`/professor/validate/${id}`, { method: "PUT" });
            toast.success("Projet validé et publié dans la bibliothèque.");
            setPendingProjects((prev) => prev.map((p) => p.id === id ? { ...p, etat: "valide" } : p));
        } catch (error: any) {
            toast.error(error.message || "Erreur lors de la validation.");
        } finally {
            setValidatingId(null);
        }
    };

    const handleRejectProject = async (id: number) => {
        if (!window.confirm("Refuser ce projet ? Il ne sera pas visible dans la bibliothèque.")) return;
        setValidatingId(id);
        try {
            await api.fetch(`/professor/reject/${id}`, { method: "PUT" });
            toast.info("Projet refusé.");
            setPendingProjects((prev) => prev.map((p) => p.id === id ? { ...p, etat: "refuse" } : p));
        } catch (error: any) {
            toast.error(error.message || "Erreur lors du refus.");
        } finally {
            setValidatingId(null);
        }
    };

    const handleValidateStage = async (id: number) => {
        setValidatingId(id);
        try {
            await api.fetch(`/professor/validate-stage/${id}`, { method: "PUT" });
            toast.success("Stage validé et publié dans la bibliothèque.");
            setPendingStages((prev) => prev.map((s) => s.id === id ? { ...s, etat: "valide" } : s));
        } catch (error: any) {
            toast.error(error.message || "Erreur lors de la validation.");
        } finally {
            setValidatingId(null);
        }
    };

    const handleRejectStage = async (id: number) => {
        if (!window.confirm("Refuser ce stage ? Il ne sera pas visible dans la bibliothèque.")) return;
        setValidatingId(id);
        try {
            await api.fetch(`/professor/reject-stage/${id}`, { method: "PUT" });
            toast.info("Stage refusé.");
            setPendingStages((prev) => prev.map((s) => s.id === id ? { ...s, etat: "refuse" } : s));
        } catch (error: any) {
            toast.error(error.message || "Erreur lors du refus.");
        } finally {
            setValidatingId(null);
        }
    };

    const handleValidateReport = async (id: string | number) => {
        if (String(id).startsWith("orphan_")) {
            toast.error("Ce fichier doit d'abord être associé à un dépôt étudiant.");
            return;
        }
        setValidatingId(id);
        try {
            await api.fetch(`/professor/validate-report/${id}`, { method: "PUT" });
            toast.success("Rapport validé.");
            setReportConsultOpen(false);
            fetchData();
        } catch (error: any) {
            toast.error(error.message || "Erreur lors de la validation.");
        } finally {
            setValidatingId(null);
        }
    };

    const handleRejectReport = async (id: string | number) => {
        if (!window.confirm("Refuser ce rapport ?")) return;
        setValidatingId(id);
        try {
            await api.fetch(`/professor/reject-report/${id}`, { method: "PUT" });
            toast.info("Rapport refusé.");
            setReportConsultOpen(false);
            fetchData();
        } catch (error: any) {
            toast.error(error.message || "Erreur lors du refus.");
        } finally {
            setValidatingId(null);
        }
    };

    const handleDeleteReport = async (id: string | number) => {
        if (!window.confirm("Supprimer ce rapport définitivement ?")) return;
        setValidatingId(id);
        try {
            await api.fetch(`/professor/report/${encodeURIComponent(id)}`, { method: "DELETE" });
            toast.success("Rapport supprimé.");
            setReportConsultOpen(false);
            fetchData();
        } catch (error: any) {
            toast.error(error.message || "Erreur lors de la suppression.");
        } finally {
            setValidatingId(null);
        }
    };

    const getFiliereLabel = (value: string) =>
        SPECIALITES.find((s) => s.value === value)?.label ?? value;

    const pendingReportsCount = reports.filter((r) => r.statut === "en_attente").length;

    if (!accessGranted) {
        return (
            <div className="container py-8 flex items-center justify-center min-h-[60vh]">
                <div className="text-center space-y-4">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto" />
                    <p className="text-muted-foreground">Vérification des accès...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-8 space-y-8 animate-fade-in">
            {/* Professional Professor Hero Section */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#0a1e36] to-[#071322] text-white p-8 md:p-10 border border-blue-500/20 shadow-2xl shadow-blue-500/5">
                <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />
                
                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
                    <div className="lg:col-span-2 space-y-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-300 border border-blue-500/20">
                            👨‍🏫 Espace Encadrant • Professeur
                        </span>
                        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-blue-200 bg-clip-text text-transparent">
                            Gestion des Suivis PFE
                        </h1>
                        <p className="text-slate-400 text-base max-w-xl leading-relaxed">
                            Pilotez l'avancement des projets de fin d'études de vos classes, validez les sujets soumis, échangez avec vos étudiants et évaluez les rapports PDF déposés.
                        </p>
                        <div className="pt-2 flex gap-4">
                            <Link to="/dashboard">
                                <Button 
                                    variant="outline" 
                                    className="bg-transparent hover:bg-white/10 text-white border-white/20 hover:border-white/30 backdrop-blur-sm transition-all duration-300 rounded-xl"
                                >
                                    ← Espace Personnel
                                </Button>
                            </Link>
                        </div>
                    </div>

                    <div className="flex flex-col gap-4 bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-md justify-center text-center">
                        <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider font-mono">Année Scolaire</div>
                        <div className="text-blue-300 font-bold flex items-center justify-center gap-2 text-sm bg-blue-500/10 border border-blue-500/20 py-2 rounded-xl">
                            SESSION ACTIVE : 2026
                        </div>
                        <p className="text-[11px] text-slate-400">Cliquez sur les grandes cartes ci-dessous pour ouvrir et gérer chaque catégorie.</p>
                    </div>
                </div>
            </div>

            {/* Interactive Large Stats Cards (Premium UIX Widget Area) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
                {/* 1. Projets en attente */}
                <div 
                    className={`cursor-pointer group relative overflow-hidden rounded-2xl p-6 transition-all duration-300 border bg-white dark:bg-slate-950 flex flex-col justify-between h-44 shadow-sm hover:shadow-xl ${
                        activeTab === 'validations' 
                        ? 'border-blue-500 ring-2 ring-blue-500/20 bg-gradient-to-br from-white to-blue-50/20 dark:from-slate-950 dark:to-blue-950/10' 
                        : 'border-slate-200 dark:border-slate-800 hover:border-blue-400/50'
                    }`}
                    onClick={() => setActiveTab('validations')}
                >
                    <div className="flex justify-between items-start">
                        <div className="space-y-1">
                            <span className="text-sm font-semibold tracking-tight text-slate-500 dark:text-slate-400">Projets Soumis</span>
                            <div className="text-xs text-muted-foreground">Sujets de projets à évaluer</div>
                        </div>
                        <div className={`p-3.5 rounded-xl transition-colors duration-300 ${activeTab === 'validations' ? 'bg-blue-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-blue-500 group-hover:text-white'}`}>
                            <ClipboardList className="w-6 h-6" />
                        </div>
                    </div>
                    <div>
                        <div className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-baseline gap-2">
                            {pendingProjects.filter(p => ['en_attente', 'attente', 'en_cours'].includes(p.etat)).length}
                            <span className="text-xs font-semibold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">À Valider</span>
                        </div>
                        <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1 mt-2">
                            Voir les projets {activeTab === 'validations' ? '• Sélectionné' : '→'}
                        </span>
                    </div>
                </div>

                {/* 2. Stages en attente */}
                <div 
                    className={`cursor-pointer group relative overflow-hidden rounded-2xl p-6 transition-all duration-300 border bg-white dark:bg-slate-950 flex flex-col justify-between h-44 shadow-sm hover:shadow-xl ${
                        activeTab === 'stages' 
                        ? 'border-amber-650 ring-2 ring-amber-500/20 bg-gradient-to-br from-white to-amber-50/20 dark:from-slate-950 dark:to-amber-950/10' 
                        : 'border-slate-200 dark:border-slate-800 hover:border-amber-550/50'
                    }`}
                    onClick={() => setActiveTab('stages')}
                >
                    <div className="flex justify-between items-start">
                        <div className="space-y-1">
                            <span className="text-sm font-semibold tracking-tight text-slate-500 dark:text-slate-400">Stages Soumis</span>
                            <div className="text-xs text-muted-foreground">Stages en entreprise à évaluer</div>
                        </div>
                        <div className={`p-3.5 rounded-xl transition-colors duration-300 ${activeTab === 'stages' ? 'bg-amber-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-amber-600 group-hover:text-white'}`}>
                            <Briefcase className="w-6 h-6" />
                        </div>
                    </div>
                    <div>
                        <div className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-baseline gap-2">
                            {pendingStages.filter(s => s.etat === 'attente').length}
                            <span className="text-xs font-semibold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">À Valider</span>
                        </div>
                        <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1 mt-2">
                            Voir les stages {activeTab === 'stages' ? '• Sélectionné' : '→'}
                        </span>
                    </div>
                </div>

                {/* 3. Rapports déposés */}
                <div 
                    className={`cursor-pointer group relative overflow-hidden rounded-2xl p-6 transition-all duration-300 border bg-white dark:bg-slate-950 flex flex-col justify-between h-44 shadow-sm hover:shadow-xl ${
                        activeTab === 'rapports' 
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-gradient-to-br from-white to-emerald-50/20 dark:from-slate-950 dark:to-emerald-950/10' 
                        : 'border-slate-200 dark:border-slate-800 hover:border-emerald-400/50'
                    }`}
                    onClick={() => setActiveTab('rapports')}
                >
                    <div className="flex justify-between items-start">
                        <div className="space-y-1">
                            <span className="text-sm font-semibold tracking-tight text-slate-500 dark:text-slate-400">Rapports PDF</span>
                            <div className="text-xs text-muted-foreground">Fichiers déposés par vos étudiants</div>
                        </div>
                        <div className={`p-3.5 rounded-xl transition-colors duration-300 ${activeTab === 'rapports' ? 'bg-emerald-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-emerald-500 group-hover:text-white'}`}>
                            <FileText className="w-6 h-6" />
                        </div>
                    </div>
                    <div>
                        <div className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-baseline gap-2">
                            {pendingReportsCount}
                            {pendingReportsCount > 0 && <span className="text-xs font-semibold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">Nouveaux</span>}
                        </div>
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-2">
                            Voir les rapports {activeTab === 'rapports' ? '• Sélectionné' : '→'}
                        </span>
                    </div>
                </div>

                {/* 4. Étudiants Encadrés */}
                <div 
                    className={`cursor-pointer group relative overflow-hidden rounded-2xl p-6 transition-all duration-300 border bg-white dark:bg-slate-950 flex flex-col justify-between h-44 shadow-sm hover:shadow-xl ${
                        activeTab === 'students' 
                        ? 'border-violet-500 ring-2 ring-violet-500/20 bg-gradient-to-br from-white to-violet-50/20 dark:from-slate-950 dark:to-violet-950/10' 
                        : 'border-slate-200 dark:border-slate-800 hover:border-violet-400/50'
                    }`}
                    onClick={() => setActiveTab('students')}
                >
                    <div className="flex justify-between items-start">
                        <div className="space-y-1">
                            <span className="text-sm font-semibold tracking-tight text-slate-500 dark:text-slate-400">Étudiants Encadrés</span>
                            <div className="text-xs text-muted-foreground">Étudiants que vous encadrez</div>
                        </div>
                        <div className={`p-3.5 rounded-xl transition-colors duration-300 ${activeTab === 'students' ? 'bg-violet-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-violet-500 group-hover:text-white'}`}>
                            <UserCheck className="w-6 h-6" />
                        </div>
                    </div>
                    <div>
                        <div className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-baseline gap-2">
                            {students.length}
                            <span className="text-xs font-semibold text-violet-500 bg-violet-500/10 px-2 py-0.5 rounded-full border border-violet-500/20">Suivi actif</span>
                        </div>
                        <span className="text-xs font-semibold text-violet-600 dark:text-violet-400 flex items-center gap-1 mt-2">
                            Consulter mes étudiants {activeTab === 'students' ? '• Sélectionné' : '→'}
                        </span>
                    </div>
                </div>

                {/* 5. Ma Classe DWFS */}
                <div 
                    className={`cursor-pointer group relative overflow-hidden rounded-2xl p-6 transition-all duration-300 border bg-white dark:bg-slate-950 flex flex-col justify-between h-44 shadow-sm hover:shadow-xl ${
                        activeTab === 'class' 
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-gradient-to-br from-white to-indigo-50/20 dark:from-slate-950 dark:to-indigo-950/10' 
                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400/50'
                    }`}
                    onClick={() => setActiveTab('class')}
                >
                    <div className="flex justify-between items-start">
                        <div className="space-y-1">
                            <span className="text-sm font-semibold tracking-tight text-slate-500 dark:text-slate-400">Ma Classe DWFS</span>
                            <div className="text-xs text-muted-foreground">Promotion globale de votre classe</div>
                        </div>
                        <div className={`p-3.5 rounded-xl transition-colors duration-300 ${activeTab === 'class' ? 'bg-indigo-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-indigo-500 group-hover:text-white'}`}>
                            <GraduationCap className="w-6 h-6" />
                        </div>
                    </div>
                    <div>
                        <div className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-baseline gap-2">
                            {CLASS_STUDENTS.length}
                            <span className="text-xs font-semibold text-indigo-500 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">Promotion 2026</span>
                        </div>
                        <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1 mt-2">
                            Consulter la classe {activeTab === 'class' ? '• Sélectionné' : '→'}
                        </span>
                    </div>
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                <TabsList className="bg-background border p-1 rounded-xl w-full justify-start overflow-x-auto">
                    <TabsTrigger value="validations" className="rounded-lg">Projets</TabsTrigger>
                    <TabsTrigger value="stages" className="rounded-lg">Stages</TabsTrigger>
                    <TabsTrigger value="rapports" className="rounded-lg">Rapports</TabsTrigger>
                    <TabsTrigger value="students" className="rounded-lg">Étudiants Encadrés</TabsTrigger>
                    <TabsTrigger value="class" className="rounded-lg">Classe DWFS</TabsTrigger>
                </TabsList>

                <TabsContent value="validations" className="space-y-4">
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <ClipboardList className="w-5 h-5 text-primary" />
                        Projets de mes étudiants
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Projets soumis par les étudiants que vous encadrez. Validez-les pour les publier dans la bibliothèque.
                    </p>

                    {loading ? (
                        <div className="flex justify-center py-12">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
                        </div>
                    ) : pendingProjects.length === 0 ? (
                        <Card>
                            <CardContent className="p-8 text-center text-muted-foreground">
                                Aucun projet en attente de validation.
                            </CardContent>
                        </Card>
                    ) : (
                        pendingProjects.map((project) => (
                            <Card key={project.id} className="shadow-sm border-slate-200 dark:border-slate-800">
                                <CardContent className="p-6">
                                    <div className="flex justify-between items-start mb-4 gap-4">
                                        <div>
                                            <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100">{project.titre}</h3>
                                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                                Par: <span className="font-medium text-slate-700 dark:text-slate-300">{project.etudiant_nom}</span> • {getFiliereLabel(project.filiere)} • {project.annee}
                                            </p>
                                        </div>
                                        <Badge 
                                            variant="outline" 
                                            className={
                                                project.etat === 'valide' || project.etat === 'termine' ? 'border-green-500/30 text-green-700 bg-green-500/5 dark:text-green-400 font-medium' :
                                                project.etat === 'refuse' || project.etat === 'refusé' ? 'border-red-500/30 text-red-700 bg-red-500/5 dark:text-red-400 font-medium' :
                                                'border-amber-500/30 text-amber-700 bg-amber-500/5 dark:text-amber-400 font-medium'
                                            }
                                        >
                                            {project.etat === 'valide' || project.etat === 'termine' ? 'Validé' : 
                                             project.etat === 'refuse' || project.etat === 'refusé' ? 'Refusé' : 'En attente'}
                                        </Badge>
                                    </div>
                                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-5 line-clamp-3 leading-relaxed">{project.description}</p>
                                    <div className="flex justify-end gap-2 flex-wrap">
                                        <Button variant="outline" size="sm" asChild className="border-slate-200 dark:border-slate-700">
                                            <Link to={`/projet/${project.id}`}>Voir détails</Link>
                                        </Button>
                                        {['en_attente', 'attente', 'en_cours'].includes(project.etat) && (
                                            <>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="text-red-650 hover:bg-red-50 dark:hover:bg-red-950/20 border-red-200/50"
                                                    disabled={validatingId === project.id}
                                                    onClick={() => handleRejectProject(project.id)}
                                                >
                                                    <XCircle className="w-4 h-4 mr-1" /> Refuser
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    className="bg-green-600 hover:bg-green-700"
                                                    disabled={validatingId === project.id}
                                                    onClick={() => handleValidateProject(project.id)}
                                                >
                                                    <CheckCircle className="w-4 h-4 mr-1" /> Valider
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </TabsContent>

                <TabsContent value="stages" className="space-y-4">
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <Briefcase className="w-5 h-5 text-amber-500" />
                        Stages de mes étudiants
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Stages déclarés en entreprise par les étudiants que vous encadrez. Validez-les pour les publier dans la bibliothèque publique.
                    </p>

                    {loading ? (
                        <div className="flex justify-center py-12">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
                        </div>
                    ) : pendingStages.length === 0 ? (
                        <Card>
                            <CardContent className="p-8 text-center text-muted-foreground">
                                Aucun stage soumis ou en attente.
                            </CardContent>
                        </Card>
                    ) : (
                        pendingStages.map((stage) => (
                            <Card key={stage.id} className="shadow-sm border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
                                <CardContent className="p-6">
                                    <div className="flex justify-between items-start mb-4 gap-4">
                                        <div>
                                            <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100">{stage.entreprise}</h3>
                                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                                Par: <span className="font-medium text-slate-700 dark:text-slate-300">{stage.etudiant_nom}</span> • {stage.ville} • {stage.annee}
                                            </p>
                                        </div>
                                        <Badge variant="outline" className={
                                            stage.etat === 'valide' ? 'border-green-500/30 text-green-700 bg-green-500/5 dark:text-green-400 font-medium' :
                                            stage.etat === 'refuse' ? 'border-red-500/30 text-red-700 bg-red-500/5 dark:text-red-400 font-medium' :
                                            'border-amber-500/30 text-amber-700 bg-amber-500/5 dark:text-amber-400 font-medium'
                                        }>
                                            {stage.etat === 'valide' ? 'Validé' : stage.etat === 'refuse' ? 'Refusé' : 'En attente'}
                                        </Badge>
                                    </div>
                                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-5 line-clamp-3 leading-relaxed">
                                        {stage.description || "Aucune description fournie pour ce stage."}
                                    </p>
                                    <div className="flex justify-end gap-2 flex-wrap">
                                        <Button variant="outline" size="sm" asChild className="border-slate-200 dark:border-slate-700">
                                            <Link to={`/stage/${stage.id}`}>Voir détails</Link>
                                        </Button>
                                        {stage.etat === 'attente' && (
                                            <>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="text-red-650 hover:bg-red-50 dark:hover:bg-red-950/20 border-red-200/50"
                                                    disabled={validatingId === stage.id}
                                                    onClick={() => handleRejectStage(stage.id)}
                                                >
                                                    <XCircle className="w-4 h-4 mr-1" /> Refuser
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    className="bg-green-600 hover:bg-green-700"
                                                    disabled={validatingId === stage.id}
                                                    onClick={() => handleValidateStage(stage.id)}
                                                >
                                                    <CheckCircle className="w-4 h-4 mr-1" /> Valider
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                </CardContent>
                             </Card>
                        ))
                    )}
                </TabsContent>


                <TabsContent value="rapports" className="space-y-4">
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <FileText className="w-5 h-5 text-primary" />
                        Gestion des rapports étudiants
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Consultez, validez, refusez ou supprimez les rapports PDF déposés.
                    </p>

                    {loading ? (
                        <div className="flex justify-center py-12">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
                        </div>
                    ) : reports.length === 0 ? (
                        <Card>
                            <CardContent className="p-8 text-center text-muted-foreground">
                                Aucun rapport déposé pour le moment.
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-4">
                            {reports.map((r) => (
                                <Card key={r.id} className="shadow-sm">
                                    <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="min-w-0">
                                            <p className="font-semibold truncate">{r.titre}</p>
                                            <p className="text-sm text-muted-foreground">
                                                {r.etudiant_nom || "—"}
                                                {r.projet_titre ? ` • ${r.projet_titre}` : r.stage_entreprise ? ` • ${r.stage_entreprise}` : ""}
                                            </p>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                {r.date_depot ? new Date(r.date_depot).toLocaleDateString("fr-FR") : ""}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2 flex-wrap shrink-0">
                                            <Badge variant="outline">
                                                {statutLabels[r.statut] || r.statut}
                                            </Badge>
                                            <Button size="sm" variant="outline" onClick={() => { setSelectedReport(r); setReportConsultOpen(true); }}>
                                                <Eye className="w-4 h-4 mr-1" /> Consulter
                                            </Button>
                                            {r.statut === "en_attente" && !String(r.id).startsWith("orphan_") && (
                                                <>
                                                    <Button size="sm" className="bg-green-600 hover:bg-green-700" disabled={validatingId === r.id} onClick={() => handleValidateReport(r.id)}>
                                                        Valider
                                                    </Button>
                                                    <Button size="sm" variant="outline" className="text-red-600" disabled={validatingId === r.id} onClick={() => handleRejectReport(r.id)}>
                                                        Refuser
                                                    </Button>
                                                </>
                                            )}
                                            <Button size="sm" variant="destructive" disabled={validatingId === r.id} onClick={() => handleDeleteReport(r.id)}>
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="students" className="space-y-4">
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <Users className="w-5 h-5 text-primary" />
                        Mes Étudiants Encadrés
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Étudiants qui vous ont choisi comme encadrant lors de la création de leur projet.
                    </p>

                    {loading ? (
                        <div className="flex justify-center py-12">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
                        </div>
                    ) : students.length === 0 ? (
                        <Card>
                            <CardContent className="p-12 text-center text-muted-foreground">
                                <Users className="w-16 h-16 mx-auto mb-4 opacity-20" />
                                <h3 className="text-lg font-semibold mb-2">Aucun étudiant encadré</h3>
                                <p className="text-sm">Aucun étudiant ne vous a encore sélectionné comme encadrant.</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            {students.map((s: any) => (
                                <Card key={`${s.id}-${s.projet_titre}`} className="shadow-sm hover:shadow-md transition-shadow border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
                                    <CardContent className="p-5">
                                        <div className="flex items-start gap-4">
                                            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-300 font-semibold text-lg shrink-0">
                                                {s.nom?.charAt(0)?.toUpperCase() || '?'}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100 truncate">{s.nom}</h3>
                                                <p className="text-[13px] text-slate-500 dark:text-slate-400 truncate">{s.email}</p>
                                                {s.projet_titre && (
                                                    <div className="mt-3 space-y-2">
                                                        <div className="flex items-center gap-1.5 p-2 rounded-md bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/50">
                                                            <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                                                            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                                                                {s.projet_titre}
                                                            </p>
                                                        </div>
                                                        <div className="flex items-center gap-2 flex-wrap pt-1">
                                                            {s.filiere && (
                                                                <Badge variant="secondary" className="text-[11px] px-2 py-0.5 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200">
                                                                    {getFiliereLabel(s.filiere)}
                                                                </Badge>
                                                            )}
                                                            {s.projet_etat && (
                                                                <Badge variant="outline" className={`text-[11px] px-2 py-0.5 font-medium border ${
                                                                    ['valide', 'termine'].includes(s.projet_etat) ? 'border-emerald-200 text-emerald-700 bg-emerald-50 dark:border-emerald-900/50 dark:text-emerald-400 dark:bg-emerald-900/20' :
                                                                    ['refuse', 'refusé'].includes(s.projet_etat) ? 'border-red-200 text-red-700 bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:bg-red-900/20' : 
                                                                    'border-amber-200 text-amber-700 bg-amber-50 dark:border-amber-900/50 dark:text-amber-400 dark:bg-amber-900/20'
                                                                }`}>
                                                                    {s.projet_etat === 'en_attente' ? 'En attente' : s.projet_etat?.replace('_', ' ')}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="class" className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-semibold flex items-center gap-2">
                                <GraduationCap className="w-5 h-5 text-primary" />
                                Les Étudiants de la Classe (Promotion DWFS)
                            </h2>
                            <p className="text-sm text-muted-foreground mt-1">
                                Liste globale des 16 étudiants de la classe du développement web & full stack.
                            </p>
                        </div>
                        {/* Gender filter */}
                        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900 p-1 rounded-lg border">
                            {["Tous", "Masculin", "Féminin"].map((g) => (
                                <button
                                    key={g}
                                    onClick={() => setClassGenderFilter(g)}
                                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                                        classGenderFilter === g
                                            ? "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-sm"
                                            : "text-slate-500 hover:text-slate-800"
                                    }`}
                                >
                                    {g}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Search and filters */}
                    <div className="relative max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                            type="text"
                            placeholder="Rechercher un étudiant de la classe..."
                            value={classSearchQuery}
                            onChange={(e) => setClassSearchQuery(e.target.value)}
                            className="pl-9 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 rounded-xl"
                        />
                    </div>

                    {/* Students Grid */}
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {CLASS_STUDENTS.filter((student) => {
                            const matchesSearch = student.nom.toLowerCase().includes(classSearchQuery.toLowerCase()) ||
                                student.email.toLowerCase().includes(classSearchQuery.toLowerCase());
                            const matchesGender = classGenderFilter === "Tous" || student.genre === classGenderFilter;
                            return matchesSearch && matchesGender;
                        }).map((s) => {
                            const isSupervisedByYou = s.statut === "Encadré par vous";
                            const isSearch = s.statut === "En recherche";
                            
                            // Visual settings based on gender
                            const isFemale = s.genre === "Féminin";
                            const avatarBg = isFemale
                                ? "bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 border-pink-200"
                                : "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-blue-200";

                            return (
                                <Card key={s.id} className={`shadow-sm hover:shadow-lg hover:border-indigo-400/50 transition-all duration-300 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden relative group ${
                                    isSupervisedByYou ? 'ring-2 ring-emerald-500/20 border-emerald-500/30' : ''
                                }`}>
                                    {/* Top decorative stripe */}
                                    <div className={`h-1.5 w-full ${
                                        isSupervisedByYou ? 'bg-emerald-500' : isFemale ? 'bg-pink-500' : 'bg-blue-500'
                                    }`} />
                                    
                                    <CardContent className="p-5">
                                        <div className="flex flex-col items-center text-center space-y-4">
                                            {/* Avatar */}
                                            <div className={`w-16 h-16 rounded-full border-2 flex items-center justify-center font-bold text-xl relative ${avatarBg}`}>
                                                {s.nom.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                                                
                                                {/* Mini status indicator badge */}
                                                <div className={`absolute bottom-0 right-0 w-4.5 h-4.5 rounded-full border-2 border-white dark:border-slate-950 flex items-center justify-center ${
                                                    isSupervisedByYou ? 'bg-emerald-500' : isSearch ? 'bg-amber-500' : 'bg-blue-500'
                                                }`} />
                                            </div>

                                            {/* Name & role */}
                                            <div className="space-y-1">
                                                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100 leading-tight group-hover:text-primary transition-colors flex items-center justify-center gap-1">
                                                    {s.nom}
                                                    {s.nom.toLowerCase().includes("aotarid") && (
                                                        <span className="text-[10px] bg-indigo-500/10 text-indigo-500 px-1.5 py-0.5 rounded-md font-normal border border-indigo-500/20">Moi</span>
                                                    )}
                                                    {s.nom.toLowerCase().includes("yassir") && (
                                                        <span className="text-[10px] bg-violet-500/10 text-violet-500 px-1.5 py-0.5 rounded-md font-normal border border-violet-500/20">Collègue</span>
                                                    )}
                                                </h3>
                                                <a href={`mailto:${s.email}`} className="text-xs text-muted-foreground hover:underline hover:text-primary block">
                                                    {s.email}
                                                </a>
                                            </div>

                                            {/* Badges */}
                                            <div className="flex gap-1.5 flex-wrap justify-center pt-1">
                                                {/* Gender badge */}
                                                <Badge variant="outline" className={`text-[10px] font-bold px-2 py-0.5 border ${
                                                    isFemale 
                                                        ? 'bg-pink-50 text-pink-700 border-pink-100 dark:bg-pink-900/10 dark:text-pink-400 dark:border-pink-900/30' 
                                                        : 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-900/10 dark:text-blue-400 dark:border-blue-900/30'
                                                }`}>
                                                    {s.genre}
                                                </Badge>

                                                {/* Status badge */}
                                                <Badge variant="outline" className={`text-[10px] font-bold px-2 py-0.5 border ${
                                                    isSupervisedByYou 
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-900/10 dark:text-emerald-400 dark:border-emerald-900/30' 
                                                        : isSearch
                                                        ? 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-900/10 dark:text-amber-400 dark:border-amber-900/30'
                                                        : 'bg-indigo-50 text-indigo-700 border-indigo-100 dark:bg-indigo-900/10 dark:text-indigo-400 dark:border-indigo-900/30'
                                                }`}>
                                                    {s.statut}
                                                </Badge>
                                            </div>

                                            {/* Project Info Block */}
                                            <div className="w-full pt-3 border-t border-slate-100 dark:border-slate-800 text-left">
                                                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Projet de fin d'études</div>
                                                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1 line-clamp-2 leading-snug">
                                                    {s.projet}
                                                </p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </TabsContent>
            </Tabs>

            <Dialog open={reportConsultOpen} onOpenChange={setReportConsultOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Détail du rapport</DialogTitle>
                        <DialogDescription>Informations du document soumis par l&apos;étudiant.</DialogDescription>
                    </DialogHeader>
                    {selectedReport && (
                        <div className="space-y-4 text-sm">
                            <div>
                                <p className="text-muted-foreground">Titre</p>
                                <p className="font-medium">{selectedReport.titre}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Étudiant</p>
                                <p className="font-medium">{selectedReport.etudiant_nom || "—"}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Statut</p>
                                <p className="font-medium">{statutLabels[selectedReport.statut] || selectedReport.statut}</p>
                            </div>
                            {getReportFileUrl(selectedReport.chemin_fichier) && (
                                <Button asChild className="w-full">
                                    <a href={getReportFileUrl(selectedReport.chemin_fichier)!} target="_blank" rel="noopener noreferrer">
                                        <ExternalLink className="w-4 h-4 mr-2" /> Ouvrir le PDF
                                    </a>
                                </Button>
                            )}
                            {selectedReport.statut === "en_attente" && !String(selectedReport.id).startsWith("orphan_") && (
                                <div className="flex gap-2">
                                    <Button className="flex-1 bg-green-600 hover:bg-green-700" onClick={() => handleValidateReport(selectedReport.id)}>
                                        Valider
                                    </Button>
                                    <Button className="flex-1" variant="outline" onClick={() => handleRejectReport(selectedReport.id)}>
                                        Refuser
                                    </Button>
                                </div>
                            )}
                            <Button variant="destructive" className="w-full" onClick={() => handleDeleteReport(selectedReport.id)}>
                                <Trash2 className="w-4 h-4 mr-2" /> Supprimer
                            </Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default Professor;
