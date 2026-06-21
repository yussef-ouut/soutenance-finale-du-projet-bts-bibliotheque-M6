/**
 * FICHIER : Bibliotheque.tsx
 * RÔLE : Page principale de la bibliothèque pédagogique publique
 * BUT : Ce fichier présente la page d'entrée de la bibliothèque qui permet aux visiteurs
 *       de rechercher globalement des projets et stages, d'accéder aux sous-pages
 *       (Projets PFE et Stages en entreprise), et de comprendre les objectifs pédagogiques.
 *       La recherche appelle les routes API :
 *       - GET /projets : pour récupérer la liste des projets
 *       - GET /stages : pour récupérer la liste des stages
 *       Les résultats sont filtrés côté client (Frontend).
 */

// Importation du composant Link pour la navigation sans rechargement
import { Link } from "react-router-dom";
// Importation des composants UI de shadcn/ui
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
// Importation des icônes Lucide React
import {
  Search,          // Icône de recherche
  FolderKanban,    // Icône de dossier projets
  Briefcase,       // Icône de mallette stages
  BookOpen,        // Icône de livre ouvert
  Target,          // Icône de cible
  Lightbulb,       // Icône d'ampoule
  GraduationCap,   // Icône de diplôme
  ArrowRight,      // Icône de flèche droite
  Info,            // Icône d'information
  Shield,          // Icône de bouclier
  X                // Icône de fermeture (croix)
} from "lucide-react";
// Importation des hooks React
import { useState, useEffect } from "react";
// Importation du module API centralisé
import { api } from "@/lib/api";

/**
 * Tableau des objectifs pédagogiques de la bibliothèque
 * Affiché dans la section "Pourquoi cette bibliothèque ?"
 */
const pedagogicalGoals = [
  {
    icon: BookOpen,
    title: "Aider les nouveaux étudiants",
    description: "Découvrez les projets réalisés par vos prédécesseurs pour mieux choisir votre sujet.",
  },
  {
    icon: Target,
    title: "Comprendre les attentes",
    description: "Explorez les stages validés pour comprendre ce que les entreprises recherchent.",
  },
  {
    icon: Lightbulb,
    title: "Valoriser les travaux",
    description: "Mettez en lumière le travail des étudiants et inspirez les promotions futures.",
  },
  {
    icon: GraduationCap,
    title: "Améliorer l'orientation",
    description: "Utilisez les données historiques pour mieux orienter vos choix de carrière.",
  },
];

/**
 * Composant principal de la page Bibliothèque
 * Gère la recherche globale et présente les sections de navigation
 */
