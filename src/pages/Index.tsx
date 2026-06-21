/**
 * FICHIER : Index.tsx
 * RÔLE : Page d'accueil publique de la plateforme "Bibliothèque BTS M6"
 * BUT : Ce fichier affiche la landing page visible par tous les visiteurs.
 *       Il présente les fonctionnalités de la plateforme, des statistiques,
 *       un aperçu de la bibliothèque pédagogique, et des boutons d'appel à l'action
 *       pour encourager l'inscription ou l'exploration de la bibliothèque.
 */

// Importation du composant Link de React Router pour la navigation SPA (sans rechargement de page)
import { Link } from "react-router-dom";
// Importation du hook d'authentification pour vérifier si l'utilisateur est connecté
import { useAuth } from "@/contexts/AuthContext";
// Importation du composant Button de shadcn/ui (bouton stylisé réutilisable)
import { Button } from "@/components/ui/button";
// Importation des composants Card de shadcn/ui pour les cartes d'information
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
// Importation des icônes depuis la bibliothèque Lucide React
import {
  GraduationCap,    // Icône de chapeau de diplômé (utilisée pour l'inscription)
  Library,           // Icône de bibliothèque (utilisée pour le bouton bibliothèque)
  FolderKanban,      // Icône de dossier kanban (utilisée pour les projets)
  Briefcase,         // Icône de mallette (utilisée pour les stages)
  Users,             // Icône d'utilisateurs (utilisée pour la collaboration)
  BarChart3,         // Icône de graphique (utilisée pour les statistiques)
  ArrowRight,        // Icône de flèche droite (utilisée pour les boutons CTA)
  CheckCircle,       // Icône de coche (utilisée pour la liste de fonctionnalités)
  Sparkles,          // Icône d'étoiles (utilisée pour le badge de la section hero)
  Shield             // Icône de bouclier (importée mais non utilisée ici)
} from "lucide-react";

/**
 * Tableau des fonctionnalités principales de la plateforme
 * Chaque fonctionnalité a une icône, un titre et une description
 * Ces données sont affichées sous forme de cartes dans la section "Features"
 */
const features = [
  {
    icon: Library,
    title: "Bibliothèque Pédagogique",
    description: "Accédez aux projets et stages validés des années précédentes pour vous inspirer.",
  },
  {
    icon: FolderKanban,
    title: "Suivi de Projet",
    description: "Gérez votre avancement avec une timeline claire et des jalons définis.",
  },
  {
    icon: Users,
    title: "Collaboration",
    description: "Travaillez en équipe et communiquez facilement avec vos encadrants.",
  },
  {
    icon: BarChart3,
    title: "Statistiques",
    description: "Visualisez votre progression et comparez-vous aux objectifs.",
  },
];

/**
 * Tableau des statistiques affichées sur la page d'accueil
 * Chaque statistique a une valeur et un libellé descriptif
 */
const stats = [
  { value: "500+", label: "Projets validés" },
  { value: "300+", label: "Stages documentés" },
  { value: "50+", label: "Encadrants actifs" },
  { value: "95%", label: "Taux de réussite" },
];

/**
 * Composant principal de la page d'accueil
 * C'est un composant fonctionnel React qui affiche la landing page
 */
