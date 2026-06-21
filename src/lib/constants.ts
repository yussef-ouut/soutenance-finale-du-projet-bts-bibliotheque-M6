/**
 * FICHIER : constants.ts
 * RÔLE : Fichier de constantes partagées dans toute l'application Frontend
 * BUT : Ce fichier centralise les données statiques réutilisables, comme la liste
 *       des spécialités (filières) BTS du Lycée Technique Mohammed VI.
 *       Cela évite de dupliquer ces valeurs dans plusieurs fichiers et facilite
 *       la maintenance si une spécialité est ajoutée ou modifiée.
 */

/**
 * SPECIALITES : tableau des spécialités BTS proposées au Lycée Technique Mohammed VI
 * Chaque spécialité a :
 * - value : le code court utilisé en base de données (ex: "DWFS")
 * - label : le nom complet affiché à l'utilisateur dans les formulaires
 * Ce tableau est utilisé dans les formulaires de création de projet et de stage
 */
export const SPECIALITES = [
    { value: "DWFS", label: "Développement Web Full Stack (DWFS)" },
    { value: "CG", label: "Comptabilité & Gestion (CG)" },
    { value: "EII", label: "Électronique & Info Industrielle (EII)" },
    { value: "GMP", label: "Génie Mécanique (GMP)" },
];

// SPECIALITES_LIST : version simplifiée du tableau, contenant uniquement les labels (noms complets)
// Utile quand on a besoin d'un simple tableau de chaînes (ex: pour un filtre de recherche)
export const SPECIALITES_LIST = SPECIALITES.map(s => s.label); // Pour une utilisation simple si nécessaire
