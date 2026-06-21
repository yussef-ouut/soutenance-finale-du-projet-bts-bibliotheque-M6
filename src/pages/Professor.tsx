/**
 * FICHIER : Professor.tsx
 * RÔLE : Tableau de bord dédié aux Professeurs Encadrants (Frontend React)
 * BUT : Cette page permet aux encadrants (professeurs) de :
 *       - Voir et valider/refuser les projets PFE soumis par leurs étudiants
 *       - Voir et valider/refuser les stages déclarés par leurs étudiants
 *       - Consulter, valider, refuser ou supprimer les rapports PDF déposés
 *       - Voir la liste de leurs étudiants encadrés (avec projet et filière)
 *       - Consulter la classe DWFS complète (16 étudiants de la promotion)
 *       Cette page est accessible uniquement aux utilisateurs ayant le rôle "encadrant" ou "professeur".
 */

// Importation des hooks React : useCallback (mémoriser une fonction), useEffect, useState
import { useCallback, useEffect, useState } from "react";
// Importation des outils de navigation : Link (lien interne), useNavigate (redirection), useSearchParams (lire les paramètres URL)
import { Link, useNavigate, useSearchParams } from "react-router-dom";
// Importation du hook d'authentification personnalisé (session JWT)
import { useAuth } from "@/contexts/AuthContext";
// Importation des composants d'interface shadcn/ui : Cartes avec en-tête, contenu, titre et description
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
// Importation du système d'onglets shadcn/ui pour organiser les sections
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// Importation du bouton stylisé shadcn/ui
import { Button } from "@/components/ui/button";
// Importation du composant Badge pour afficher les étiquettes colorées de statut
import { Badge } from "@/components/ui/badge";
// Importation du champ de saisie shadcn/ui
import { Input } from "@/components/ui/input";
// Importation du composant Dialog (modale pop-up) de shadcn/ui
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
// Importation des icônes Lucide utilisées dans l'interface du professeur
import {
    Clock,           // Horloge (pour les délais)
    FileText,        // Document (pour les rapports)
    Users,           // Groupe d'utilisateurs (étudiants)
    ClipboardList,   // Liste (projets à valider)
    CheckCircle,     // Coche verte (valider)
    XCircle,         // Croix rouge (refuser)
    Trash2,          // Poubelle (supprimer)
    Eye,             // Œil (consulter)
    ExternalLink,    // Lien externe (ouvrir PDF)
    GraduationCap,   // Chapeau diplômé (classe)
    Search,          // Loupe (recherche)
    UserCheck,       // Utilisateur validé (étudiants encadrés)
    Briefcase,       // Mallette (stages)
} from "lucide-react";
// Importation de l'objet api qui centralise tous les appels HTTP vers le Backend PHP
import { api } from "@/lib/api";
// Importation de la fonction utilitaire qui construit l'URL complète d'un fichier rapport
import { getReportFileUrl } from "@/lib/uploadReport";
// Importation de la fonction toast pour afficher des notifications (succès, erreur, info)
import { toast } from "sonner";
// Importation de la liste des spécialités BTS (DWFS, GMP, EII, CG)
import { SPECIALITES } from "@/lib/constants";

// Rôles autorisés à accéder à cette page (encadrant ou professeur)
const PROFESSOR_ROLES = ["encadrant", "professeur"];

// Dictionnaire de traduction des statuts de rapport pour l'affichage en français
const statutLabels: Record<string, string> = {
    valide: "Validé",
    en_attente: "En attente",
    non_valide: "Refusé",
};

/**
 * INTERFACE TypeScript : PendingProject
 * Définit la structure d'un projet en attente de validation
 * Chaque champ correspond à une colonne de la table "projets" en base de données MySQL
 */
interface PendingProject {
    id: number;              // Identifiant unique du projet (clé primaire)
    titre: string;           // Titre du projet PFE
    description: string;     // Description détaillée du projet
    filiere: string;         // Filière BTS (ex: DWFS, CG, EII, GMP)
    annee: number | string;  // Année scolaire
    etudiant_nom: string;    // Nom de l'étudiant qui a soumis le projet
    etat: string;            // État du projet (en_attente, valide, refuse)
}

/**
 * DONNÉES STATIQUES : CLASS_STUDENTS
 * Liste des 16 étudiants de la classe DWFS (Développement Web Full Stack)
 * Ces données sont codées en dur pour la démonstration
 * Dans un vrai projet, elles viendraient de la base de données
 */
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

