/**
 * FICHIER : Auth.tsx
 * RÔLE : Page d'authentification (Connexion et Inscription)
 * BUT : Ce fichier gère le formulaire de connexion (login) et d'inscription (signup)
 *       des utilisateurs. Il communique avec l'API Backend via les routes :
 *       - POST /auth/login : pour la connexion (retourne un token JWT)
 *       - POST /auth/register : pour l'inscription d'un nouvel étudiant
 *       - GET /settings/public : pour vérifier si les inscriptions sont autorisées
 *       Après connexion réussie, l'utilisateur est redirigé vers son tableau de bord
 *       selon son rôle (étudiant, encadrant, administrateur).
 */

// Importation des hooks React pour l'état local et les effets de bord
import { useState, useEffect } from "react";
// Importation de Link (navigation) et useNavigate (redirection programmatique)
import { Link, useNavigate } from "react-router-dom";
// Importation des composants UI de shadcn/ui
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
// Importation des composants d'onglets pour basculer entre Connexion et Inscription
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// Importation des icônes Lucide React utilisées dans les formulaires
import { GraduationCap, Mail, Lock, User, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
// Importation du hook d'authentification pour accéder à la fonction login et vérifier la session
import { useAuth } from "@/contexts/AuthContext";
// Importation de la bibliothèque de notifications toast (sonner)
import { toast } from "sonner";
// Importation de Framer Motion pour les animations fluides des formulaires
import { motion, AnimatePresence } from "framer-motion";
// Importation du module API centralisé pour les appels HTTP vers le Backend PHP
import { api } from "@/lib/api";

/**
 * Composant principal de la page d'authentification
 * Gère la connexion et l'inscription via deux onglets
 */
const Auth = () => {
  // État pour afficher/masquer le mot de passe du formulaire de connexion
  const [showPassword, setShowPassword] = useState(false);
  // État de chargement pendant les requêtes API (désactive les boutons)
  const [isLoading, setIsLoading] = useState(false);
  // État qui indique si les inscriptions publiques sont autorisées par l'admin
  const [autoriserInscriptions, setAutoriserInscriptions] = useState(true);
  // Récupération des fonctions et données d'authentification depuis le contexte
  const { login, isAuthenticated, user } = useAuth();
  // Hook de navigation pour rediriger après connexion/inscription
  const navigate = useNavigate();

  /**
   * useEffect : Vérification des paramètres publics au montage du composant
   * Appelle GET /settings/public pour savoir si les inscriptions sont ouvertes ou fermées
   */
  useEffect(() => {
    api.fetch<any>('/settings/public')
      .then(res => {
        // Si l'admin a désactivé les inscriptions, on met à jour l'état
        if (res && res.autoriser_inscriptions === 'Non') {
          setAutoriserInscriptions(false);
        }
      })
      .catch(() => {}); // En cas d'erreur, on ignore silencieusement
  }, []); // [] = exécuté une seule fois au montage

  /**
   * useEffect : Redirection automatique si l'utilisateur est déjà connecté
   * Redirige vers le tableau de bord correspondant au rôle de l'utilisateur
   */
  useEffect(() => {
    if (isAuthenticated && user) {
      // Récupération du rôle de l'utilisateur connecté
      const role = user.role;
      // Redirection selon le rôle
      if (role === 'etudiant') navigate('/app/etudiant');
      else if (role === 'encadrant') navigate('/app/encadrant');
      else if (role === 'administrateur') navigate('/app/admin');
      else navigate('/dashboard'); // Rôle par défaut
    }
  }, [isAuthenticated, user, navigate]); // Se déclenche quand l'état d'auth change

  // ===== États du formulaire de connexion =====
  const [loginEmail, setLoginEmail] = useState("");      // Email saisi pour la connexion
  const [loginPassword, setLoginPassword] = useState(""); // Mot de passe saisi pour la connexion

  // ===== États du formulaire d'inscription =====
  const [signupName, setSignupName] = useState("");           // Nom complet de l'étudiant
  const [signupEmail, setSignupEmail] = useState("");         // Email de l'étudiant
  const [signupPassword, setSignupPassword] = useState("");   // Mot de passe choisi
  const [signupConfirm, setSignupConfirm] = useState("");     // Confirmation du mot de passe
  const [showSignupPassword, setShowSignupPassword] = useState(false);  // Afficher/masquer le mdp d'inscription
  const [showSignupConfirm, setShowSignupConfirm] = useState(false);    // Afficher/masquer la confirmation

  /**
   * Gestionnaire de soumission du formulaire de CONNEXION
   * Envoie une requête POST /auth/login avec l'email et le mot de passe
   * En cas de succès : stocke le token JWT et redirige selon le rôle
   */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); // Empêche le rechargement de la page
    setIsLoading(true); // Active l'état de chargement

    try {
      // Appel API POST /auth/login avec les identifiants
      const data = await api.fetch<any>('/auth/login', {
        method: 'POST',
        body: { email: loginEmail, password: loginPassword },
      });

      // Stockage du token JWT et des infos utilisateur dans le contexte d'auth
      login(data.token, data.user);
      // Notification de bienvenue
      toast.success(`Bienvenue, ${data.user.nom} !`);
      
      // Redirection selon le rôle de l'utilisateur
      const role = data.user.role?.toLowerCase();
      if (role === 'administrateur' || role === 'admin') {
        navigate('/admin');       // Vers le panneau d'administration
      } else if (role === 'encadrant' || role === 'professeur') {
        navigate('/professor');   // Vers l'espace encadrant
      } else {
        navigate('/dashboard');   // Vers le tableau de bord étudiant
      }
    } catch (error: any) {
      // En cas d'erreur de connexion
      console.error("Login Error:", error);
      // Message spécial si le site est en maintenance
      const msg = error.message === 'MAINTENANCE_ACTIVE' 
        ? "Le site est actuellement en maintenance. Seuls les administrateurs peuvent se connecter." 
        : (error.message || "Email ou mot de passe incorrect");
      toast.error(msg); // Affichage du message d'erreur
    } finally {
      setIsLoading(false); // Désactivation de l'état de chargement
    }
  };

  /**
   * Gestionnaire de soumission du formulaire d'INSCRIPTION
   * Envoie une requête POST /auth/register avec les données du formulaire
   * Le rôle est fixé à 'etudiant' par défaut (seul rôle autorisé en inscription publique)
   */
  const handleSignup = async (e: React.FormEvent) => {
    // ... existing signup logic ...
    e.preventDefault(); // Empêche le rechargement de la page

    // Vérification que les deux mots de passe correspondent
    if (signupPassword !== signupConfirm) {
      toast.error("Les mots de passe ne correspondent pas");
      return; // On arrête si les mots de passe ne sont pas identiques
    }

    setIsLoading(true); // Active l'état de chargement
    try {
      // Appel API POST /auth/register avec les données d'inscription
      const data = await api.fetch<any>('/auth/register', {
        method: 'POST',
        body: {
          nom: signupName,
          email: signupEmail,
          password: signupPassword,
          role: 'etudiant' // Rôle par défaut pour les inscriptions publiques
        },
      });

      // Vérification que la réponse est valide
      if (!data) throw new Error('Registration failed');

      // Connexion automatique après inscription réussie
      if (data.token && data.user) {
        login(data.token, data.user); // Stockage du token JWT
        toast.success('Compte créé ! Bienvenue.');
        navigate('/dashboard'); // Redirection vers le tableau de bord
      } else {
        // Cas de secours si le backend ne retourne pas de token (ne devrait pas arriver)
        toast.success('Compte créé ! Veuillez vous connecter.');
        // Réinitialisation des champs du formulaire
        setSignupName("");
        setSignupEmail("");
        setSignupPassword("");
        setSignupConfirm("");
      }
    } catch (error: any) {
      // Affichage de l'erreur (ex: email déjà utilisé)
      toast.error(error.message);
    } finally {
      setIsLoading(false); // Désactivation de l'état de chargement
    }
  };

  return (
    // Conteneur principal : grille à 2 colonnes sur grand écran
    <div className="min-h-screen grid lg:grid-cols-2">

      {/* ===================== CÔTÉ GAUCHE : Panneau décoratif ===================== */}
      {/* Visible uniquement sur grand écran (lg:flex), caché sur mobile (hidden) */}
      <div className="hidden lg:flex flex-col justify-center items-center bg-gradient-to-br from-primary to-purple-800 text-white p-12 relative overflow-hidden">
        {/* Image d'arrière-plan semi-transparente */}
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-20 mix-blend-overlay"></div>
        {/* Contenu textuel du panneau gauche */}
        <div className="z-10 text-center space-y-6 max-w-lg">
          {/* Icône de chapeau de diplômé dans un conteneur arrondi */}
          <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-xl border border-white/20">
            <GraduationCap className="w-10 h-10 text-white" />
          </div>
          {/* Nom de la plateforme */}
          <h1 className="text-5xl font-bold tracking-tight">PFE Manager</h1>
          {/* Slogan de la plateforme */}
          <p className="text-xl text-blue-100 font-light">
            La plateforme d'excellence pour la gestion de vos projets de fin d'études et stages.
          </p>
          {/* Grille présentant les rôles utilisateurs */}
          <div className="grid grid-cols-2 gap-4 mt-12 text-left">
            {/* Carte pour les étudiants */}
            <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/10">
              <h3 className="font-bold text-lg">Pour les Étudiants</h3>
              <p className="text-sm text-blue-100 opacity-80">Soumettez vos sujets, trouvez des stages et suivez votre avancement.</p>
            </div>
            {/* Carte pour les professeurs */}
            <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/10">
              <h3 className="font-bold text-lg">Pour les Professeurs</h3>
              <p className="text-sm text-blue-100 opacity-80">Validez les sujets, encadrez les étudiants et gérez les soutenances.</p>
            </div>
          </div>
        </div>
      </div>

      {/* ===================== CÔTÉ DROIT : Formulaires de connexion/inscription ===================== */}
      <div className="flex items-center justify-center p-6 bg-background">
        <div className="w-full max-w-md space-y-8">

          {/* En-tête visible uniquement sur mobile (caché sur lg) */}
          <div className="lg:hidden text-center mb-8">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-3xl font-bold">PFE Manager</h1>
          </div>

          {/* Titre de bienvenue */}
          <div className="flex flex-col space-y-2 text-center">
            <h2 className="text-3xl font-bold tracking-tight">Bienvenue</h2>
            <p className="text-muted-foreground">
              Connectez-vous ou créez un compte pour commencer
            </p>
          </div>

          {/* Composant Tabs : bascule entre l'onglet "Connexion" et "Inscription" */}
          <Tabs defaultValue="login" className="w-full">
            {/* Liste des onglets */}
            <TabsList className="grid w-full grid-cols-2 mb-8 h-12">
              <TabsTrigger value="login" className="text-base">Connexion</TabsTrigger>
              <TabsTrigger value="signup" className="text-base">Inscription</TabsTrigger>
            </TabsList>

            {/* AnimatePresence gère les animations d'entrée/sortie entre les onglets */}
            <AnimatePresence mode="wait">

              {/* ===== ONGLET CONNEXION ===== */}
              <TabsContent value="login">
                {/* Formulaire de connexion avec animation Framer Motion */}
                <motion.form
                  initial={{ opacity: 0, y: 10 }}      // État initial (invisible, décalé vers le bas)
                  animate={{ opacity: 1, y: 0 }}        // État animé (visible, position normale)
                  exit={{ opacity: 0, y: -10 }}         // État de sortie (invisible, décalé vers le haut)
                  transition={{ duration: 0.2 }}         // Durée de l'animation
                  onSubmit={handleLogin}                 // Appel de handleLogin à la soumission
                  className="space-y-5"
                >
                  {/* Champ Email */}
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email professionnel</Label>
                    <div className="relative">
                      {/* Icône d'email à gauche du champ */}
                      <Mail className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="login-email"
                        type="email"
                        placeholder="Saisir votre email professionnel"
                        className="pl-10 h-10"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)} // Mise à jour de l'état
                      />
                    </div>
                  </div>

                  {/* Champ Mot de passe */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="login-password">Mot de passe</Label>
                      {/* Lien "Mot de passe oublié" */}
                      <Link to="#" className="text-sm font-medium text-primary hover:underline">
                        Oublié ?
                      </Link>
                    </div>
                    <div className="relative">
                      {/* Icône de cadenas à gauche */}
                      <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="login-password"
                        type={showPassword ? "text" : "password"} // Basculer entre texte et mot de passe
                        placeholder="••••••••"
                        className="pl-10 pr-10 h-10"
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                      />
                      {/* Bouton pour afficher/masquer le mot de passe */}
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                      >
                        {/* Icône œil ouvert ou fermé selon l'état */}
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Bouton de soumission du formulaire de connexion */}
                  <Button type="submit" className="w-full h-11 text-base bg-gradient-to-r from-primary to-purple-600 hover:opacity-90" disabled={isLoading}>
                    {/* Affiche un spinner si en cours de chargement, sinon le texte */}
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Se connecter"}
                  </Button>
                </motion.form>
              </TabsContent>

              {/* ===== ONGLET INSCRIPTION ===== */}
              <TabsContent value="signup">
                {/* Formulaire d'inscription avec animation Framer Motion */}
                <motion.form
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleSignup}
                  className="space-y-4"
                >
                  {/* Vérification : si les inscriptions sont désactivées par l'admin */}
                  {!autoriserInscriptions ? (
                    // Message d'avertissement : inscriptions fermées
                    <div className="p-6 rounded-2xl border border-dashed border-red-300 dark:border-red-900 bg-red-50/50 dark:bg-red-950/10 text-red-800 dark:text-red-300 text-sm space-y-2 text-center my-4">
                      <Lock className="w-8 h-8 mx-auto text-red-500 animate-pulse" />
                      <p className="font-bold text-base mt-2">Inscriptions Désactivées</p>
                      <p className="text-xs leading-relaxed opacity-90">
                        La création publique de compte est actuellement fermée par l'administrateur de la plateforme. Veuillez vous rapprocher de la direction ou de votre encadrant pour la création manuelle de vos accès.
                      </p>
                    </div>
                  ) : (
                    // Formulaire d'inscription affiché si les inscriptions sont autorisées
                    <>
                      {/* Champ Nom complet */}
                      <div className="space-y-2">
                        <Label htmlFor="signup-name">Nom complet</Label>
                        <div className="relative">
                          <User className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="signup-name"
                            placeholder="Prénom Nom"
                            className="pl-10 h-10"
                            required
                            value={signupName}
                            onChange={(e) => setSignupName(e.target.value)}
                          />
                        </div>
                      </div>

                      {/* Champ Email */}
                      <div className="space-y-2">
                        <Label htmlFor="signup-email">Email professionnel</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="signup-email"
                            type="email"
                            placeholder="Saisir votre email professionnel"
                            className="pl-10 h-10"
                            required
                            value={signupEmail}
                            onChange={(e) => setSignupEmail(e.target.value)}
                          />
                        </div>
                      </div>

                      {/* Champs Mot de passe et Confirmation (côte à côte sur 2 colonnes) */}
                      <div className="grid grid-cols-2 gap-4">
                        {/* Champ Mot de passe */}
                        <div className="space-y-2">
                          <Label htmlFor="signup-password">Mot de passe</Label>
                          <div className="relative">
                            <Input
                              id="signup-password"
                              type={showSignupPassword ? "text" : "password"}
                              placeholder="••••••"
                              className="h-10 pr-8"
                              required
                              value={signupPassword}
                              onChange={(e) => setSignupPassword(e.target.value)}
                            />
                            {/* Bouton afficher/masquer mot de passe */}
                            <button
                              type="button"
                              onClick={() => setShowSignupPassword(!showSignupPassword)}
                              className="absolute right-2 top-2.5 text-muted-foreground hover:text-foreground"
                            >
                              {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        {/* Champ Confirmation du mot de passe */}
                        <div className="space-y-2">
                          <Label htmlFor="signup-confirm">Confirmer</Label>
                          <div className="relative">
                            <Input
                              id="signup-confirm"
                              type={showSignupConfirm ? "text" : "password"}
                              placeholder="••••••"
                              className="h-10 pr-8"
                              required
                              value={signupConfirm}
                              onChange={(e) => setSignupConfirm(e.target.value)}
                            />
                            {/* Bouton afficher/masquer confirmation */}
                            <button
                              type="button"
                              onClick={() => setShowSignupConfirm(!showSignupConfirm)}
                              className="absolute right-2 top-2.5 text-muted-foreground hover:text-foreground"
                            >
                              {showSignupConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Bouton de soumission du formulaire d'inscription */}
                      <Button type="submit" className="w-full h-11 text-base bg-gradient-to-r from-primary to-purple-600 hover:opacity-90 mt-2" disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Créer un compte"}
                      </Button>

                      {/* Mention légale : conditions d'utilisation */}
                      <p className="text-xs text-center text-muted-foreground mt-4">
                        En vous inscrivant, vous acceptez nos <Link to="#" className="underline">CGU</Link>.
                      </p>
                    </>
                  )}
                </motion.form>
              </TabsContent>
            </AnimatePresence>
          </Tabs>

          {/* Lien de retour vers la page d'accueil */}
          <div className="text-center">
            <Link to="/" className="text-sm text-muted-foreground hover:text-primary transition-colors flex items-center justify-center gap-1">
              <ArrowRight className="w-4 h-4 rotate-180" /> Retour à l'accueil
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

// Exportation du composant Auth pour utilisation dans le routeur
export default Auth;
