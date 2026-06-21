/**
 * FICHIER : CommandPalette.tsx
 * RÔLE : Palette de commandes (recherche rapide) de l'application
 * BUT : Ce composant fournit une interface de recherche rapide accessible via le raccourci
 *       clavier Ctrl+K (ou ⌘+K sur Mac). Il permet de naviguer rapidement entre les pages,
 *       de rechercher des projets et stages récents, et d'accéder à des actions rapides
 *       (connexion, profil, paramètres). C'est similaire à la palette de commandes de VS Code.
 *       Utilise le composant Command de shadcn/ui (basé sur cmdk).
 */

// Importation des hooks React
import { useEffect, useState } from "react";
// Importation du hook useNavigate pour la navigation programmatique
import { useNavigate } from "react-router-dom";
// Importation des composants Command de shadcn/ui (palette de commandes)
import {
  CommandDialog,     // Modale de la palette de commandes
  CommandEmpty,      // Message affiché quand aucun résultat n'est trouvé
  CommandGroup,      // Groupe de commandes avec un titre
  CommandInput,      // Champ de recherche de la palette
  CommandItem,       // Un élément sélectionnable dans la liste
  CommandList,       // Liste des résultats
  CommandSeparator,  // Séparateur visuel entre les groupes
} from "@/components/ui/command";
// Importation des icônes Lucide utilisées dans la palette
import {
  Home,          // Icône maison (accueil)
  Library,       // Icône bibliothèque
  FolderKanban,  // Icône dossier (projets)
  Briefcase,     // Icône mallette (stages)
  FileText,      // Icône document (rapports)
  Mail,          // Icône courrier (contact)
  LogIn,         // Icône connexion
  User,          // Icône utilisateur (profil)
  Settings,      // Icône engrenage (paramètres)
  Search,        // Icône loupe (recherche)
} from "lucide-react";

/**
 * navigationItems : liste des pages accessibles via la navigation rapide
 * Chaque élément a un nom, une URL, une icône et des mots-clés pour la recherche
 */
const navigationItems = [
  { name: "Accueil", href: "/", icon: Home, keywords: ["home", "main"] },
  { name: "Bibliothèque", href: "/bibliotheque", icon: Library, keywords: ["library", "browse"] },
  { name: "Projets", href: "/bibliotheque/projets", icon: FolderKanban, keywords: ["projects", "pfe"] },
  { name: "Stages", href: "/bibliotheque/stages", icon: Briefcase, keywords: ["internships", "stage"] },
  { name: "Rapports", href: "/rapports", icon: FileText, keywords: ["reports", "documents"] },
  { name: "Contact", href: "/contact", icon: Mail, keywords: ["contact", "email"] },
];

/**
 * quickActions : actions rapides accessibles depuis la palette de commandes
 * Permettent un accès direct aux pages de connexion, profil et paramètres
 */
const quickActions = [
  { name: "Se connecter", href: "/auth", icon: LogIn, keywords: ["login", "connexion"] },
  { name: "Mon profil", href: "/profil", icon: User, keywords: ["profile", "account"] },
  { name: "Paramètres", href: "/parametres", icon: Settings, keywords: ["settings"] },
];

/**
 * mockProjects : données de démonstration pour les projets récents
 * Dans une version finale, ces données seraient chargées depuis l'API backend
 */
const mockProjects = [
  { id: "1", title: "Application de gestion de stock", type: "projet" },
  { id: "2", title: "Plateforme e-learning", type: "projet" },
  { id: "3", title: "Système de réservation", type: "projet" },
];

/**
 * mockStages : données de démonstration pour les stages récents
 * Dans une version finale, ces données seraient chargées depuis l'API backend
 */
const mockStages = [
  { id: "1", title: "Stage chez OCP Group - Développeur Full Stack", type: "stage" },
  { id: "2", title: "Stage chez INWI - Data Analyst", type: "stage" },
];

/**
 * Composant CommandPalette : modale de recherche rapide et navigation
 * S'ouvre avec Ctrl+K (ou ⌘+K sur Mac) et permet de chercher/naviguer rapidement
 */
