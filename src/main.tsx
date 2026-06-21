/**
 * FICHIER : main.tsx
 * RÔLE : Point d'entrée principal de l'application React (Frontend)
 * BUT : Ce fichier initialise React et monte le composant racine <App />
 *       dans l'élément HTML ayant l'id "root" (défini dans index.html).
 *       C'est le premier fichier exécuté par le navigateur après le bundling (Vite).
 */

// Importation de la fonction createRoot de React 18 pour le rendu concurrent
import { createRoot } from "react-dom/client";
// Importation du composant principal App qui contient toutes les routes et providers
import App from "./App.tsx";
// Importation des styles CSS globaux (TailwindCSS + styles personnalisés)
import "./index.css";

// Création de la racine React dans l'élément HTML #root et rendu du composant <App />
// Le "!" après getElementById indique à TypeScript que l'élément existe forcément (non-null assertion)
createRoot(document.getElementById("root")!).render(<App />);
