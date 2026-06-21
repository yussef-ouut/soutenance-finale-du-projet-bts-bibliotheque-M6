/**
 * FICHIER : Navbar.tsx
 * RÔLE : Barre de navigation principale de l'application (Header)
 * BUT : Ce composant affiche la barre de navigation fixe en haut de chaque page.
 *       Il gère : les liens de navigation, le logo, le mode sombre/clair,
 *       le bouton de recherche (CommandPalette), les notifications en temps réel,
 *       le menu utilisateur (connexion/déconnexion/dashboard), et le menu mobile responsive.
 *       La Navbar devient transparente ou avec effet "glass" selon le scroll.
 */

// Importation des hooks React : useState pour les états, useEffect pour les effets secondaires
import { useState, useEffect } from "react";
// Importation de Link pour la navigation SPA et useLocation pour connaître la page actuelle
import { Link, useLocation } from "react-router-dom";
// Importation du hook d'authentification pour accéder aux infos de l'utilisateur connecté
import { useAuth } from "@/contexts/AuthContext";
// Importation du composant Button de shadcn/ui
import { Button } from "@/components/ui/button";
// Importation des icônes Lucide utilisées dans la barre de navigation
import {
  Menu,              // Icône du menu hamburger (mobile)
  X,                 // Icône de fermeture (X)
  Moon,              // Icône lune (mode sombre)
  Sun,               // Icône soleil (mode clair)
  Search,            // Icône loupe (recherche)
  GraduationCap,     // Icône chapeau diplômé (accueil)
  Library,           // Icône bibliothèque
  FolderKanban,      // Icône dossier projets
  Briefcase,         // Icône mallette (stages)
  FileText,          // Icône document (rapports)
  Mail,              // Icône courrier (contact)
  LogIn,             // Icône connexion
  LayoutDashboard,   // Icône tableau de bord
  ChevronDown,       // Icône flèche vers le bas (dropdown)
  Bell               // Icône cloche (notifications)
} from "lucide-react";
// Importation des composants de menu déroulant de shadcn/ui
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
// Importation du module API pour les appels au backend
import { api } from "@/lib/api";

/**
 * navLinks : tableau des liens de navigation affichés dans la barre
 * Chaque lien a un nom, une URL (href), et une icône associée
 * Ces liens sont affichés à la fois dans la version desktop et mobile
 */
const navLinks = [
  { name: "Accueil", href: "/", icon: GraduationCap },
  { name: "BTS Marrakech M6", href: "/bibliotheque", icon: Library },
  { name: "Projets", href: "/bibliotheque/projets", icon: FolderKanban },
  { name: "Stages", href: "/bibliotheque/stages", icon: Briefcase },
  { name: "Rapports", href: "/rapports", icon: FileText },
  { name: "Contact", href: "/contact", icon: Mail },
];

/**
 * Composant Navbar : barre de navigation principale de l'application
 * Fixée en haut de la page, elle change d'apparence au scroll (effet glass)
 */
