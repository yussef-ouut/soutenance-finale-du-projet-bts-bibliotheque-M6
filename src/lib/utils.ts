/**
 * FICHIER : utils.ts
 * RÔLE : Fichier utilitaire avec des fonctions helper partagées
 * BUT : Ce fichier contient la fonction cn() qui est utilisée partout dans l'application
 *       pour combiner et fusionner des classes CSS TailwindCSS de manière intelligente.
 *       C'est une convention de shadcn/ui (la bibliothèque de composants UI utilisée).
 */

// Importation de clsx : utilitaire pour combiner des classes CSS conditionnellement
// ClassValue : type TypeScript acceptant des chaînes, tableaux, objets de classes
import { clsx, type ClassValue } from "clsx";
// Importation de twMerge : fusionne les classes TailwindCSS en résolvant les conflits
// Par exemple : twMerge("p-4 p-8") => "p-8" (la dernière valeur gagne)
import { twMerge } from "tailwind-merge";

/**
 * Fonction cn (class names) : combine et fusionne des classes CSS TailwindCSS
 * Utilise clsx pour accepter des classes conditionnelles puis twMerge pour résoudre les conflits
 * 
 * Exemples d'utilisation :
 *   cn("p-4", "text-red-500") => "p-4 text-red-500"
 *   cn("p-4", isActive && "bg-blue-500") => "p-4 bg-blue-500" (si isActive est true)
 *   cn("p-4", "p-8") => "p-8" (twMerge résout le conflit en gardant la dernière valeur)
 * 
 * @param inputs - Les classes CSS à combiner (chaînes, conditions, tableaux, objets)
 * @returns Une chaîne de classes CSS fusionnée et sans conflits
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
