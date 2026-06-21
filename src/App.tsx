/**
 * FICHIER : App.tsx
 * RÔLE : Composant racine de l'application React (Frontend SPA)
 * BUT : Ce fichier définit toutes les routes (URLs) de l'application,
 *       configure les providers globaux (authentification JWT, cache de requêtes,
 *       notifications toast, tooltips), et organise la navigation entre les pages.
 *       Chaque route est associée à un composant de page, enveloppé dans le Layout
 *       (barre de navigation + pied de page) sauf la page d'authentification.
 */

// Importation du composant Toaster de shadcn/ui pour les notifications visuelles (style classique)
import { Toaster } from "@/components/ui/toaster";
// Importation du contexte d'authentification (gère le token JWT et les infos utilisateur)
import { AuthProvider } from "@/contexts/AuthContext";
// Importation du Toaster de Sonner (autre bibliothèque de notifications, style toast moderne)
import { Toaster as Sonner } from "@/components/ui/sonner";
// Importation du provider de tooltips (infobulles au survol des éléments)
import { TooltipProvider } from "@/components/ui/tooltip";
// Importation de React Query pour la gestion du cache des requêtes API
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
// Importation de React Router DOM pour la navigation SPA (sans rechargement de page)
import { BrowserRouter, Routes, Route } from "react-router-dom";
// Importation du composant Layout qui englobe les pages (Navbar + Footer + CommandPalette)
import { Layout } from "@/components/layout/Layout";

// Importation de toutes les pages de l'application
import Index from "./pages/Index"; // Page d'accueil
import Bibliotheque from "./pages/Bibliotheque"; // Page de la bibliothèque générale
import BibliotequeProjets from "./pages/BibliotequeProjets"; // Page listant tous les projets validés
import BibliotequeStages from "./pages/BibliotequeStages"; // Page listant tous les stages validés
import ProjetDetail from "./pages/ProjetDetail"; // Page de détail d'un projet spécifique
import StageDetail from "./pages/StageDetail"; // Page de détail d'un stage spécifique
import Rapports from "./pages/Rapports"; // Page des rapports déposés
import Auth from "./pages/Auth"; // Page de connexion / inscription
import Dashboard from "./pages/Dashboard"; // Tableau de bord de l'étudiant
import APropos from "./pages/APropos"; // Page "À propos" du projet
import NotFound from "./pages/NotFound"; // Page 404 (route non trouvée)
import Contact from "./pages/Contact"; // Page de contact
import Admin from "./pages/Admin"; // Tableau de bord de l'administrateur
import Professor from "./pages/Professor"; // Tableau de bord de l'encadrant (professeur)

// Création d'une instance de QueryClient pour React Query (gestion du cache des données API)
const queryClient = new QueryClient();

/**
 * Composant App : composant racine qui englobe toute l'application
 * Structure des providers (de l'extérieur vers l'intérieur) :
 * 1. QueryClientProvider : fournit le cache de requêtes à tous les composants enfants
 * 2. AuthProvider : fournit le contexte d'authentification (user, token, login, logout)
 * 3. TooltipProvider : active les infobulles dans toute l'application
 * 4. BrowserRouter : active la navigation par URL dans le navigateur
 */
const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        {/* Composants de notification globaux (affichent les toasts partout dans l'app) */}
        <Toaster />
        <Sonner />
        {/* BrowserRouter : gère l'historique de navigation et les URLs */}
        <BrowserRouter>
          {/* Routes : conteneur de toutes les routes de l'application */}
          <Routes>
            {/* Page d'authentification SANS le Layout (pas de Navbar ni Footer) */}
            <Route path="/auth" element={<Auth />} />
            {/* Tableau de bord général avec le Layout */}
            <Route path="/dashboard" element={<Layout><Dashboard /></Layout>} />

            {/* ===== Pages publiques avec Layout (Navbar + Footer) ===== */}
            {/* Page d'accueil - route racine "/" */}
            <Route path="/" element={<Layout><Index /></Layout>} />
            {/* Bibliothèque générale - recherche avancée */}
            <Route path="/bibliotheque" element={<Layout><Bibliotheque /></Layout>} />
            {/* Liste des projets validés de la bibliothèque */}
            <Route path="/bibliotheque/projets" element={<Layout><BibliotequeProjets /></Layout>} />
            {/* Liste des stages validés de la bibliothèque */}
            <Route path="/bibliotheque/stages" element={<Layout><BibliotequeStages /></Layout>} />
            {/* Détail d'un projet spécifique - :id est un paramètre dynamique (ex: /projet/5) */}
            <Route path="/projet/:id" element={<Layout><ProjetDetail /></Layout>} />
            {/* Détail d'un stage spécifique - :id est un paramètre dynamique */}
            <Route path="/stage/:id" element={<Layout><StageDetail /></Layout>} />
            {/* Page de consultation des rapports */}
            <Route path="/rapports" element={<Layout><Rapports /></Layout>} />
            {/* Page "À propos" du projet */}
            <Route path="/a-propos" element={<Layout><APropos /></Layout>} />
            {/* Page de contact */}
            <Route path="/contact" element={<Layout><Contact /></Layout>} />

            {/* ===== Pages spécifiques par rôle utilisateur ===== */}
            {/* Espace étudiant - tableau de bord personnalisé */}
            <Route path="/app/etudiant" element={<Layout><Dashboard /></Layout>} />
            {/* Espace administrateur - gestion complète de la plateforme */}
            <Route path="/app/admin" element={<Layout><Admin /></Layout>} />
            {/* Route alternative pour l'admin */}
            <Route path="/admin" element={<Layout><Admin /></Layout>} />
            {/* Espace encadrant (professeur) - validation des projets et suivi */}
            <Route path="/app/encadrant" element={<Layout><Professor /></Layout>} />
            {/* Routes alternatives pour l'espace professeur */}
            <Route path="/app/professor" element={<Layout><Professor /></Layout>} />
            <Route path="/professor" element={<Layout><Professor /></Layout>} />

            {/* Route "catch-all" : toute URL non reconnue affiche la page 404 */}
            <Route path="*" element={<Layout><NotFound /></Layout>} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

// Exportation du composant App pour être utilisé dans main.tsx
export default App;