export function Navbar() {
  // État pour détecter si l'utilisateur a scrollé (change l'apparence de la navbar)
  const [isScrolled, setIsScrolled] = useState(false);
  // État pour ouvrir/fermer le menu mobile (hamburger)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  // État pour le mode sombre (dark mode)
  const [isDark, setIsDark] = useState(false);
  // Hook pour connaître la route actuelle (ex: "/bibliotheque") et mettre en surbrillance le lien actif
  const location = useLocation();

  // Récupération des données d'authentification depuis le contexte global
  const { isAuthenticated, user, logout } = useAuth();
  
  // État pour stocker la liste des notifications de l'utilisateur
  const [notifications, setNotifications] = useState<any[]>([]);
  // État pour le compteur de notifications non lues
  const [unreadCount, setUnreadCount] = useState(0);

  // Récupération du rôle de l'utilisateur depuis ses données
  const userRole = user?.role;

  /**
   * useEffect : charge les notifications depuis le backend et les rafraîchit toutes les 15 secondes
   * Appelle GET /notifications/unread pour le compteur et GET /notifications pour la liste
   * Ne s'exécute que si l'utilisateur est authentifié
   */
  useEffect(() => {
    // Si l'utilisateur n'est pas connecté, on ne charge pas les notifications
    if (!isAuthenticated) return;

    // Fonction asynchrone pour récupérer les notifications du backend
    const fetchNotifications = async () => {
      try {
        // Appel API GET /notifications/unread : récupère le nombre de notifications non lues
        const countData = await api.fetch<{ unread: number }>('/notifications/unread');
        setUnreadCount(countData.unread || 0);

        // Appel API GET /notifications : récupère la liste complète des notifications
        const listData = await api.fetch<any[]>('/notifications');
        setNotifications(listData || []);
      } catch (error) {
        console.error("Failed to load notifications", error);
      }
    };

    // Premier chargement des notifications
    fetchNotifications();
    // Mise en place d'un polling (rafraîchissement) toutes les 15 secondes
    const interval = setInterval(fetchNotifications, 15000);
    // Nettoyage : arrêt du polling quand le composant est démonté
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  /**
   * Fonction handleMarkAllAsRead : marque TOUTES les notifications comme lues
   * Appelle PUT /notifications sans id spécifique pour tout marquer comme lu
   */
  const handleMarkAllAsRead = async () => {
    try {
      // Appel API PUT /notifications : marque toutes les notifications comme lues
      await api.fetch('/notifications', { method: 'PUT', body: {} });
      // Réinitialisation du compteur de notifications non lues
      setUnreadCount(0);
      // Mise à jour locale : toutes les notifications reçoivent une date de lecture
      setNotifications(prev => prev.map(n => ({ ...n, read_at: new Date().toISOString() })));
    } catch (error) {
      console.error("Failed to mark notifications as read", error);
    }
  };

  /**
   * Fonction handleMarkOneAsRead : marque UNE notification spécifique comme lue
   * @param id - L'identifiant de la notification à marquer comme lue
   */
  const handleMarkOneAsRead = async (id: number) => {
    try {
      // Appel API PUT /notifications avec l'id de la notification à marquer
      await api.fetch('/notifications', { method: 'PUT', body: { id } });
      // Décrémentation du compteur (minimum 0)
      setUnreadCount(prev => Math.max(0, prev - 1));
      // Mise à jour locale de la notification spécifique
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read_at: new Date().toISOString() } : n));
    } catch (error) {
      console.error("Failed to mark notification as read", error);
    }
  };

  /**
   * useEffect : détecte le scroll pour changer l'apparence de la Navbar
   * Si l'utilisateur a scrollé de plus de 10px, la Navbar devient "glass" (transparente avec flou)
   */
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    // Écoute de l'événement de scroll
    window.addEventListener("scroll", handleScroll);
    // Nettoyage de l'écouteur au démontage
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  /**
   * useEffect : détecte le mode sombre au chargement initial
   * Vérifie si la classe "dark" est présente sur l'élément <html>
   */
  useEffect(() => {
    const isDarkMode = document.documentElement.classList.contains("dark");
    setIsDark(isDarkMode);
  }, []);

  /**
   * Fonction toggleDarkMode : bascule entre le mode clair et le mode sombre
   * Ajoute ou retire la classe "dark" sur l'élément <html>
   */
  const toggleDarkMode = () => {
    document.documentElement.classList.toggle("dark");
    setIsDark(!isDark);
  };

  /**
   * Fonction getDashboardLink : retourne le lien du tableau de bord selon le rôle de l'utilisateur
   * - Étudiant => /app/etudiant
   * - Encadrant => /app/encadrant
   * - Administrateur => /app/admin
   */
  const getDashboardLink = () => {
    switch (userRole) {
      case "etudiant": return "/app/etudiant";
      case "encadrant": return "/app/encadrant";
      case "administrateur": return "/app/admin";
      default: return "/auth";
    }
  };

  return (
    // En-tête fixe en haut de la page avec transition d'apparence au scroll
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? "glass-navbar shadow-sm" : "bg-transparent"
        }`}
    >
      <div className="container mx-auto px-4">
        {/* Navigation : disposition flex avec logo à gauche et actions à droite */}
        <nav className="flex items-center justify-between h-16">
          {/* ===== Logo du site ===== */}
          <Link to="/" className="flex items-center gap-3 group">
            {/* Image du logo BTS M6 */}
            <div className="w-10 h-10 rounded-lg overflow-hidden flex items-center justify-center transition-transform group-hover:scale-105">
              <img src="/logo-bts.jpg" alt="BTS M6 Logo" className="w-full h-full object-cover" />
            </div>
            {/* Texte du logo (masqué sur petits écrans) */}
            <span className="font-bold text-xl hidden sm:block">
              <span className="text-primary">Bibliotheque</span>
              <span className="text-muted-foreground"> BTS M6</span>
            </span>
          </Link>

          {/* ===== Navigation Desktop (masquée sur mobile) ===== */}
          <div className="hidden lg:flex items-center gap-1">
            {/* Boucle sur les liens de navigation */}
            {navLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${location.pathname === link.href
                  ? "bg-primary/10 text-primary"           // Style du lien actif
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary" // Style des liens inactifs
                  }`}
              >
                {link.name}
              </Link>
            ))}
          </div>

          {/* ===== Actions à droite de la Navbar ===== */}
          <div className="flex items-center gap-2">
            {/* Bouton de recherche - déclenche la CommandPalette (Ctrl+K) */}
            <Button
              variant="ghost"
              size="icon"
              className="hidden sm:flex"
              onClick={() => {
                // Simule un appui Ctrl+K pour ouvrir la palette de commandes
                const event = new KeyboardEvent("keydown", {
                  key: "k",
                  metaKey: true,
                });
                document.dispatchEvent(event);
              }}
            >
              <Search className="h-5 w-5" />
            </Button>

            {/* Bouton de bascule Mode Sombre / Mode Clair */}
            <Button variant="ghost" size="icon" onClick={toggleDarkMode}>
              {/* Affiche le soleil en mode sombre, la lune en mode clair */}
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>

            {/* ===== Menu déroulant des Notifications (visible si connecté) ===== */}
            {isAuthenticated && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  {/* Bouton cloche avec badge du nombre de notifications non lues */}
                  <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {/* Badge rouge avec le compteur de notifications non lues */}
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold animate-pulse">
                        {unreadCount}
                      </span>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                {/* Contenu du menu déroulant des notifications */}
                <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto glass p-2 border-slate-200 dark:border-slate-800">
                  {/* En-tête avec titre et bouton "tout marquer comme lu" */}
                  <div className="flex items-center justify-between px-3 py-2 border-b border-border/50 mb-2">
                    <span className="font-semibold text-sm">Notifications</span>
                    {unreadCount > 0 && (
                      <button 
                        onClick={handleMarkAllAsRead}
                        className="text-xs text-primary hover:underline font-medium"
                      >
                        Tout marquer comme lu
                      </button>
                    )}
                  </div>
                  {/* Liste des notifications ou message "aucune notification" */}
                  {notifications.length === 0 ? (
                    <div className="text-center py-6 text-sm text-muted-foreground">
                      Aucune notification
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {/* Boucle sur chaque notification */}
                      {notifications.map((notif) => {
                        // Vérifie si la notification n'a pas été lue
                        const isUnread = !notif.read_at;
                        return (
                          <div 
                            key={notif.id} 
                            onClick={() => isUnread && handleMarkOneAsRead(notif.id)}
                            className={`p-3 rounded-lg text-xs transition-colors cursor-pointer ${
                              isUnread 
                                ? "bg-primary/5 hover:bg-primary/10 border-l-2 border-primary font-medium" // Style notification non lue
                                : "hover:bg-secondary/50 text-muted-foreground" // Style notification lue
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              {/* Message de la notification */}
                              <p className="flex-1 leading-snug">{notif.message}</p>
                              {/* Point indicateur de notification non lue (pulsation) */}
                              {isUnread && (
                                <span className="w-2 bg-primary rounded-full mt-1.5 h-2 shrink-0 animate-pulse" />
                              )}
                            </div>
                            {/* Date et heure de la notification en format français */}
                            <span className="text-[10px] text-muted-foreground block mt-1">
                              {new Date(notif.created_at).toLocaleDateString("fr-FR", {
                                hour: "2-digit",
                                minute: "2-digit"
                              })}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* ===== Boutons d'authentification ===== */}
            {isAuthenticated ? (
              // Si connecté : menu déroulant avec "Mon espace" et "Déconnexion"
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2">
                    <LayoutDashboard className="h-4 w-4" />
                    <span className="hidden sm:inline">Tableau de bord</span>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {/* Lien vers le tableau de bord spécifique au rôle de l'utilisateur */}
                  <DropdownMenuItem asChild>
                    <Link to={getDashboardLink()}>Mon espace</Link>
                  </DropdownMenuItem>
                  {/* Bouton de déconnexion */}
                  <DropdownMenuItem onClick={logout}>Déconnexion</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              // Si déconnecté : boutons de connexion
              <>
                {/* Bouton "Se connecter" (visible sur desktop) */}
                <Link to="/auth" className="hidden sm:block">
                  <Button variant="ghost" className="gap-2">
                    <LogIn className="h-4 w-4" />
                    Se connecter
                  </Button>
                </Link>
                {/* Bouton "Accéder à l'espace" (visible partout) */}
                <Link to="/auth">
                  <Button className="gap-2">
                    Accéder à l'espace
                  </Button>
                </Link>
              </>
            )}

            {/* ===== Bouton du menu mobile (hamburger) - visible uniquement sur mobile ===== */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {/* Affiche X si le menu est ouvert, sinon affiche l'icône hamburger */}
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </nav>

        {/* ===== Menu mobile (affiché uniquement quand isMobileMenuOpen est true) ===== */}
        {isMobileMenuOpen && (
          <div className="lg:hidden glass rounded-xl p-4 mb-4 animate-fade-in">
            <div className="flex flex-col gap-2">
              {/* Boucle sur les liens de navigation pour le menu mobile */}
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  onClick={() => setIsMobileMenuOpen(false)} // Ferme le menu au clic sur un lien
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${location.pathname === link.href
                    ? "bg-primary/10 text-primary"           // Style du lien actif
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary" // Style inactif
                    }`}
                >
                  {/* Icône du lien */}
                  <link.icon className="h-5 w-5" />
                  {/* Nom du lien */}
                  {link.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
