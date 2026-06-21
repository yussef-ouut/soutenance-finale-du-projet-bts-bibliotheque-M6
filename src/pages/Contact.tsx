/**
 * FICHIER : Contact.tsx
 * RÔLE : Page de contact publique
 * BUT : Ce fichier affiche un formulaire de contact permettant aux visiteurs
 *       d'envoyer un message à l'administration de la plateforme.
 *       Il affiche également les coordonnées de contact (email, téléphone, adresse).
 *       Note : le formulaire utilise actuellement un toast de confirmation local
 *       (pas d'envoi réel via API Backend).
 */

// Importation des composants UI de shadcn/ui
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
// Importation des icônes Lucide React
import { Mail, Phone, MapPin, Send } from "lucide-react";
// Importation du hook useToast pour afficher des notifications
import { useToast } from "@/components/ui/use-toast";

/**
 * Composant Contact : affiche les coordonnées et le formulaire de contact
 */
const Contact = () => {
  // Récupération de la fonction toast pour afficher des notifications
  const { toast } = useToast();

  /**
   * Gestionnaire de soumission du formulaire de contact
   * Affiche un toast de confirmation (pas d'envoi API réel pour le moment)
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault(); // Empêche le rechargement de la page
    // Affichage d'une notification de succès
    toast({
      title: "Message envoyé !",
      description: "Nous vous répondrons dans les plus brefs délais.",
    });
  };

  return (
    // Conteneur principal de la page avec marges et padding
    <div className="container mx-auto px-4 py-12">

      {/* En-tête de la page avec titre et sous-titre */}
      <div className="text-center mb-12">
        {/* Titre avec texte en dégradé */}
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent mb-4">
          Contactez-nous
        </h1>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Une question ? Une suggestion ? N'hésitez pas à nous écrire.
        </p>
      </div>

      {/* Grille à 2 colonnes : informations de contact + formulaire */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-6xl mx-auto">

        {/* ===== Colonne gauche : Informations de contact ===== */}
        <div className="space-y-8">
          <Card className="border-none shadow-lg bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800">
            <CardHeader>
              <CardTitle>Informations</CardTitle>
              <CardDescription>Retrouvez-nous ici</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">

              {/* Ligne d'information : Email */}
              <div className="flex items-center space-x-4 p-4 rounded-lg bg-background/50 hover:bg-background/80 transition-colors">
                <div className="bg-primary/10 p-3 rounded-full">
                  <Mail className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-medium">Email</h3>
                  <p className="text-sm text-muted-foreground">contact@pfehub.com</p>
                </div>
              </div>

              {/* Ligne d'information : Téléphone */}
              <div className="flex items-center space-x-4 p-4 rounded-lg bg-background/50 hover:bg-background/80 transition-colors">
                <div className="bg-primary/10 p-3 rounded-full">
                  <Phone className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-medium">Téléphone</h3>
                  <p className="text-sm text-muted-foreground">+212 5 22 22 22 22</p>
                </div>
              </div>

              {/* Ligne d'information : Adresse */}
              <div className="flex items-center space-x-4 p-4 rounded-lg bg-background/50 hover:bg-background/80 transition-colors">
                <div className="bg-primary/10 p-3 rounded-full">
                  <MapPin className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-medium">Adresse</h3>
                  <p className="text-sm text-muted-foreground">Casablanca, Maroc</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ===== Colonne droite : Formulaire de contact ===== */}
        <Card className="shadow-lg border-muted/20">
          <CardHeader>
            <CardTitle>Envoyez-nous un message</CardTitle>
            <CardDescription>
              Remplissez le formulaire ci-dessous
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Formulaire avec gestion de la soumission */}
            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Ligne : Prénom et Nom (côte à côte) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="firstname" className="text-sm font-medium">Prénom</label>
                  <Input id="firstname" placeholder="Votre prénom" required />
                </div>
                <div className="space-y-2">
                  <label htmlFor="lastname" className="text-sm font-medium">Nom</label>
                  <Input id="lastname" placeholder="Votre nom" required />
                </div>
              </div>
              
              {/* Champ Email */}
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">Email</label>
                <Input id="email" type="email" placeholder="votre@email.com" required />
              </div>

              {/* Champ Sujet */}
              <div className="space-y-2">
                <label htmlFor="subject" className="text-sm font-medium">Sujet</label>
                <Input id="subject" placeholder="Sujet de votre message" required />
              </div>

              {/* Champ Message (zone de texte large) */}
              <div className="space-y-2">
                <label htmlFor="message" className="text-sm font-medium">Message</label>
                <Textarea 
                  id="message" 
                  placeholder="Comment pouvons-nous vous aider ?" 
                  className="min-h-[150px]"
                  required 
                />
              </div>

              {/* Bouton d'envoi du formulaire avec icône */}
              <Button type="submit" className="w-full bg-gradient-to-r from-primary to-purple-600 hover:opacity-90 transition-opacity">
                <Send className="mr-2 h-4 w-4" /> Envoyer le message
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// Exportation du composant Contact pour utilisation dans le routeur
export default Contact;
