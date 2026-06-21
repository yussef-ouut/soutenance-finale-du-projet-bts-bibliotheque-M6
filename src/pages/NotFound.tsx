/**
 * FICHIER : NotFound.tsx
 * RÔLE : Page d'erreur 404 (Page non trouvée)
 * BUT : Ce composant s'affiche quand l'utilisateur essaie d'accéder à une URL
 *       qui n'existe pas dans notre application. Il affiche un message d'erreur
 *       et propose un lien de retour vers la page d'accueil.
 *       Le chemin tenté est aussi loggé dans la console pour le débogage.
 */

// Importation du hook useLocation pour récupérer l'URL actuelle (chemin tenté)
import { useLocation } from "react-router-dom";
// Importation du hook useEffect pour exécuter un effet au montage du composant
import { useEffect } from "react";

/**
 * Composant NotFound : page affichée pour les routes inexistantes
 */
const NotFound = () => {
  // Récupération de l'objet location qui contient le chemin (pathname) de l'URL actuelle
  const location = useLocation();

  /**
   * useEffect : Log l'erreur 404 dans la console du navigateur
   * Utile pour le débogage et le suivi des erreurs de navigation
   */
  useEffect(() => {
    // Affichage du chemin tenté dans la console pour aider au diagnostic
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]); // Se re-déclenche si le chemin change

  return (
    // Conteneur centré verticalement et horizontalement, occupant tout l'écran
    <div className="flex min-h-screen items-center justify-center bg-muted">
      <div className="text-center">
        {/* Code d'erreur HTTP affiché en grand */}
        <h1 className="mb-4 text-4xl font-bold">404</h1>
        {/* Message explicatif */}
        <p className="mb-4 text-xl text-muted-foreground">Oops! Page not found</p>
        {/* Lien de retour vers la page d'accueil */}
        <a href="/" className="text-primary underline hover:text-primary/90">
          Return to Home
        </a>
      </div>
    </div>
  );
};

// Exportation du composant NotFound pour utilisation dans le routeur
export default NotFound;