const Bibliotheque = () => {
  // État pour la requête de recherche saisie par l'utilisateur
  const [searchQuery, setSearchQuery] = useState("");
  // État pour stocker les résultats de recherche (projets et stages)
  const [searchResults, setSearchResults] = useState<{ projets: any[]; stages: any[] } | null>(null);
  // État de chargement pendant la recherche
  const [searching, setSearching] = useState(false);

  /**
   * Fonction de recherche : appelle les API /projets et /stages en parallèle
   * puis filtre les résultats côté client selon la requête de recherche
   */
  const handleSearch = async () => {
    const q = searchQuery.trim(); // Suppression des espaces superflus
    if (!q) return; // Si la recherche est vide, on ne fait rien
    setSearching(true); // Activation du chargement
    try {
      // Appels API en parallèle avec Promise.all pour optimiser les performances
      const [projets, stages] = await Promise.all([
        api.fetch<any[]>('/projets'),  // GET /projets : récupère tous les projets
        api.fetch<any[]>('/stages'),   // GET /stages : récupère tous les stages
      ]);
      const qLower = q.toLowerCase(); // Conversion en minuscules pour recherche insensible à la casse
      // Filtrage des résultats selon le texte recherché
      setSearchResults({
        // Filtrage des projets par titre ou description
        projets: (Array.isArray(projets) ? projets : []).filter(
          (p) => p.titre?.toLowerCase().includes(qLower) || p.description?.toLowerCase().includes(qLower)
        ),
        // Filtrage des stages par entreprise ou description
        stages: (Array.isArray(stages) ? stages : []).filter(
          (s) => s.entreprise?.toLowerCase().includes(qLower) || s.description?.toLowerCase().includes(qLower)
        ),
      });
    } catch {
      // En cas d'erreur, on retourne des résultats vides
      setSearchResults({ projets: [], stages: [] });
    } finally {
      setSearching(false); // Désactivation du chargement
    }
  };

  /**
   * Gestionnaire de touche clavier : lance la recherche si Enter est pressé
   */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  };

  /**
   * Fonction pour effacer la recherche et revenir à l'affichage par défaut
   */
  const clearSearch = () => {
    setSearchQuery("");
    setSearchResults(null); // Réinitialisation des résultats
  };

  // Calcul du nombre total de résultats (projets + stages)
  const totalResults = searchResults
    ? searchResults.projets.length + searchResults.stages.length
    : 0;

  return (
    <div className="min-h-screen">

      {/* ===================== SECTION HERO : En-tête avec barre de recherche ===================== */}
      <section className="hero-gradient py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">

            {/* Badge indiquant la nature de la page */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6 animate-fade-in">
              <BookOpen className="w-4 h-4" />
              Ressources pédagogiques
            </div>

            {/* Titre principal de la page bibliothèque */}
            <h1 className="text-4xl md:text-5xl lg:text-5xl font-bold mb-6 animate-fade-in animation-delay-100">
              BTS Marrakech Mohammed VI -{" "}
              <span className="gradient-text">Formation Professionnelle d'Excellence</span>
            </h1>

            {/* Sous-titre descriptif */}
            <p className="text-xl text-muted-foreground mb-8 animate-fade-in animation-delay-200">
              Explorez les travaux validés des années précédentes.
              Une source d'inspiration pour votre parcours académique.
            </p>

            {/* Barre de recherche avec icône et bouton */}
            <div className="max-w-2xl mx-auto relative animate-fade-in animation-delay-300">
              {/* Icône de recherche à gauche */}
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              {/* Champ de saisie de la recherche */}
              <Input
                type="text"
                placeholder="Rechercher un projet, un stage, une technologie..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown} // Déclenche la recherche sur Enter
                className="pl-12 pr-4 py-6 text-lg rounded-xl glass border-border/50"
              />
              {/* Bouton de recherche */}
              <Button
                className="absolute right-2 top-1/2 -translate-y-1/2"
                onClick={handleSearch}
                disabled={searching}
              >
                {searching ? "..." : "Rechercher"}
              </Button>
            </div>

            {/* Tags rapides cliquables pour lancer une recherche prédéfinie */}
            <div className="flex flex-wrap justify-center gap-2 mt-6 animate-fade-in animation-delay-300">
              {["React", "Python", "Machine Learning", "E-commerce", "Mobile"].map((tag) => (
                <button
                  key={tag}
                  className="filter-chip"
                  onClick={() => {
                    setSearchQuery(tag); // Remplit le champ de recherche avec le tag
                    setTimeout(() => handleSearch(), 0); // Lance la recherche immédiatement
                  }}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===================== AFFICHAGE CONDITIONNEL : Résultats OU Contenu par défaut ===================== */}
      {searchResults !== null ? (
        // ===== AFFICHAGE DES RÉSULTATS DE RECHERCHE =====
        <section className="py-12">
          <div className="container mx-auto px-4">
            {/* En-tête des résultats avec compteur et bouton "Effacer" */}
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl font-bold">
                  Résultats pour "{searchQuery}"
                </h2>
                <p className="text-muted-foreground">{totalResults} résultat(s) trouvé(s)</p>
              </div>
              {/* Bouton pour effacer la recherche et revenir à la vue par défaut */}
              <Button variant="ghost" className="gap-2" onClick={clearSearch}>
                <X className="w-4 h-4" /> Effacer
              </Button>
            </div>

            {/* Si aucun résultat trouvé, afficher un message */}
            {totalResults === 0 ? (
              <Card className="p-12 text-center max-w-xl mx-auto border-dashed border-2">
                <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <h3 className="text-xl font-bold mb-2">Aucun résultat</h3>
                <p className="text-muted-foreground">Essayez un autre mot-clé.</p>
              </Card>
            ) : (
              // Grille des résultats : projets et stages mélangés
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Affichage des projets trouvés */}
                {searchResults.projets.map((p) => (
                  <Link key={`p-${p.id}`} to={`/projet/${p.id}`} className="block group">
                    <Card className="h-full glass card-hover">
                      <CardHeader>
                        <div className="flex items-center gap-2 mb-2">
                          <FolderKanban className="w-4 h-4 text-primary" />
                          <span className="text-xs font-medium text-muted-foreground uppercase">Projet</span>
                        </div>
                        <CardTitle className="text-lg group-hover:text-primary transition-colors">{p.titre}</CardTitle>
                        <CardDescription>{p.filiere} • {p.annee}</CardDescription>
                      </CardHeader>
                    </Card>
                  </Link>
                ))}
                {/* Affichage des stages trouvés */}
                {searchResults.stages.map((s) => (
                  <Link key={`s-${s.id}`} to={`/stage/${s.id}`} className="block group">
                    <Card className="h-full glass card-hover">
                      <CardHeader>
                        <div className="flex items-center gap-2 mb-2">
                          <Briefcase className="w-4 h-4 text-accent" />
                          <span className="text-xs font-medium text-muted-foreground uppercase">Stage</span>
                        </div>
                        <CardTitle className="text-lg group-hover:text-accent transition-colors">{s.entreprise}</CardTitle>
                        <CardDescription>{s.ville} • {s.annee}</CardDescription>
                      </CardHeader>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : (
        // ===== CONTENU PAR DÉFAUT (quand aucune recherche n'est active) =====
        <>
          {/* ---- Section : Cartes de navigation vers Projets et Stages ---- */}
          <section className="py-16 -mt-8">
            <div className="container mx-auto px-4">
              <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">

                {/* Carte de navigation vers la page des Projets PFE */}
                <Link to="/bibliotheque/projets" className="group">
                  <Card className="glass card-hover h-full border-primary/20 overflow-hidden">
                    {/* Effet de survol dégradé */}
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <CardHeader className="relative">
                      {/* Icône avec animation de zoom au survol */}
                      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <FolderKanban className="w-8 h-8 text-primary" />
                      </div>
                      <CardTitle className="text-2xl flex items-center gap-2">
                        Projets de Fin d'Études
                        {/* Flèche animée qui apparaît au survol */}
                        <ArrowRight className="w-5 h-5 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                      </CardTitle>
                      <CardDescription className="text-base">
                        Découvrez les PFE validés, classés par filière, année et thématique.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="relative">
                      {/* Tags informatifs */}
                      <div className="flex gap-2 flex-wrap">
                        <span className="filter-chip text-xs">500+ projets</span>
                        <span className="filter-chip text-xs">Tous niveaux</span>
                        <span className="filter-chip text-xs">Multi-filières</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>

                {/* Carte de navigation vers la page des Stages */}
                <Link to="/bibliotheque/stages" className="group">
                  <Card className="glass card-hover h-full border-accent/20 overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <CardHeader className="relative">
                      <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Briefcase className="w-8 h-8 text-accent" />
                      </div>
                      <CardTitle className="text-2xl flex items-center gap-2">
                        Stages en Entreprise
                        <ArrowRight className="w-5 h-5 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                      </CardTitle>
                      <CardDescription className="text-base">
                        Explorez les expériences de stage par entreprise, ville et domaine.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="relative">
                      <div className="flex gap-2 flex-wrap">
                        <span className="filter-chip text-xs">300+ stages</span>
                        <span className="filter-chip text-xs">100+ entreprises</span>
                        <span className="filter-chip text-xs">Maroc entier</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </div>
            </div>
          </section>

          {/* ---- Section : Objectifs pédagogiques de la bibliothèque ---- */}
          <section className="py-16 bg-secondary/30">
            <div className="container mx-auto px-4">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Pourquoi cette bibliothèque ?
                </h2>
                <p className="text-muted-foreground text-lg">
                  Un outil pédagogique conçu pour accompagner les étudiants tout au long de leur parcours.
                </p>
              </div>

              {/* Grille des 4 objectifs pédagogiques */}
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                {pedagogicalGoals.map((goal, index) => (
                  <Card
                    key={goal.title}
                    className="glass border-border/50 animate-fade-in"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <CardHeader>
                      {/* Icône de l'objectif */}
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                        <goal.icon className="w-6 h-6 text-primary" />
                      </div>
                      <CardTitle className="text-lg">{goal.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <CardDescription>{goal.description}</CardDescription>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          {/* ---- Section : Avertissement sur le contenu validé ---- */}
          <section className="py-12">
            <div className="container mx-auto px-4">
              <Card className="glass border-info/20 max-w-4xl mx-auto">
                <CardContent className="p-6 flex items-start gap-4">
                  {/* Icône de bouclier pour la confiance */}
                  <div className="w-10 h-10 rounded-lg bg-info/10 flex items-center justify-center flex-shrink-0">
                    <Shield className="w-5 h-5 text-info" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <Info className="w-4 h-4" />
                      Contenu validé uniquement
                    </h3>
                    <p className="text-muted-foreground">
                      Seuls les projets et stages approuvés par l'administration sont visibles dans cette bibliothèque publique.
                      Le contenu a été vérifié pour garantir sa qualité et sa pertinence pédagogique.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* ---- Section : Éléments récemment ajoutés (données statiques de démonstration) ---- */}
          <section className="py-16">
            <div className="container mx-auto px-4">
              {/* En-tête avec lien "Voir tout" */}
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold">Récemment ajoutés</h2>
                <Link to="/bibliotheque/projets">
                  <Button variant="ghost" className="gap-2">
                    Voir tout
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>

              {/* Grille de 3 cartes de démonstration (données statiques) */}
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  { type: "projet", title: "Plateforme E-learning avec IA", category: "Génie Logiciel", year: "2024", tags: ["React", "Python", "TensorFlow"] },
                  { type: "stage", title: "Développeur Full Stack", category: "OCP Group • Casablanca", year: "2024", tags: ["Node.js", "React", "PostgreSQL"] },
                  { type: "projet", title: "Application Mobile de Santé", category: "Génie Informatique", year: "2024", tags: ["Flutter", "Firebase", "ML Kit"] },
                ].map((item, index) => (
                  <Card key={index} className="glass card-hover">
                    <CardHeader>
                      {/* Icône et label selon le type (projet ou stage) */}
                      <div className="flex items-center gap-2 mb-2">
                        {item.type === "projet" ? (
                          <FolderKanban className="w-4 h-4 text-primary" />
                        ) : (
                          <Briefcase className="w-4 h-4 text-accent" />
                        )}
                        <span className="text-xs font-medium text-muted-foreground uppercase">{item.type}</span>
                      </div>
                      <CardTitle className="text-lg">{item.title}</CardTitle>
                      <CardDescription>{item.category} • {item.year}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {/* Tags technologiques */}
                      <div className="flex gap-2 flex-wrap">
                        {item.tags.map((tag) => (
                          <span key={tag} className="filter-chip text-xs">{tag}</span>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

// Exportation du composant Bibliotheque pour utilisation dans le routeur
export default Bibliotheque;