import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Send, Paperclip, FileText, Image as ImageIcon, X, Download } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";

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

interface ProjectChatProps {
    projectId: number;
    currentUserId: number;
}

export const ProjectChat = ({ projectId, currentUserId }: ProjectChatProps) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [attachedFile, setAttachedFile] = useState<File | null>(null);
    const [sending, setSending] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const fetchMessages = async () => {
        try {
            const data = await api.fetch<Message[]>(`/chat/projet/${projectId}`);
            if (Array.isArray(data)) {
                setMessages(data);
            }
        } catch (error) {
            console.error("Erreur chargement messages", error);
        }
    };

    // Polling every 5 seconds
    useEffect(() => {
        fetchMessages();
        const interval = setInterval(fetchMessages, 5000);
        return () => clearInterval(interval);
    }, [projectId]);

    // Scroll to bottom when messages change
    useEffect(() => {
        if (scrollRef.current) {
            const scrollContainer = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
            if (scrollContainer) {
                scrollContainer.scrollTop = scrollContainer.scrollHeight;
            }
        }
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() && !attachedFile) return;

        setSending(true);
        try {
            const formData = new FormData();
            formData.append("contenu", newMessage);
            if (attachedFile) {
                formData.append("fichier", attachedFile);
            }

            const token = localStorage.getItem("token") || sessionStorage.getItem("token");
            
            // On utilise fetch directement pour l'upload multipart
            const url = `http://localhost/php/juin-version-main/backend/public/api/chat/projet/${projectId}`;
            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`
                },
                body: formData,
            });

            if (!response.ok) {
                const resData = await response.json();
                throw new Error(resData.message || "Erreur d'envoi");
            }

            setNewMessage("");
            setAttachedFile(null);
            fetchMessages();
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setSending(false);
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const ext = file.name.split('.').pop()?.toLowerCase();
            if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext || '')) {
                toast.error("Format non supporté. Utilisez PDF, JPG ou PNG.");
                return;
            }
            if (file.size > 5 * 1024 * 1024) { // 5MB
                toast.error("Le fichier est trop volumineux (Max: 5MB)");
                return;
            }
            setAttachedFile(file);
        }
    };

    return (
        <div className="flex flex-col h-[600px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            {/* Header */}
            <div className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-4">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Discussion du Projet
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Échangez en direct et partagez vos documents</p>
            </div>

            {/* Messages Area */}
            <ScrollArea className="flex-1 p-4" ref={scrollRef}>
                <div className="space-y-6">
                    {messages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 mt-20">
                            <p className="text-sm">Aucun message pour le moment.</p>
                            <p className="text-xs mt-1">Commencez la discussion !</p>
                        </div>
                    ) : (
                        messages.map((msg) => {
                            const isMe = msg.id_expediteur === currentUserId;
                            return (
                                <div key={msg.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                                    <Avatar className="w-8 h-8 shrink-0">
                                        <AvatarFallback className={isMe ? 'bg-primary text-primary-foreground' : 'bg-slate-200 dark:bg-slate-800'}>
                                            {msg.expediteur_nom?.charAt(0)?.toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>

                                    <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[75%]`}>
                                        <div className="flex items-baseline gap-2 mb-1">
                                            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                                {isMe ? 'Vous' : msg.expediteur_nom}
                                            </span>
                                            <span className="text-[10px] text-slate-400">
                                                {new Date(msg.date_envoi).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>

                                        <div className={`p-3 rounded-2xl ${isMe 
                                            ? 'bg-primary text-primary-foreground rounded-tr-none' 
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-none'}`}
                                        >
                                            {msg.contenu && (
                                                <p className="text-sm whitespace-pre-wrap break-words">
                                                    {msg.contenu}
                                                </p>
                                            )}

                                            {/* File Attachment Rendering */}
                                            {msg.chemin_fichier && (
                                                <div className={`mt-2 ${msg.contenu ? 'pt-2 border-t border-black/10 dark:border-white/10' : ''}`}>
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

            {/* Input Area */}
            <div className="p-3 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800">
                
                {/* File Preview before sending */}
                {attachedFile && (
                    <div className="flex items-center gap-2 mb-3 p-2 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                        {attachedFile.name.toLowerCase().endsWith('.pdf') ? (
                            <FileText className="w-4 h-4 text-red-500" />
                        ) : (
                            <ImageIcon className="w-4 h-4 text-blue-500" />
                        )}
                        <span className="text-xs font-medium truncate flex-1">{attachedFile.name}</span>
                        <button 
                            onClick={() => setAttachedFile(null)}
                            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-colors"
                        >
                            <X className="w-4 h-4 text-slate-500" />
                        </button>
                    </div>
                )}

                <form onSubmit={handleSendMessage} className="flex items-end gap-2">
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileSelect} 
                        className="hidden" 
                        accept=".pdf,.jpg,.jpeg,.png"
                    />
                    
                    <Button 
                        type="button" 
                        variant="ghost" 
                        size="icon" 
                        className="shrink-0 rounded-full text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <Paperclip className="w-5 h-5" />
                    </Button>
                    
                    <Input 
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Écrivez un message..."
                        className="flex-1 rounded-full border-slate-300 dark:border-slate-700 focus-visible:ring-primary"
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSendMessage(e);
                            }
                        }}
                    />
                    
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
