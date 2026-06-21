/**
 * FICHIER : NavLink.tsx
 * RÔLE : Composant de lien de navigation personnalisé (wrapper autour de NavLink de React Router)
 * BUT : Ce composant encapsule le NavLink de React Router DOM pour ajouter la gestion
 *       de classes CSS conditionnelles (active, pending) via la fonction utilitaire cn().
 *       Il permet d'appliquer des classes CSS différentes selon que le lien correspond
 *       à la page actuelle (actif) ou non, ce qui est utile pour la mise en surbrillance
 *       des liens dans la navigation.
 */

// Importation du NavLink original de React Router (renommé en RouterNavLink pour éviter la confusion)
// NavLinkProps : les types des propriétés acceptées par le NavLink de React Router
import { NavLink as RouterNavLink, NavLinkProps } from "react-router-dom";
// forwardRef : permet de transmettre une référence (ref) au composant DOM sous-jacent
import { forwardRef } from "react";
// cn : fonction utilitaire pour combiner et fusionner les classes CSS TailwindCSS
import { cn } from "@/lib/utils";

/**
 * Interface NavLinkCompatProps : propriétés personnalisées de notre composant NavLink
 * Hérite de NavLinkProps (de React Router) en remplaçant className par une version simplifiée
 * - className : classes CSS de base (toujours appliquées)
 * - activeClassName : classes CSS appliquées quand le lien est actif (route correspondante)
 * - pendingClassName : classes CSS appliquées quand la navigation est en cours de chargement
 */
interface NavLinkCompatProps extends Omit<NavLinkProps, "className"> {
  className?: string;
  activeClassName?: string;
  pendingClassName?: string;
}

/**
 * Composant NavLink : lien de navigation avec gestion automatique des classes actives
 * Utilise forwardRef pour permettre au composant parent d'accéder au DOM de l'ancre <a>
 * 
 * Exemple d'utilisation :
 *   <NavLink to="/projets" className="text-sm" activeClassName="text-primary font-bold">
 *     Projets
 *   </NavLink>
 */
const NavLink = forwardRef<HTMLAnchorElement, NavLinkCompatProps>(
  ({ className, activeClassName, pendingClassName, to, ...props }, ref) => {
    return (
      // Utilisation du NavLink de React Router avec une fonction className
      <RouterNavLink
        ref={ref}
        to={to}
        // La fonction className reçoit isActive (route correspondante) et isPending (chargement)
        // et combine les classes avec cn() pour résoudre les conflits TailwindCSS
        className={({ isActive, isPending }) =>
          cn(className, isActive && activeClassName, isPending && pendingClassName)
        }
        {...props} // Transmission des autres propriétés (children, onClick, etc.)
      />
    );
  },
);

// Définition du nom d'affichage pour le débogage dans React DevTools
NavLink.displayName = "NavLink";

// Exportation du composant NavLink pour utilisation dans d'autres fichiers
export { NavLink };
