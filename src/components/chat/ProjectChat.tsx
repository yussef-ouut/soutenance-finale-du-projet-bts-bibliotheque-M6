/**
 * FICHIER : ProjectChat.tsx
 * RÔLE : Composant de messagerie/discussion en temps réel pour un projet
 * BUT : Ce composant permet aux étudiants et encadrants d'échanger des messages
 *       dans le cadre d'un projet spécifique. Il supporte :
 *       - L'envoi et la réception de messages texte
 *       - L'envoi de pièces jointes (fichiers PDF, images JPG/PNG)
 *       - Le polling automatique (rafraîchissement toutes les 5 secondes)
 *       - L'affichage des messages avec des bulles de chat (style WhatsApp)
 *       - La prévisualisation des fichiers joints avant envoi
 *       Il communique avec le backend via l'API REST (GET/POST /chat/projet/:id).
 */

// Importation des hooks React nécessaires
import { useState, useEffect, useRef } from "react";
// Importation des composants UI de shadcn/ui
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
// Importation des icônes Lucide pour les boutons et indicateurs
import { Send, Paperclip, FileText, Image as ImageIcon, X, Download } from "lucide-react";
// Importation du module API pour les requêtes au backend
import { api } from "@/lib/api";
// Importation de toast pour les notifications d'erreur
import { toast } from "sonner";

/**
 * Interface Message : structure d'un message de chat reçu depuis le backend
 * - id : identifiant unique du message
 * - id_expediteur : id de l'utilisateur qui a envoyé le message
 * - id_destinataire : id du destinataire (peut être l'encadrant ou l'étudiant)
 * - sujet : sujet du message (non utilisé dans l'affichage actuel)
 * - contenu : texte du message
 * - chemin_fichier : chemin du fichier joint sur le serveur (null si pas de fichier)
 * - nom_fichier : nom original du fichier joint (null si pas de fichier)
 * - date_envoi : date et heure d'envoi du message
 * - expediteur_nom : nom de l'expéditeur (pour l'affichage)
 * - expediteur_role : rôle de l'expéditeur (etudiant ou encadrant)
 */
interface Message {
    id: number;
    id_expediteur: number;
    id_destinataire: number;
    sujet: string;
    contenu: string;
    chemin_fichier: string | null;
    nom_fichier: string | null;
    date_envoi: string;
    expediteur_nom: string;
    expediteur_role: string;
}

/**
 * Interface ProjectChatProps : propriétés requises par le composant ProjectChat
 * - projectId : l'identifiant du projet pour lequel afficher la discussion
 * - currentUserId : l'identifiant de l'utilisateur connecté (pour distinguer "moi" des "autres")
 */
interface ProjectChatProps {
    projectId: number;
    currentUserId: number;
}

/**
 * Composant ProjectChat : interface de messagerie en temps réel pour un projet
 * Affiche les messages existants et permet d'en envoyer de nouveaux avec pièces jointes
 */
