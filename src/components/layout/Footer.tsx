/**
 * FICHIER : Footer.tsx
 * RÔLE : Pied de page (Footer) de l'application
 * BUT : Ce composant affiche le bas de chaque page avec :
 *       - Des liens organisés par catégorie (Produit, Bibliothèque, Espace Étudiant, etc.)
 *       - Le logo et le copyright du site
 *       - Les liens vers les réseaux sociaux (GitHub, LinkedIn, Email)
 *       - La mention du projet PFE
 *       Il est affiché sur toutes les pages via le composant Layout.
 */

// Importation de Link pour la navigation SPA (pas de rechargement de page)
import { Link } from "react-router-dom";
// Importation des icônes pour les réseaux sociaux et le logo
import { GraduationCap, Github, Linkedin, Mail } from "lucide-react";

/**
 * footerLinks : objet contenant tous les liens du pied de page, organisés par catégorie
 * Chaque catégorie a un titre et un tableau de liens (nom + URL)
 * Cette structure facilite la génération dynamique du footer via une boucle
 */
const footerLinks = {
  // Catégorie "Produit" : liens généraux sur la plateforme
  produit: {
    title: "Produit",
    links: [
      { name: "Fonctionnalités", href: "/fonctionnalites" },
      { name: "À propos", href: "/a-propos" },
      { name: "Contact", href: "/contact" },
    ],
  },
  // Catégorie "Bibliothèque" : liens vers les ressources pédagogiques
  bibliotheque: {
    title: "Bibliothèque",
    links: [
      { name: "Projets validés", href: "/bibliotheque/projets" },
      { name: "Stages validés", href: "/bibliotheque/stages" },
      { name: "Recherche avancée", href: "/bibliotheque" },
    ],
  },
  // Catégorie "Espace Étudiant" : liens pour les étudiants connectés
  etudiant: {
    title: "Espace Étudiant",
    links: [
      { name: "Mon projet", href: "/app/etudiant" },
      { name: "Suivi d'avancement", href: "/app/etudiant/suivi" },
      { name: "Dépôt de rapport", href: "/app/etudiant/rapport" },
    ],
  },
  // Catégorie "Espace Encadrant" : liens pour les professeurs encadrants
  encadrant: {
    title: "Espace Encadrant",
    links: [
      { name: "Espace encadrant", href: "/professor" },
      { name: "Validation projets", href: "/professor" },
      { name: "Gestion des rapports", href: "/professor?tab=rapports" },
    ],
  },
  // Catégorie "Administration" : liens pour les administrateurs
  admin: {
    title: "Administration",
    links: [
      { name: "Gestion utilisateurs", href: "/app/admin" },
      { name: "Publications", href: "/app/admin/publications" },
      { name: "Statistiques", href: "/app/admin/stats" },
    ],
  },
  // Catégorie "Légal" : liens vers les pages juridiques
  legal: {
    title: "Légal",
    links: [
      { name: "Mentions légales", href: "/mentions-legales" },
      { name: "Politique de confidentialité", href: "/confidentialite" },
      { name: "CGU", href: "/cgu" },
    ],
  },
};

/**
 * Composant Footer : pied de page complet avec navigation par catégories et liens sociaux
 */
export function Footer() {
  return (
    // Conteneur du footer avec fond semi-transparent et bordure supérieure
    <footer className="bg-secondary/50 border-t border-border">
      <div className="container mx-auto px-4 py-12">
        {/* ===== Grille principale des liens du footer ===== */}
        {/* Grille responsive : 2 colonnes mobile, 3 tablette, 6 desktop */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 mb-12">
          {/* Boucle sur chaque catégorie de liens */}
          {Object.values(footerLinks).map((section) => (
            <div key={section.title}>
              {/* Titre de la catégorie */}
              <h3 className="font-semibold text-foreground mb-4">{section.title}</h3>
              {/* Liste des liens de la catégorie */}
              <ul className="space-y-2">
                {section.links.map((link) => (
                  <li key={link.name}>
                    {/* Lien de navigation SPA */}
                    <Link
                      to={link.href}
                      className="text-sm text-muted-foreground hover:text-primary transition-colors"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* ===== Section inférieure : Logo, Copyright, Réseaux sociaux ===== */}
        <div className="pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Logo et texte de copyright */}
          <div className="flex items-center gap-3">
            {/* Image du logo BTS M6 */}
            <div className="w-10 h-10 rounded-lg overflow-hidden flex items-center justify-center">
              <img src="/logo-bts.jpg" alt="BTS M6 Logo" className="w-full h-full object-cover" />
            </div>
            <div>
              {/* Nom du site */}
              <span className="font-bold">
                <span className="text-primary">Bibliotheque</span>
                <span className="text-muted-foreground"> BTS M6</span>
              </span>
              {/* Copyright avec l'année actuelle (dynamique) */}
              <p className="text-xs text-muted-foreground">
                © {new Date().getFullYear()} Tous droits réservés
              </p>
            </div>
          </div>

          {/* ===== Liens vers les réseaux sociaux ===== */}
          <div className="flex items-center gap-4">
            {/* Lien GitHub */}
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              <Github className="h-5 w-5" />
            </a>
            {/* Lien LinkedIn */}
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              <Linkedin className="h-5 w-5" />
            </a>
            {/* Lien Email */}
            <a
              href="mailto:contact@btsm6.ma"
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              <Mail className="h-5 w-5" />
            </a>
          </div>

          {/* Mention du projet PFE */}
          <p className="text-sm text-muted-foreground">
            Projet PFE — Gestion & Bibliothèque Pédagogique
          </p>
        </div>
      </div>
    </footer>
  );
}