const Index = () => {
  // Récupération de l'état d'authentification et des informations utilisateur depuis le contexte Auth
  const { isAuthenticated, user } = useAuth();
  return (
    // Conteneur principal de la page avec hauteur minimum plein écran
    <div className="min-h-screen">

      {/* ===================== SECTION HERO (Bannière principale) ===================== */}
      {/* Section hero avec un dégradé, occupant 90% de la hauteur de l'écran */}
      <section className="hero-gradient min-h-[90vh] flex items-center relative overflow-hidden">

        {/* Décoration d'arrière-plan : cercles flous pour un effet visuel moderne */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Cercle flou en haut à droite */}
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/10 rounded-full blur-3xl" />
          {/* Cercle flou en bas à gauche */}
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-accent/10 rounded-full blur-3xl" />
        </div>

        {/* Conteneur du contenu hero centré avec z-index pour passer au-dessus des décorations */}
        <div className="container mx-auto px-4 py-20 relative z-10">
          <div className="max-w-4xl mx-auto text-center">

            {/* Badge d'introduction avec icône d'étoiles et animation d'apparition */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8 animate-fade-in">
              <Sparkles className="w-4 h-4" />
              Plateforme de gestion PFE & Stages 2026
            </div>

            {/* Titre principal de la page avec texte en dégradé pour "projets" et "stages" */}
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 animate-fade-in animation-delay-100">
              Gérez vos{" "}
              <span className="gradient-text">projets</span>
              {" "}et{" "}
              <span className="gradient-text">stages</span>
              {" "}en toute simplicité
            </h1>

            {/* Sous-titre descriptif de la plateforme */}
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto animate-fade-in animation-delay-200">
              Une plateforme moderne pour les étudiants, encadrants et administrateurs.
              Suivez l'avancement, partagez les rapports et valorisez les travaux validés.
            </p>

            {/* Boutons d'appel à l'action (CTA) : Explorer la bibliothèque + Accéder à l'espace */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in animation-delay-300">
              {/* Bouton vers la bibliothèque publique */}
              <Link to="/bibliotheque">
                <Button size="lg" className="gap-2 text-lg px-8">
                  <Library className="w-5 h-5" />
                  Explorer la bibliothèque
                </Button>
              </Link>
              {/* Bouton conditionnel : redirige vers le tableau de bord si connecté, sinon vers la page d'authentification */}
              {/* La destination dépend du rôle de l'utilisateur (etudiant, encadrant, admin) */}
              <Link to={isAuthenticated ? (user?.role === 'etudiant' ? '/app/etudiant' : user?.role === 'encadrant' ? '/app/encadrant' : '/app/admin') : "/auth"}>
                <Button size="lg" variant="outline" className="gap-2 text-lg px-8">
                  {/* Texte dynamique selon l'état de connexion */}
                  {isAuthenticated ? "Mon Tableau de bord" : "Accéder à mon espace"}
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
            </div>

            {/* Astuce clavier : raccourci ⌘K pour la recherche rapide */}
            <p className="mt-6 text-sm text-muted-foreground animate-fade-in animation-delay-300">
              Astuce: Appuyez sur{" "}
              <kbd className="px-2 py-1 rounded bg-muted text-muted-foreground text-xs font-mono">⌘K</kbd>
              {" "}pour rechercher rapidement
            </p>
          </div>
        </div>
      </section>

      {/* ===================== SECTION STATISTIQUES ===================== */}
      {/* Affiche les chiffres clés de la plateforme en grille responsive */}
      <section className="py-16 border-b border-border">
        <div className="container mx-auto px-4">
          {/* Grille de 2 colonnes sur mobile, 4 sur desktop */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {/* Boucle sur le tableau stats pour afficher chaque statistique */}
            {stats.map((stat, index) => (
              <div key={stat.label} className="text-center animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
                {/* Valeur en grand avec texte en dégradé */}
                <div className="text-4xl md:text-5xl font-bold gradient-text mb-2">{stat.value}</div>
                {/* Libellé de la statistique */}
                <div className="text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== SECTION FONCTIONNALITÉS ===================== */}
      {/* Présente les 4 fonctionnalités principales sous forme de cartes */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          {/* Titre et sous-titre de la section */}
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Tout ce dont vous avez besoin
            </h2>
            <p className="text-muted-foreground text-lg">
              Une suite d'outils complète pour gérer efficacement vos projets de fin d'études et stages.
            </p>
          </div>

          {/* Grille responsive des cartes de fonctionnalités */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Boucle sur le tableau features pour afficher chaque carte */}
            {features.map((feature, index) => (
              <Card key={feature.title} className="glass card-hover border-border/50 animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
                <CardHeader>
                  {/* Icône de la fonctionnalité dans un conteneur arrondi */}
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                    <feature.icon className="w-6 h-6 text-primary" />
                  </div>
                  {/* Titre de la fonctionnalité */}
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  {/* Description de la fonctionnalité */}
                  <CardDescription className="text-base">{feature.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== SECTION APERÇU DE LA BIBLIOTHÈQUE ===================== */}
      {/* Section avec fond secondaire présentant un aperçu de la bibliothèque pédagogique */}
      <section className="py-20 bg-secondary/30">
        <div className="container mx-auto px-4">
          {/* Disposition en 2 colonnes sur grand écran */}
          <div className="grid lg:grid-cols-2 gap-12 items-center">

            {/* Colonne gauche : texte descriptif et liste de fonctionnalités */}
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-6">
                Une bibliothèque riche en{" "}
                <span className="gradient-text">ressources pédagogiques</span>
              </h2>
              <p className="text-muted-foreground text-lg mb-8">
                Explorez les projets et stages des années précédentes. Inspirez-vous des travaux validés
                pour mieux orienter votre propre parcours.
              </p>

              {/* Liste des avantages de la bibliothèque avec icônes de validation */}
              <ul className="space-y-4 mb-8">
                {[
                  "Projets validés par filière et thème",
                  "Stages documentés par entreprise et domaine",
                  "Rapports accessibles aux visiteurs",
                  "Filtres avancés et recherche intelligente",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-3">
                    {/* Icône de coche verte */}
                    <CheckCircle className="w-5 h-5 text-success flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Bouton CTA vers la bibliothèque complète */}
              <Link to="/bibliotheque">
                <Button size="lg" className="gap-2">
                  Découvrir la bibliothèque
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
            </div>

            {/* Colonne droite : cartes d'aperçu simulant des projets et stages */}
            <div className="grid grid-cols-2 gap-4">
              {/* Carte de projet exemple (sur 2 colonnes) */}
              <Card className="glass card-hover p-6 col-span-2">
                <div className="flex items-center gap-4 mb-4">
                  {/* Icône de projet */}
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <FolderKanban className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    {/* Titre et métadonnées du projet exemple */}
                    <h4 className="font-semibold">Application E-commerce</h4>
                    <p className="text-sm text-muted-foreground">Génie Logiciel • 2024</p>
                  </div>
                </div>
                {/* Tags technologiques du projet exemple */}
                <div className="flex gap-2 flex-wrap">
                  <span className="filter-chip text-xs">React</span>
                  <span className="filter-chip text-xs">Node.js</span>
                  <span className="filter-chip text-xs">MongoDB</span>
                </div>
              </Card>

              {/* Carte de stage exemple 1 */}
              <Card className="glass card-hover p-6">
                <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center mb-4">
                  <Briefcase className="w-5 h-5 text-accent" />
                </div>
                <h4 className="font-semibold mb-1">OCP Group</h4>
                <p className="text-sm text-muted-foreground">Casablanca • Dev</p>
              </Card>

              {/* Carte de stage exemple 2 */}
              <Card className="glass card-hover p-6">
                <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center mb-4">
                  <Briefcase className="w-5 h-5 text-accent" />
                </div>
                <h4 className="font-semibold mb-1">INWI</h4>
                <p className="text-sm text-muted-foreground">Rabat • Data</p>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== SECTION APPEL À L'ACTION FINAL ===================== */}
      {/* Dernière section invitant l'utilisateur à créer un compte ou en savoir plus */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          {/* Carte CTA avec fond dégradé subtil */}
          <Card className="glass border-primary/20 overflow-hidden relative">
            {/* Fond dégradé décoratif */}
            <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-accent/5" />
            <CardContent className="p-12 text-center relative z-10">
              {/* Logo du BTS M6 */}
              <div className="w-16 h-16 rounded-2xl overflow-hidden flex items-center justify-center mx-auto mb-6 shadow-md">
                <img src="/logo-bts.jpg" alt="BTS M6 Logo" className="w-full h-full object-cover" />
              </div>
              {/* Titre de la section CTA */}
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Prêt à commencer ?
              </h2>
              {/* Description */}
              <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
                Rejoignez la plateforme et commencez à gérer vos projets et stages de manière efficace.
              </p>
              {/* Boutons CTA : Créer un compte + En savoir plus */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link to="/auth">
                  <Button size="lg" className="gap-2">
                    <GraduationCap className="w-5 h-5" />
                    Créer un compte
                  </Button>
                </Link>
                <Link to="/a-propos">
                  <Button size="lg" variant="outline">
                    En savoir plus
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
};

// Exportation du composant Index pour utilisation dans le routeur (App.tsx)
export default Index;