export const ProjectChat = ({ projectId, currentUserId }: ProjectChatProps) => {
    // État pour stocker la liste des messages du chat
    const [messages, setMessages] = useState<Message[]>([]);
    // État pour le texte du nouveau message en cours de saisie
    const [newMessage, setNewMessage] = useState("");
    // État pour le fichier joint sélectionné (avant envoi)
    const [attachedFile, setAttachedFile] = useState<File | null>(null);
    // État pour indiquer si un message est en cours d'envoi (désactive le bouton)
    const [sending, setSending] = useState(false);
    // Référence vers la zone de scroll pour auto-scroller vers le bas
    const scrollRef = useRef<HTMLDivElement>(null);
    // Référence vers l'input file caché (ouvert via le bouton trombone)
    const fileInputRef = useRef<HTMLInputElement>(null);

    /**
     * Fonction fetchMessages : récupère les messages du chat depuis le backend
     * Appelle GET /chat/projet/:projectId pour obtenir tous les messages du projet
     */
    const fetchMessages = async () => {
        try {
            // Appel API GET /chat/projet/{projectId} : récupère les messages du projet
            const data = await api.fetch<Message[]>(`/chat/projet/${projectId}`);
            // Vérifie que la réponse est bien un tableau avant de mettre à jour l'état
            if (Array.isArray(data)) {
                setMessages(data);
            }
        } catch (error) {
            console.error("Erreur chargement messages", error);
        }
    };

    /**
     * useEffect : charge les messages au montage et met en place un polling toutes les 5 secondes
     * Le polling simule un chat en temps réel en vérifiant régulièrement les nouveaux messages
     */
    useEffect(() => {
        // Premier chargement des messages
        fetchMessages();
        // Mise en place du polling : recharge les messages toutes les 5000ms (5 secondes)
        const interval = setInterval(fetchMessages, 5000);
        // Nettoyage : arrêt du polling quand le composant est démonté ou le projet change
        return () => clearInterval(interval);
    }, [projectId]);

    /**
     * useEffect : fait défiler automatiquement la zone de chat vers le bas
     * quand de nouveaux messages arrivent, pour toujours voir le dernier message
     */
    useEffect(() => {
        if (scrollRef.current) {
            // Recherche du conteneur de scroll de Radix UI (ScrollArea)
            const scrollContainer = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
            if (scrollContainer) {
                // Scroll vers le bas du conteneur
                scrollContainer.scrollTop = scrollContainer.scrollHeight;
            }
        }
    }, [messages]); // Se déclenche à chaque changement de la liste des messages

    /**
     * Fonction handleSendMessage : envoie un nouveau message (texte et/ou fichier)
     * Utilise FormData pour l'envoi multipart (nécessaire pour les fichiers)
     * Appelle POST /chat/projet/:projectId avec le contenu et le fichier optionnel
     */
    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault(); // Empêche le rechargement de la page
        // Vérifie qu'il y a soit du texte, soit un fichier à envoyer
        if (!newMessage.trim() && !attachedFile) return;

        setSending(true); // Active l'indicateur d'envoi
        try {
            // Création du FormData pour l'envoi multipart (texte + fichier)
            const formData = new FormData();
            formData.append("contenu", newMessage); // Ajout du texte du message
            if (attachedFile) {
                formData.append("fichier", attachedFile); // Ajout du fichier joint si présent
            }

            // Récupération du token JWT depuis le localStorage ou sessionStorage
            const token = localStorage.getItem("token") || sessionStorage.getItem("token");
            
            // Utilisation de fetch() directement (pas api.fetch) car on envoie du multipart/form-data
            // api.fetch envoie du JSON, ici on a besoin de multipart pour le fichier
            const url = `http://localhost/php/juin-version-main/backend/public/api/chat/projet/${projectId}`;
            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}` // Authentification JWT
                },
                body: formData, // Le navigateur définit automatiquement Content-Type: multipart/form-data
            });

            // Vérification de la réponse du backend
            if (!response.ok) {
                const resData = await response.json();
                throw new Error(resData.message || "Erreur d'envoi");
            }

            // Réinitialisation des champs après envoi réussi
            setNewMessage("");       // Vide le champ de texte
            setAttachedFile(null);   // Supprime le fichier joint
            fetchMessages();         // Recharge les messages pour voir le nouveau
        } catch (error: any) {
            // Affichage d'une notification d'erreur
            toast.error(error.message);
        } finally {
            setSending(false); // Désactive l'indicateur d'envoi (succès ou erreur)
        }
    };

    /**
     * Fonction handleFileSelect : gère la sélection d'un fichier à joindre au message
     * Vérifie le format (PDF, JPG, PNG uniquement) et la taille (max 5MB)
     */
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            // Extraction de l'extension du fichier
            const ext = file.name.split('.').pop()?.toLowerCase();
            // Vérification du format accepté
            if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext || '')) {
                toast.error("Format non supporté. Utilisez PDF, JPG ou PNG.");
                return;
            }
            // Vérification de la taille (maximum 5 Mo = 5 * 1024 * 1024 octets)
            if (file.size > 5 * 1024 * 1024) {
                toast.error("Le fichier est trop volumineux (Max: 5MB)");
                return;
            }
            // Stockage du fichier sélectionné dans l'état
            setAttachedFile(file);
        }
    };

    return (
        // Conteneur principal du chat avec hauteur fixe de 600px
        <div className="flex flex-col h-[600px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            {/* ===== En-tête du chat ===== */}
            <div className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-4">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    {/* Point vert animé indiquant que le chat est actif */}
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Discussion du Projet
                </h3>
                {/* Sous-titre descriptif */}
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Échangez en direct et partagez vos documents</p>
            </div>

            {/* ===== Zone d'affichage des messages (scrollable) ===== */}
            <ScrollArea className="flex-1 p-4" ref={scrollRef}>
                <div className="space-y-6">
                    {/* Si aucun message, afficher un message d'encouragement */}
                    {messages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 mt-20">
                            <p className="text-sm">Aucun message pour le moment.</p>
                            <p className="text-xs mt-1">Commencez la discussion !</p>
                        </div>
                    ) : (
                        // Boucle sur chaque message
                        messages.map((msg) => {
                            // Vérifie si le message a été envoyé par l'utilisateur actuel
                            const isMe = msg.id_expediteur === currentUserId;
                            return (
                                // Conteneur du message : aligné à droite si c'est "moi", à gauche sinon
                                <div key={msg.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                                    {/* Avatar de l'expéditeur avec la première lettre du nom */}
                                    <Avatar className="w-8 h-8 shrink-0">
                                        <AvatarFallback className={isMe ? 'bg-primary text-primary-foreground' : 'bg-slate-200 dark:bg-slate-800'}>
                                            {msg.expediteur_nom?.charAt(0)?.toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>

                                    {/* Contenu du message (nom, heure, texte, fichier) */}
                                    <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[75%]`}>
                                        {/* Nom de l'expéditeur et heure d'envoi */}
                                        <div className="flex items-baseline gap-2 mb-1">
                                            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                                {isMe ? 'Vous' : msg.expediteur_nom}
                                            </span>
                                            <span className="text-[10px] text-slate-400">
                                                {new Date(msg.date_envoi).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>

                                        {/* Bulle du message avec style différent selon l'expéditeur */}
                                        <div className={`p-3 rounded-2xl ${isMe 
                                            ? 'bg-primary text-primary-foreground rounded-tr-none'  // Style "moi" : bulle colorée, coin arrondi en haut à droite supprimé
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-none'}`} // Style "autre" : bulle grise
                                        >
                                            {/* Texte du message (si présent) */}
                                            {msg.contenu && (
                                                <p className="text-sm whitespace-pre-wrap break-words">
                                                    {msg.contenu}
                                                </p>
                                            )}

                                            {/* ===== Affichage du fichier joint (si présent) ===== */}
                                            {msg.chemin_fichier && (
                                                <div className={`mt-2 ${msg.contenu ? 'pt-2 border-t border-black/10 dark:border-white/10' : ''}`}>
                                                    {/* Si c'est un PDF : affiche un lien de téléchargement */}
                                                    {msg.chemin_fichier.toLowerCase().endsWith('.pdf') ? (
                                                        <a 
                                                            href={`http://localhost/php/juin-version-main/backend/public${msg.chemin_fichier}`} 
                                                            target="_blank" 
                                                            rel="noopener noreferrer"
                                                            className="flex items-center gap-2 p-2 bg-black/5 dark:bg-white/5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                                                        >
                                                            <FileText className="w-5 h-5 text-red-500" />
                                                            <span className="text-xs font-medium truncate max-w-[150px]">{msg.nom_fichier}</span>
                                                            <Download className="w-4 h-4 ml-auto" />
                                                        </a>
                                                    ) : (
                                                        // Si c'est une image : affiche la miniature cliquable
                                                        <a 
                                                            href={`http://localhost/php/juin-version-main/backend/public${msg.chemin_fichier}`} 
                                                            target="_blank" 
                                                            rel="noopener noreferrer"
                                                            className="block overflow-hidden rounded-lg border border-black/10 dark:border-white/10"
                                                        >
                                                            <img 
                                                                src={`http://localhost/php/juin-version-main/backend/public${msg.chemin_fichier}`} 
                                                                alt={msg.nom_fichier || "Image jointe"} 
                                                                className="max-w-full max-h-48 object-cover hover:opacity-90 transition-opacity"
                                                            />
                                                        </a>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </ScrollArea>

            {/* ===== Zone de saisie du message (en bas du chat) ===== */}
            <div className="p-3 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800">
                
                {/* ===== Prévisualisation du fichier joint avant envoi ===== */}
                {attachedFile && (
                    <div className="flex items-center gap-2 mb-3 p-2 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                        {/* Icône selon le type de fichier (PDF = rouge, Image = bleu) */}
                        {attachedFile.name.toLowerCase().endsWith('.pdf') ? (
                            <FileText className="w-4 h-4 text-red-500" />
                        ) : (
                            <ImageIcon className="w-4 h-4 text-blue-500" />
                        )}
                        {/* Nom du fichier joint */}
                        <span className="text-xs font-medium truncate flex-1">{attachedFile.name}</span>
                        {/* Bouton pour supprimer le fichier joint */}
                        <button 
                            onClick={() => setAttachedFile(null)}
                            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-colors"
                        >
                            <X className="w-4 h-4 text-slate-500" />
                        </button>
                    </div>
                )}

                {/* Formulaire d'envoi de message */}
                <form onSubmit={handleSendMessage} className="flex items-end gap-2">
                    {/* Input file caché (activé par le bouton trombone) */}
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileSelect} 
                        className="hidden" 
                        accept=".pdf,.jpg,.jpeg,.png"
                    />
                    
                    {/* Bouton trombone pour joindre un fichier */}
                    <Button 
                        type="button" 
                        variant="ghost" 
                        size="icon" 
                        className="shrink-0 rounded-full text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                        onClick={() => fileInputRef.current?.click()} // Ouvre le sélecteur de fichiers
                    >
                        <Paperclip className="w-5 h-5" />
                    </Button>
                    
                    {/* Champ de saisie du message texte */}
                    <Input 
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Écrivez un message..."
                        className="flex-1 rounded-full border-slate-300 dark:border-slate-700 focus-visible:ring-primary"
                        onKeyDown={(e) => {
                            // Envoi du message en appuyant sur Entrée (sans Shift pour retour à la ligne)
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSendMessage(e);
                            }
                        }}
                    />
                    
                    {/* Bouton d'envoi du message (désactivé si vide et pas de fichier) */}
                    <Button 
                        type="submit" 
                        size="icon" 
                        className="shrink-0 rounded-full bg-primary hover:bg-primary/90 transition-transform active:scale-95"
                        disabled={sending || (!newMessage.trim() && !attachedFile)}
                    >
                        <Send className="w-4 h-4" />
                    </Button>
                </form>
            </div>
        </div>
    );
};