/**
 * COMPOSANT : Professor
 * RÔLE : Composant principal de la page Espace Professeur/Encadrant
 * Ce composant contient 5 onglets :
 * 1. Projets (validations) : valider/refuser les projets PFE
 * 2. Stages : valider/refuser les stages en entreprise
 * 3. Rapports : gérer les rapports PDF déposés
 * 4. Étudiants Encadrés : voir les étudiants assignés
 * 5. Classe DWFS : consulter toute la promotion
 */
const Professor = () => {
    // Récupération des infos de l'utilisateur connecté et du statut d'authentification
    const { user, isAuthenticated } = useAuth();
    // Hook de navigation pour les redirections
    const navigate = useNavigate();
    // Lecture des paramètres URL (ex: ?tab=rapports pour ouvrir directement l'onglet rapports)
    const [searchParams] = useSearchParams();
    // Détermination de l'onglet par défaut selon les paramètres URL
    const defaultTab = searchParams.get("tab") === "rapports" ? "rapports" : "validations";

    // === ÉTATS LOCAUX (useState) ===
    // Onglet actuellement actif dans la navigation par tabs
    const [activeTab, setActiveTab] = useState(defaultTab);
    // Booléen : true quand l'accès à la page est vérifié et autorisé
    const [accessGranted, setAccessGranted] = useState(false);
    // Liste des projets PFE des étudiants encadrés (récupérés depuis l'API)
    const [pendingProjects, setPendingProjects] = useState<PendingProject[]>([]);
    // Liste des stages des étudiants encadrés (récupérés depuis l'API)
    const [pendingStages, setPendingStages] = useState<any[]>([]);
    // Liste des rapports PDF déposés par les étudiants encadrés
    const [reports, setReports] = useState<any[]>([]);
    // Liste des étudiants encadrés par ce professeur
    const [students, setStudents] = useState<any[]>([]);
    // Indicateur de chargement des données
    const [loading, setLoading] = useState(true);
    // ID de l'élément en cours de validation/refus (pour désactiver les boutons pendant le traitement)
    const [validatingId, setValidatingId] = useState<number | string | null>(null);
    // Rapport sélectionné pour la consultation dans la modale détaillée
    const [selectedReport, setSelectedReport] = useState<any | null>(null);
    // Contrôle l'ouverture/fermeture de la modale de consultation de rapport
    const [reportConsultOpen, setReportConsultOpen] = useState(false);
    // Texte de recherche pour filtrer les étudiants de la classe
    const [classSearchQuery, setClassSearchQuery] = useState("");
    // Filtre par genre dans la liste de la classe (Tous, Masculin, Féminin)
    const [classGenderFilter, setClassGenderFilter] = useState("Tous");

    /**
     * FONCTION : fetchData
     * RÔLE : Récupère toutes les données du professeur depuis le Backend PHP
     * Appelle 4 routes API en parallèle :
     * - GET /professor/projects  → Projets des étudiants encadrés
     * - GET /professor/students  → Liste des étudiants encadrés
     * - GET /professor/reports   → Rapports PDF déposés
     * - GET /professor/stages    → Stages des étudiants encadrés
     * useCallback mémorise cette fonction pour éviter les recréations inutiles
     */
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            // Appel simultané aux 4 endpoints de l'API Backend
            const [projectsRes, studentsRes, reportsRes, stagesRes] = await Promise.all([
                api.fetch<PendingProject[]>("/professor/projects"),   // Projets des étudiants
                api.fetch<any[]>("/professor/students"),              // Étudiants encadrés
                api.fetch<any[]>("/professor/reports"),               // Rapports PDF
                api.fetch<any[]>("/professor/stages"),                // Stages
            ]);
            // Mise à jour des états avec les données reçues (avec vérification que c'est bien un tableau)
            setPendingProjects(Array.isArray(projectsRes) ? projectsRes : []);
            setStudents(Array.isArray(studentsRes) ? studentsRes : []);
            setReports(Array.isArray(reportsRes) ? reportsRes : []);
            setPendingStages(Array.isArray(stagesRes) ? stagesRes : []);
        } catch (error: any) {
            // En cas d'erreur, afficher un toast et réinitialiser les listes
            toast.error(error.message || "Impossible de charger les données.");
            setPendingProjects([]);
            setReports([]);
            setPendingStages([]);
        } finally {
            // Désactiver le spinner de chargement dans tous les cas
            setLoading(false);
        }
    }, []);

    /**
     * useEffect : Vérification des droits d'accès au montage du composant
     * - Si non authentifié → redirection vers /auth
     * - Si le rôle n'est pas "encadrant" ou "professeur" → alerte + redirection vers /
     * - Si autorisé → charger les données du professeur
     */
    useEffect(() => {
        // Vérification de l'authentification
        if (!isAuthenticated) {
            navigate("/auth", { replace: true });
            return;
        }

        // Vérification du rôle : seuls les encadrants/professeurs peuvent accéder
        const role = user?.role?.toLowerCase() ?? "";
        if (!PROFESSOR_ROLES.includes(role)) {
            alert("Accès refusé. Cette page est réservée aux encadrants.");
            navigate("/", { replace: true });
            return;
        }

        // Si tout est OK, autoriser l'accès et charger les données
        setAccessGranted(true);
        fetchData();
    }, [isAuthenticated, user, navigate, fetchData]);

    /**
     * FONCTION : handleValidateProject
     * RÔLE : Valider un projet PFE soumis par un étudiant
     * Appelle l'API Backend : PUT /professor/validate/{id}
     * Le projet validé sera publié dans la bibliothèque publique
     */
    const handleValidateProject = async (id: number) => {
        setValidatingId(id); // Désactiver le bouton pendant le traitement
        try {
            await api.fetch(`/professor/validate/${id}`, { method: "PUT" });
            toast.success("Projet validé et publié dans la bibliothèque.");
            // Mise à jour locale : changer l'état du projet à "valide" sans recharger tout
            setPendingProjects((prev) => prev.map((p) => p.id === id ? { ...p, etat: "valide" } : p));
        } catch (error: any) {
            toast.error(error.message || "Erreur lors de la validation.");
        } finally {
            setValidatingId(null); // Réactiver les boutons
        }
    };

    /**
     * FONCTION : handleRejectProject
     * RÔLE : Refuser un projet PFE soumis par un étudiant
     * Appelle l'API Backend : PUT /professor/reject/{id}
     * Le projet refusé ne sera pas visible dans la bibliothèque
     */
    const handleRejectProject = async (id: number) => {
        // Demander confirmation avant le refus
        if (!window.confirm("Refuser ce projet ? Il ne sera pas visible dans la bibliothèque.")) return;
        setValidatingId(id);
        try {
            await api.fetch(`/professor/reject/${id}`, { method: "PUT" });
            toast.info("Projet refusé.");
            // Mise à jour locale de l'état du projet
            setPendingProjects((prev) => prev.map((p) => p.id === id ? { ...p, etat: "refuse" } : p));
        } catch (error: any) {
            toast.error(error.message || "Erreur lors du refus.");
        } finally {
            setValidatingId(null);
        }
    };

    /**
     * FONCTION : handleValidateStage
     * RÔLE : Valider un stage déclaré par un étudiant
     * Appelle l'API Backend : PUT /professor/validate-stage/{id}
     */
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

    /**
     * FONCTION : handleRejectStage
     * RÔLE : Refuser un stage déclaré par un étudiant
     * Appelle l'API Backend : PUT /professor/reject-stage/{id}
     */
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

    /**
     * FONCTION : handleValidateReport
     * RÔLE : Valider un rapport PDF déposé par un étudiant
     * Appelle l'API Backend : PUT /professor/validate-report/{id}
     * Note : les fichiers "orphelins" (orphan_) ne peuvent pas être validés
     */
    const handleValidateReport = async (id: string | number) => {
        // Vérifier que ce n'est pas un fichier orphelin (sans dépôt étudiant associé)
        if (String(id).startsWith("orphan_")) {
            toast.error("Ce fichier doit d'abord être associé à un dépôt étudiant.");
            return;
        }
        setValidatingId(id);
        try {
            await api.fetch(`/professor/validate-report/${id}`, { method: "PUT" });
            toast.success("Rapport validé.");
            setReportConsultOpen(false); // Fermer la modale de consultation
            fetchData(); // Recharger toutes les données
        } catch (error: any) {
            toast.error(error.message || "Erreur lors de la validation.");
        } finally {
            setValidatingId(null);
        }
    };

    /**
     * FONCTION : handleRejectReport
     * RÔLE : Refuser un rapport PDF déposé par un étudiant
     * Appelle l'API Backend : PUT /professor/reject-report/{id}
     */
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

    /**
     * FONCTION : handleDeleteReport
     * RÔLE : Supprimer définitivement un rapport PDF
     * Appelle l'API Backend : DELETE /professor/report/{id}
     * Action irréversible : confirmation requise
     */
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

    /**
     * FONCTION : getFiliereLabel
     * RÔLE : Convertir le code de la filière (ex: "DWFS") en son libellé complet
     * Utilise la constante SPECIALITES importée depuis lib/constants
     */
    const getFiliereLabel = (value: string) =>
        SPECIALITES.find((s) => s.value === value)?.label ?? value;

    // Calcul du nombre de rapports en attente de validation (pour l'affichage dans les cartes stats)
    const pendingReportsCount = reports.filter((r) => r.statut === "en_attente").length;

    // === ÉCRAN DE VÉRIFICATION DES ACCÈS ===
    // Tant que l'accès n'est pas vérifié, afficher un spinner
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

    // === RENDU PRINCIPAL DU COMPOSANT ===
    return (
        <div className="container mx-auto px-4 py-8 space-y-8 animate-fade-in">

            {/* ============================================================
                SECTION HERO : Bannière d'accueil pour le Professeur Encadrant
                Affiche le titre, la description de l'espace et un bouton retour
               ============================================================ */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#0a1e36] to-[#071322] text-white p-8 md:p-10 border border-blue-500/20 shadow-2xl shadow-blue-500/5">
                {/* Effets décoratifs : cercles lumineux flous en arrière-plan */}
                <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />
                
                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
                    {/* Partie gauche : titre et description */}
                    <div className="lg:col-span-2 space-y-4">
                        {/* Badge de rôle */}
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-300 border border-blue-500/20">
                            👨‍🏫 Espace Encadrant • Professeur
                        </span>
                        {/* Titre principal */}
                        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-blue-200 bg-clip-text text-transparent">
                            Gestion des Suivis PFE
                        </h1>
                        {/* Description des fonctionnalités */}
                        <p className="text-slate-400 text-base max-w-xl leading-relaxed">
                            Pilotez l'avancement des projets de fin d'études de vos classes, validez les sujets soumis, échangez avec vos étudiants et évaluez les rapports PDF déposés.
                        </p>
                        {/* Bouton retour vers l'espace personnel (Dashboard) */}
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

                    {/* Partie droite : encadré avec l'année scolaire active */}
                    <div className="flex flex-col gap-4 bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-md justify-center text-center">
                        <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider font-mono">Année Scolaire</div>
                        <div className="text-blue-300 font-bold flex items-center justify-center gap-2 text-sm bg-blue-500/10 border border-blue-500/20 py-2 rounded-xl">
                            SESSION ACTIVE : 2026
                        </div>
                        <p className="text-[11px] text-slate-400">Cliquez sur les grandes cartes ci-dessous pour ouvrir et gérer chaque catégorie.</p>
                    </div>
                </div>
            </div>

            {/* ============================================================
                SECTION CARTES STATISTIQUES INTERACTIVES
                5 cartes cliquables servant de navigation rapide entre les onglets :
                1. Projets Soumis (bleu) - sujets PFE à évaluer
                2. Stages Soumis (ambre) - stages en entreprise à évaluer
                3. Rapports PDF (vert) - fichiers déposés par les étudiants
                4. Étudiants Encadrés (violet) - étudiants sous votre supervision
                5. Ma Classe DWFS (indigo) - promotion complète de la classe
               ============================================================ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">

                {/* --- Carte 1 : Projets en attente de validation --- */}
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
                        {/* Icône liste, change de couleur quand l'onglet est actif */}
                        <div className={`p-3.5 rounded-xl transition-colors duration-300 ${activeTab === 'validations' ? 'bg-blue-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-blue-500 group-hover:text-white'}`}>
                            <ClipboardList className="w-6 h-6" />
                        </div>
                    </div>
                    <div>
                        {/* Nombre de projets en attente de validation */}
                        <div className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-baseline gap-2">
                            {pendingProjects.filter(p => ['en_attente', 'attente', 'en_cours'].includes(p.etat)).length}
                            <span className="text-xs font-semibold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">À Valider</span>
                        </div>
                        <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1 mt-2">
                            Voir les projets {activeTab === 'validations' ? '• Sélectionné' : '→'}
                        </span>
                    </div>
                </div>

                {/* --- Carte 2 : Stages en attente de validation --- */}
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
                        {/* Nombre de stages en attente */}
                        <div className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-baseline gap-2">
                            {pendingStages.filter(s => s.etat === 'attente').length}
                            <span className="text-xs font-semibold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">À Valider</span>
                        </div>
                        <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1 mt-2">
                            Voir les stages {activeTab === 'stages' ? '• Sélectionné' : '→'}
                        </span>
                    </div>
                </div>

                {/* --- Carte 3 : Rapports PDF déposés --- */}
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
                        {/* Nombre de rapports en attente */}
                        <div className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-baseline gap-2">
                            {pendingReportsCount}
                            {pendingReportsCount > 0 && <span className="text-xs font-semibold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">Nouveaux</span>}
                        </div>
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-2">
                            Voir les rapports {activeTab === 'rapports' ? '• Sélectionné' : '→'}
                        </span>
                    </div>
                </div>

                {/* --- Carte 4 : Étudiants encadrés par ce professeur --- */}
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
                        {/* Nombre d'étudiants encadrés */}
                        <div className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-baseline gap-2">
                            {students.length}
                            <span className="text-xs font-semibold text-violet-500 bg-violet-500/10 px-2 py-0.5 rounded-full border border-violet-500/20">Suivi actif</span>
                        </div>
                        <span className="text-xs font-semibold text-violet-600 dark:text-violet-400 flex items-center gap-1 mt-2">
                            Consulter mes étudiants {activeTab === 'students' ? '• Sélectionné' : '→'}
                        </span>
                    </div>
                </div>

                {/* --- Carte 5 : Classe DWFS complète (promotion) --- */}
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
                        {/* Nombre total d'étudiants dans la classe */}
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

            {/* ============================================================
                SECTION ONGLETS (TABS) : Contenu détaillé de chaque section
                Chaque onglet correspond à une des 5 cartes statistiques ci-dessus
               ============================================================ */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                {/* Barre de navigation des onglets */}
                <TabsList className="bg-background border p-1 rounded-xl w-full justify-start overflow-x-auto">
                    <TabsTrigger value="validations" className="rounded-lg">Projets</TabsTrigger>
                    <TabsTrigger value="stages" className="rounded-lg">Stages</TabsTrigger>
                    <TabsTrigger value="rapports" className="rounded-lg">Rapports</TabsTrigger>
                    <TabsTrigger value="students" className="rounded-lg">Étudiants Encadrés</TabsTrigger>
                    <TabsTrigger value="class" className="rounded-lg">Classe DWFS</TabsTrigger>
                </TabsList>

                {/* ========== ONGLET 1 : PROJETS DES ÉTUDIANTS (Validation/Refus) ========== */}
                <TabsContent value="validations" className="space-y-4">
                    {/* Titre de la section */}
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <ClipboardList className="w-5 h-5 text-primary" />
                        Projets de mes étudiants
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Projets soumis par les étudiants que vous encadrez. Validez-les pour les publier dans la bibliothèque.
                    </p>

                    {/* Affichage conditionnel : chargement / vide / liste des projets */}
                    {loading ? (
                        // Spinner de chargement
                        <div className="flex justify-center py-12">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
                        </div>
                    ) : pendingProjects.length === 0 ? (
                        // Message si aucun projet
                        <Card>
                            <CardContent className="p-8 text-center text-muted-foreground">
                                Aucun projet en attente de validation.
                            </CardContent>
                        </Card>
                    ) : (
                        // Boucle sur chaque projet pour afficher une carte avec boutons Valider/Refuser
                        pendingProjects.map((project) => (
                            <Card key={project.id} className="shadow-sm border-slate-200 dark:border-slate-800">
                                <CardContent className="p-6">
                                    {/* En-tête : titre du projet, nom de l'étudiant, filière, année + badge d'état */}
                                    <div className="flex justify-between items-start mb-4 gap-4">
                                        <div>
                                            <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100">{project.titre}</h3>
                                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                                Par: <span className="font-medium text-slate-700 dark:text-slate-300">{project.etudiant_nom}</span> • {getFiliereLabel(project.filiere)} • {project.annee}
                                            </p>
                                        </div>
                                        {/* Badge coloré selon l'état du projet */}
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
                                    {/* Description du projet (tronquée à 3 lignes) */}
                                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-5 line-clamp-3 leading-relaxed">{project.description}</p>
                                    {/* Boutons d'action : Voir détails, Refuser, Valider */}
                                    <div className="flex justify-end gap-2 flex-wrap">
                                        {/* Lien vers la page de détail du projet */}
                                        <Button variant="outline" size="sm" asChild className="border-slate-200 dark:border-slate-700">
                                            <Link to={`/projet/${project.id}`}>Voir détails</Link>
                                        </Button>
                                        {/* Boutons Refuser et Valider (affichés uniquement si le projet est en attente) */}
                                        {['en_attente', 'attente', 'en_cours'].includes(project.etat) && (
                                            <>
                                                {/* Bouton Refuser le projet */}
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="text-red-650 hover:bg-red-50 dark:hover:bg-red-950/20 border-red-200/50"
                                                    disabled={validatingId === project.id}
                                                    onClick={() => handleRejectProject(project.id)}
                                                >
                                                    <XCircle className="w-4 h-4 mr-1" /> Refuser
                                                </Button>
                                                {/* Bouton Valider le projet */}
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

                {/* ========== ONGLET 2 : STAGES DES ÉTUDIANTS (Validation/Refus) ========== */}
                <TabsContent value="stages" className="space-y-4">
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <Briefcase className="w-5 h-5 text-amber-500" />
                        Stages de mes étudiants
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Stages déclarés en entreprise par les étudiants que vous encadrez. Validez-les pour les publier dans la bibliothèque publique.
                    </p>

                    {/* Affichage conditionnel : chargement / vide / liste des stages */}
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
                        // Boucle sur chaque stage pour afficher une carte
                        pendingStages.map((stage) => (
                            <Card key={stage.id} className="shadow-sm border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
                                <CardContent className="p-6">
                                    {/* En-tête : nom de l'entreprise, étudiant, ville, année + badge d'état */}
                                    <div className="flex justify-between items-start mb-4 gap-4">
                                        <div>
                                            <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100">{stage.entreprise}</h3>
                                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                                Par: <span className="font-medium text-slate-700 dark:text-slate-300">{stage.etudiant_nom}</span> • {stage.ville} • {stage.annee}
                                            </p>
                                        </div>
                                        {/* Badge d'état du stage */}
                                        <Badge variant="outline" className={
                                            stage.etat === 'valide' ? 'border-green-500/30 text-green-700 bg-green-500/5 dark:text-green-400 font-medium' :
                                            stage.etat === 'refuse' ? 'border-red-500/30 text-red-700 bg-red-500/5 dark:text-red-400 font-medium' :
                                            'border-amber-500/30 text-amber-700 bg-amber-500/5 dark:text-amber-400 font-medium'
                                        }>
                                            {stage.etat === 'valide' ? 'Validé' : stage.etat === 'refuse' ? 'Refusé' : 'En attente'}
                                        </Badge>
                                    </div>
                                    {/* Description du stage */}
                                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-5 line-clamp-3 leading-relaxed">
                                        {stage.description || "Aucune description fournie pour ce stage."}
                                    </p>
                                    {/* Boutons d'action */}
                                    <div className="flex justify-end gap-2 flex-wrap">
                                        {/* Lien vers la page de détail du stage */}
                                        <Button variant="outline" size="sm" asChild className="border-slate-200 dark:border-slate-700">
                                            <Link to={`/stage/${stage.id}`}>Voir détails</Link>
                                        </Button>
                                        {/* Boutons Refuser et Valider (uniquement si le stage est en attente) */}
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


                {/* ========== ONGLET 3 : GESTION DES RAPPORTS PDF ========== */}
                <TabsContent value="rapports" className="space-y-4">
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <FileText className="w-5 h-5 text-primary" />
                        Gestion des rapports étudiants
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Consultez, validez, refusez ou supprimez les rapports PDF déposés.
                    </p>

                    {/* Affichage conditionnel : chargement / vide / liste des rapports */}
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
                            {/* Boucle sur chaque rapport pour afficher une carte */}
                            {reports.map((r) => (
                                <Card key={r.id} className="shadow-sm">
                                    <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        {/* Informations du rapport : titre, étudiant, projet/stage associé, date */}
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
                                        {/* Boutons d'action : Badge statut, Consulter, Valider, Refuser, Supprimer */}
                                        <div className="flex items-center gap-2 flex-wrap shrink-0">
                                            {/* Badge de statut du rapport */}
                                            <Badge variant="outline">
                                                {statutLabels[r.statut] || r.statut}
                                            </Badge>
                                            {/* Bouton Consulter : ouvre la modale de détail du rapport */}
                                            <Button size="sm" variant="outline" onClick={() => { setSelectedReport(r); setReportConsultOpen(true); }}>
                                                <Eye className="w-4 h-4 mr-1" /> Consulter
                                            </Button>
                                            {/* Boutons Valider/Refuser (uniquement si en attente et pas orphelin) */}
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
                                            {/* Bouton Supprimer le rapport */}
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

                {/* ========== ONGLET 4 : ÉTUDIANTS ENCADRÉS ========== */}
                <TabsContent value="students" className="space-y-4">
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <Users className="w-5 h-5 text-primary" />
                        Mes Étudiants Encadrés
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Étudiants qui vous ont choisi comme encadrant lors de la création de leur projet.
                    </p>

                    {/* Affichage conditionnel : chargement / vide / grille d'étudiants */}
                    {loading ? (
                        <div className="flex justify-center py-12">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
                        </div>
                    ) : students.length === 0 ? (
                        // Message si aucun étudiant n'est encadré
                        <Card>
                            <CardContent className="p-12 text-center text-muted-foreground">
                                <Users className="w-16 h-16 mx-auto mb-4 opacity-20" />
                                <h3 className="text-lg font-semibold mb-2">Aucun étudiant encadré</h3>
                                <p className="text-sm">Aucun étudiant ne vous a encore sélectionné comme encadrant.</p>
                            </CardContent>
                        </Card>
                    ) : (
                        // Grille de cartes d'étudiants (2 colonnes sur tablette)
                        <div className="grid gap-4 md:grid-cols-2">
                            {students.map((s: any) => (
                                <Card key={`${s.id}-${s.projet_titre}`} className="shadow-sm hover:shadow-md transition-shadow border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
                                    <CardContent className="p-5">
                                        <div className="flex items-start gap-4">
                                            {/* Avatar avec initiale du nom */}
                                            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-300 font-semibold text-lg shrink-0">
                                                {s.nom?.charAt(0)?.toUpperCase() || '?'}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                {/* Nom et email de l'étudiant */}
                                                <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100 truncate">{s.nom}</h3>
                                                <p className="text-[13px] text-slate-500 dark:text-slate-400 truncate">{s.email}</p>
                                                {/* Informations sur le projet de l'étudiant */}
                                                {s.projet_titre && (
                                                    <div className="mt-3 space-y-2">
                                                        {/* Titre du projet dans un encadré */}
                                                        <div className="flex items-center gap-1.5 p-2 rounded-md bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/50">
                                                            <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                                                            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                                                                {s.projet_titre}
                                                            </p>
                                                        </div>
                                                        {/* Badges : filière et état du projet */}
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

                {/* ========== ONGLET 5 : CLASSE DWFS COMPLÈTE (Promotion) ========== */}
                <TabsContent value="class" className="space-y-6">
                    {/* En-tête avec titre et filtre par genre */}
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
                        {/* Filtre par genre : Tous, Masculin, Féminin */}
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

                    {/* Barre de recherche pour filtrer par nom ou email */}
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

                    {/* Grille de cartes d'étudiants de la classe (2 à 4 colonnes selon la taille d'écran) */}
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {/* Filtrage des étudiants par recherche textuelle et genre */}
                        {CLASS_STUDENTS.filter((student) => {
                            const matchesSearch = student.nom.toLowerCase().includes(classSearchQuery.toLowerCase()) ||
                                student.email.toLowerCase().includes(classSearchQuery.toLowerCase());
                            const matchesGender = classGenderFilter === "Tous" || student.genre === classGenderFilter;
                            return matchesSearch && matchesGender;
                        }).map((s) => {
                            // Déterminer si l'étudiant est encadré par ce professeur
                            const isSupervisedByYou = s.statut === "Encadré par vous";
                            // Déterminer si l'étudiant est encore en recherche d'encadrant
                            const isSearch = s.statut === "En recherche";
                            
                            // Couleurs de l'avatar selon le genre (rose pour féminin, bleu pour masculin)
                            const isFemale = s.genre === "Féminin";
                            const avatarBg = isFemale
                                ? "bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 border-pink-200"
                                : "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-blue-200";

                            return (
                                <Card key={s.id} className={`shadow-sm hover:shadow-lg hover:border-indigo-400/50 transition-all duration-300 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden relative group ${
                                    isSupervisedByYou ? 'ring-2 ring-emerald-500/20 border-emerald-500/30' : ''
                                }`}>
                                    {/* Bande décorative colorée en haut de la carte */}
                                    <div className={`h-1.5 w-full ${
                                        isSupervisedByYou ? 'bg-emerald-500' : isFemale ? 'bg-pink-500' : 'bg-blue-500'
                                    }`} />
                                    
                                    <CardContent className="p-5">
                                        <div className="flex flex-col items-center text-center space-y-4">
                                            {/* Avatar circulaire avec les initiales du nom */}
                                            <div className={`w-16 h-16 rounded-full border-2 flex items-center justify-center font-bold text-xl relative ${avatarBg}`}>
                                                {s.nom.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                                                
                                                {/* Petit indicateur de statut en bas à droite de l'avatar */}
                                                <div className={`absolute bottom-0 right-0 w-4.5 h-4.5 rounded-full border-2 border-white dark:border-slate-950 flex items-center justify-center ${
                                                    isSupervisedByYou ? 'bg-emerald-500' : isSearch ? 'bg-amber-500' : 'bg-blue-500'
                                                }`} />
                                            </div>

                                            {/* Nom de l'étudiant et email */}
                                            <div className="space-y-1">
                                                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100 leading-tight group-hover:text-primary transition-colors flex items-center justify-center gap-1">
                                                    {s.nom}
                                                    {/* Badge spécial pour identifier les créateurs du projet */}
                                                    {s.nom.toLowerCase().includes("aotarid") && (
                                                        <span className="text-[10px] bg-indigo-500/10 text-indigo-500 px-1.5 py-0.5 rounded-md font-normal border border-indigo-500/20">Moi</span>
                                                    )}
                                                    {s.nom.toLowerCase().includes("yassir") && (
                                                        <span className="text-[10px] bg-violet-500/10 text-violet-500 px-1.5 py-0.5 rounded-md font-normal border border-violet-500/20">Collègue</span>
                                                    )}
                                                </h3>
                                                {/* Lien mailto pour l'email */}
                                                <a href={`mailto:${s.email}`} className="text-xs text-muted-foreground hover:underline hover:text-primary block">
                                                    {s.email}
                                                </a>
                                            </div>

                                            {/* Badges de genre et de statut d'encadrement */}
                                            <div className="flex gap-1.5 flex-wrap justify-center pt-1">
                                                {/* Badge genre (Masculin/Féminin) */}
                                                <Badge variant="outline" className={`text-[10px] font-bold px-2 py-0.5 border ${
                                                    isFemale 
                                                        ? 'bg-pink-50 text-pink-700 border-pink-100 dark:bg-pink-900/10 dark:text-pink-400 dark:border-pink-900/30' 
                                                        : 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-900/10 dark:text-blue-400 dark:border-blue-900/30'
                                                }`}>
                                                    {s.genre}
                                                </Badge>

                                                {/* Badge statut d'encadrement (Encadré par vous / En recherche / Encadré) */}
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

                                            {/* Encadré avec le nom du projet PFE de l'étudiant */}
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

            {/* ============================================================
                MODALE DE CONSULTATION DÉTAILLÉE D'UN RAPPORT PDF
                S'ouvre quand le professeur clique sur "Consulter" dans l'onglet Rapports
                Affiche : titre, étudiant, statut, lien PDF, boutons Valider/Refuser/Supprimer
               ============================================================ */}
            <Dialog open={reportConsultOpen} onOpenChange={setReportConsultOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Détail du rapport</DialogTitle>
                        <DialogDescription>Informations du document soumis par l&apos;étudiant.</DialogDescription>
                    </DialogHeader>
                    {/* Contenu de la modale si un rapport est sélectionné */}
                    {selectedReport && (
                        <div className="space-y-4 text-sm">
                            {/* Titre du rapport */}
                            <div>
                                <p className="text-muted-foreground">Titre</p>
                                <p className="font-medium">{selectedReport.titre}</p>
                            </div>
                            {/* Nom de l'étudiant */}
                            <div>
                                <p className="text-muted-foreground">Étudiant</p>
                                <p className="font-medium">{selectedReport.etudiant_nom || "—"}</p>
                            </div>
                            {/* Statut du rapport */}
                            <div>
                                <p className="text-muted-foreground">Statut</p>
                                <p className="font-medium">{statutLabels[selectedReport.statut] || selectedReport.statut}</p>
                            </div>
                            {/* Bouton pour ouvrir le PDF dans un nouvel onglet */}
                            {getReportFileUrl(selectedReport.chemin_fichier) && (
                                <Button asChild className="w-full">
                                    <a href={getReportFileUrl(selectedReport.chemin_fichier)!} target="_blank" rel="noopener noreferrer">
                                        <ExternalLink className="w-4 h-4 mr-2" /> Ouvrir le PDF
                                    </a>
                                </Button>
                            )}
                            {/* Boutons Valider et Refuser (si le rapport est en attente et pas orphelin) */}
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
                            {/* Bouton de suppression définitive du rapport */}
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

// Exportation du composant Professor pour qu'il soit utilisable dans le routeur (App.tsx)
export default Professor;