export function CommandPalette() {
  // État pour contrôler l'ouverture/fermeture de la palette de commandes
  const [open, setOpen] = useState(false);
  // Hook pour naviguer vers une page de manière programmatique
  const navigate = useNavigate();

  /**
   * useEffect : écoute le raccourci clavier Ctrl+K pour ouvrir/fermer la palette
   * Intercepte l'événement keydown et vérifie si c'est Ctrl+K ou ⌘+K (Mac)
   */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      // Vérifie si la touche K est pressée avec Ctrl (Windows) ou Cmd (Mac)
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault(); // Empêche le comportement par défaut du navigateur
        setOpen((open) => !open); // Bascule l'état ouvert/fermé
      }
    };

    // Ajout de l'écouteur d'événement clavier
    document.addEventListener("keydown", down);
    // Nettoyage : suppression de l'écouteur au démontage du composant
    return () => document.removeEventListener("keydown", down);
  }, []);

  /**
   * Fonction handleSelect : gère la sélection d'un élément dans la palette
   * Ferme la palette et navigue vers la page sélectionnée
   * @param href - L'URL de la page vers laquelle naviguer
   */
  const handleSelect = (href: string) => {
    setOpen(false);   // Ferme la palette de commandes
    navigate(href);   // Navigation vers la page sélectionnée
  };

  return (
    // Dialogue de la palette de commandes (modale)
    <CommandDialog open={open} onOpenChange={setOpen}>
      {/* Champ de recherche avec placeholder en français */}
      <CommandInput placeholder="Rechercher une page, un projet, un stage..." />
      {/* Liste des résultats de recherche */}
      <CommandList>
        {/* Message affiché quand aucun résultat ne correspond à la recherche */}
        <CommandEmpty>Aucun résultat trouvé.</CommandEmpty>
        
        {/* ===== Groupe "Navigation" : liens vers les pages principales ===== */}
        <CommandGroup heading="Navigation">
          {navigationItems.map((item) => (
            <CommandItem
              key={item.href}
              onSelect={() => handleSelect(item.href)}
              className="gap-3"
            >
              {/* Icône de l'élément */}
              <item.icon className="h-4 w-4 text-muted-foreground" />
              {/* Nom de la page */}
              <span>{item.name}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        {/* Séparateur visuel entre les groupes */}
        <CommandSeparator />

        {/* ===== Groupe "Projets récents" : accès rapide aux projets ===== */}
        <CommandGroup heading="Projets récents">
          {mockProjects.map((project) => (
            <CommandItem
              key={project.id}
              onSelect={() => handleSelect(`/projet/${project.id}`)}
              className="gap-3"
            >
              {/* Icône dossier en couleur primaire */}
              <FolderKanban className="h-4 w-4 text-primary" />
              {/* Titre du projet */}
              <span>{project.title}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        {/* Séparateur visuel */}
        <CommandSeparator />

        {/* ===== Groupe "Stages récents" : accès rapide aux stages ===== */}
        <CommandGroup heading="Stages récents">
          {mockStages.map((stage) => (
            <CommandItem
              key={stage.id}
              onSelect={() => handleSelect(`/stage/${stage.id}`)}
              className="gap-3"
            >
              {/* Icône mallette en couleur accent */}
              <Briefcase className="h-4 w-4 text-accent" />
              {/* Titre du stage */}
              <span>{stage.title}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        {/* Séparateur visuel */}
        <CommandSeparator />

        {/* ===== Groupe "Actions rapides" : connexion, profil, paramètres ===== */}
        <CommandGroup heading="Actions rapides">
          {quickActions.map((action) => (
            <CommandItem
              key={action.href}
              onSelect={() => handleSelect(action.href)}
              className="gap-3"
            >
              {/* Icône de l'action */}
              <action.icon className="h-4 w-4 text-muted-foreground" />
              {/* Nom de l'action */}
              <span>{action.name}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
      
      {/* ===== Barre d'aide en bas de la palette ===== */}
      {/* Affiche les raccourcis clavier disponibles */}
      <div className="border-t border-border p-2">
        <p className="text-xs text-muted-foreground text-center">
          {/* Raccourci pour ouvrir la palette */}
          <kbd className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-xs">⌘</kbd>
          {" + "}
          <kbd className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-xs">K</kbd>
          {" pour ouvrir • "}
          {/* Raccourci pour sélectionner */}
          <kbd className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-xs">↵</kbd>
          {" pour sélectionner"}
        </p>
      </div>
    </CommandDialog>
  );
}
