/**
 * FICHIER : Layout.tsx
 * RÔLE : Composant de mise en page (Layout) commun à toutes les pages publiques
 * BUT : Ce composant structure la disposition de chaque page avec :
 *       - La barre de navigation en haut (Navbar)
 *       - Le contenu de la page au centre (children)
 *       - Le pied de page en bas (Footer)
 *       - La palette de commandes (CommandPalette) accessible via Ctrl+K
 *       Il utilise Flexbox pour que le Footer reste toujours en bas de la page,
 *       même si le contenu est court (min-h-screen + flex-col + flex-1).
 */

// Importation du type ReactNode pour typer les composants enfants
import { ReactNode } from "react";
// Importation de la barre de navigation (en-tête du site)
import { Navbar } from "./Navbar";
// Importation du pied de page (bas du site)
import { Footer } from "./Footer";
// Importation de la palette de commandes (recherche rapide Ctrl+K)
import { CommandPalette } from "@/components/CommandPalette";

/**
 * Interface LayoutProps : définit les propriétés acceptées par le composant Layout
 * - children : le contenu de la page qui sera affiché entre la Navbar et le Footer
 */
interface LayoutProps {
  children: ReactNode;
}

/**
 * Composant Layout : enveloppe chaque page avec la structure commune du site
 * Structure :
 *   ┌─────────────────────┐
 *   │      Navbar          │  ← Barre de navigation fixe en haut
 *   ├─────────────────────┤
 *   │                     │
 *   │    {children}       │  ← Contenu de la page (variable selon la route)
 *   │                     │
 *   ├─────────────────────┤
 *   │      Footer          │  ← Pied de page
 *   └─────────────────────┘
 *   + CommandPalette (invisible, activée par Ctrl+K)
 */
export function Layout({ children }: LayoutProps) {
  return (
    // Conteneur principal : hauteur minimale = écran entier, disposition en colonne
    <div className="min-h-screen flex flex-col">
      {/* Barre de navigation fixe en haut de la page */}
      <Navbar />
      {/* Zone de contenu principal - flex-1 pour occuper tout l'espace disponible */}
      {/* pt-16 ajoute un padding-top de 64px pour compenser la hauteur de la Navbar fixe */}
      <main className="flex-1 pt-16">{children}</main>
      {/* Pied de page affiché en bas */}
      <Footer />
      {/* Palette de commandes (modale de recherche rapide, invisible par défaut) */}
      <CommandPalette />
    </div>
  );
}
