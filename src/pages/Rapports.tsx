/**
 * FICHIER : Rapports.tsx
 * RÔLE : Page publique de consultation et téléchargement des rapports de PFE
 * BUT : Ce fichier affiche la liste des rapports (mémoires PDF) validés par
 *       l'administration. Les visiteurs peuvent rechercher, consulter et
 *       télécharger les rapports. Chaque rapport est lié à un projet ou un stage.
 *       Route API utilisée : GET /rapports (récupère tous les rapports validés)
 */

// Importation des hooks React pour l'état et les effets de bord
import { useState, useEffect } from "react";
// Importation du composant Link pour la navigation interne
import { Link } from "react-router-dom";
// Importation des composants UI de shadcn/ui
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
// Importation des icônes Lucide React
import {
    FileText,        // Icône de document texte (rapports PDF)
    Search,          // Icône de recherche
    Download,        // Icône de téléchargement
    Eye,             // Icône d'aperçu
    Filter,          // Icône de filtre
    Calendar,        // Icône de calendrier (année)
    GraduationCap    // Icône de diplôme (filière)
} from "lucide-react";
// Importation du module API centralisé pour les appels HTTP
import { api } from "@/lib/api";

/**
 * Composant Rapports : affiche et permet le téléchargement des rapports PDF validés
 */
const Rapports = () => {
    // État pour stocker la liste des rapports récupérés depuis l'API
    const [reports, setReports] = useState<any[]>([]);
    // État de chargement pendant la récupération des données
    const [loading, setLoading] = useState(true);
    // État pour la requête de recherche saisie par l'utilisateur
    const [searchQuery, setSearchQuery] = useState("");

    /**
     * useEffect : Récupération des rapports validés au montage du composant
     * Appelle GET /rapports pour obtenir tous les rapports approuvés
     */
    useEffect(() => {
        const fetchReports = async () => {
            try {
                console.log("Fetching validated reports from /rapports...");
                // Appel API GET /rapports
                const data = await api.fetch<any[]>('/rapports');
                console.log("Reports received:", data);
                // Stockage des rapports dans l'état (ou tableau vide si null)
                setReports(data || []);
            } catch (error) {
                console.error("Failed to fetch reports", error);
            } finally {
                setLoading(false); // Fin du chargement
            }
        };
        fetchReports();
    }, []); // [] = exécuté une seule fois au montage

    /**
     * Fonction utilitaire : construit l'URL complète d'un fichier rapport
     * Si le chemin est déjà une URL absolue (http...), on le retourne tel quel
     * Sinon, on le préfixe avec l'URL de base du backend PHP
     */
    const getFileUrl = (path: string) => {
        const base = 'http://localhost/php/juin-version-main/backend';
        return path.startsWith('http') ? path : `${base}${path.startsWith('/') ? '' : '/'}${path}`;
    };

    /**
     * Filtrage des rapports selon la requête de recherche
     * Recherche dans le titre du rapport, le nom de l'étudiant,
     * le titre du projet ou le nom de l'entreprise de stage
     */
    const filteredReports = (Array.isArray(reports) ? reports : []).filter((report) => {
        const matchesQuery = report.titre.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (report.etudiant_nom && report.etudiant_nom.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (report.projet_titre && report.projet_titre.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (report.stage_entreprise && report.stage_entreprise.toLowerCase().includes(searchQuery.toLowerCase()));
        return matchesQuery;
    });

    return (
        <div className="min-h-screen">

            {/* ===================== SECTION EN-TÊTE avec barre de recherche ===================== */}
            <section className="hero-gradient py-12">
                <div className="container mx-auto px-4">
                    {/* Titre et icône de la page */}
                    <div className="flex items-center gap-4 mb-6">
                        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                            <FileText className="w-7 h-7 text-primary" />
                        </div>
                        <div>
                            <h1 className="text-3xl md:text-4xl font-bold">Rapports de PFE</h1>
                            <p className="text-muted-foreground">Consultez et téléchargez les mémoires validés.</p>
                        </div>
                    </div>

                    {/* Barre de recherche */}
                    <div className="relative max-w-xl">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                            type="text"
                            placeholder="Rechercher un rapport..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-12 py-5 glass border-border/50"
                        />
                    </div>
                </div>
            </section>

            {/* ===================== SECTION GRILLE DES RAPPORTS ===================== */}
            <section className="py-8">
                <div className="container mx-auto px-4">

                    {/* Affichage conditionnel : chargement, aucun résultat, ou liste des rapports */}
                    {loading ? (
                        // Message de chargement
                        <p className="text-center text-muted-foreground">Chargement...</p>
                    ) : filteredReports.length === 0 ? (
                        // Message si aucun rapport trouvé
                        <div className="text-center py-12">
                            <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                            <p className="text-muted-foreground">Aucun rapport trouvé.</p>
                        </div>
                    ) : (
                        // Grille des cartes de rapports
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredReports.map((report, index) => {
                                // Extraction de la filière selon le type (projet ou stage)
                                const filiere = report.type === 'projet' ? (report.projet_filiere || report.student_filiere) : report.student_filiere;
                                // Extraction de l'année selon le type
                                const annee = report.type === 'projet' ? report.projet_annee : report.stage_annee;
                                // Label du type (Projet ou Stage)
                                const typeLabel = report.type === 'projet' ? 'Projet' : 'Stage';
                                // Titre contextuel (titre du projet ou nom de l'entreprise)
                                const contextTitle = report.type === 'projet' ? report.projet_titre : report.stage_entreprise;
                                // Nom du fichier extrait du chemin, ou nom par défaut
                                const fileName = report.chemin_fichier ? report.chemin_fichier.split('/').pop() : `Rapport_${typeLabel}_${annee}.pdf`;

                                return (
                                    // Carte individuelle pour chaque rapport
                                    <Card key={report.id} className="glass card-hover animate-fade-in" style={{ animationDelay: `${index * 50}ms` }}>
                                        <CardHeader className="pb-3">
                                            {/* En-tête : badge de filière et année */}
                                            <div className="flex justify-between items-start mb-2">
                                                {/* Badge de filière avec icône diplôme */}
                                                <Badge variant="outline" className="bg-primary/5 border-primary/20 text-primary uppercase font-bold text-[10px]">
                                                    <GraduationCap className="w-3 h-3 mr-1" />
                                                    {filiere || 'BTS'}
                                                </Badge>
                                                {/* Année du rapport */}
                                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" />
                                                    {annee || 'N/A'}
                                                </span>
                                            </div>
                                            {/* Titre du rapport */}
                                            <CardTitle className="text-lg leading-tight line-clamp-2">
                                                {report.titre}
                                            </CardTitle>
                                            {/* Description contextuelle : type, sujet et auteur */}
                                            <CardDescription className="line-clamp-2 mt-2 text-xs">
                                                {typeLabel} : {contextTitle || 'Sujet BTS'}
                                                {report.etudiant_nom && ` • Par ${report.etudiant_nom}`}
                                            </CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {/* Zone d'aperçu du fichier PDF */}
                                            <div className="bg-secondary/50 rounded-lg p-3 mb-4 flex items-center gap-3">
                                                {/* Icône PDF */}
                                                <div className="w-10 h-10 bg-white rounded flex items-center justify-center shadow-sm text-red-500 reduce-on-dark:bg-slate-800">
                                                    <FileText className="w-6 h-6" />
                                                </div>
                                                <div className="flex-1 overflow-hidden">
                                                    {/* Nom du fichier */}
                                                    <p className="text-sm font-medium truncate">{fileName}</p>
                                                    <p className="text-xs text-muted-foreground">PDF</p>
                                                </div>
                                            </div>

                                            {/* Boutons d'action : Aperçu (lien vers le projet/stage) et Télécharger */}
                                            <div className="flex gap-2">
                                                {/* Bouton Aperçu pour les projets */}
                                                {report.type === 'projet' && report.id_projet && (
                                                    <Link to={`/projet/${report.id_projet}`} className="flex-1">
                                                        <Button variant="outline" className="w-full gap-2">
                                                            <Eye className="w-4 h-4" />
                                                            Aperçu
                                                        </Button>
                                                    </Link>
                                                )}
                                                {/* Bouton Aperçu pour les stages */}
                                                {report.type === 'stage' && report.id_stage && (
                                                    <Link to={`/stage/${report.id_stage}`} className="flex-1">
                                                        <Button variant="outline" className="w-full gap-2">
                                                            <Eye className="w-4 h-4" />
                                                            Aperçu
                                                        </Button>
                                                    </Link>
                                                )}
                                                {/* Bouton Télécharger : ouvre le fichier PDF dans un nouvel onglet */}
                                                <Button 
                                                    className="flex-1 gap-2"
                                                    disabled={!report.chemin_fichier} // Désactivé si pas de fichier
                                                    onClick={() => {
                                                        if (report.chemin_fichier) {
                                                            window.open(getFileUrl(report.chemin_fichier), '_blank');
                                                        }
                                                    }}
                                                >
                                                    <Download className="w-4 h-4" />
                                                    Télécharger
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};

// Exportation du composant Rapports pour utilisation dans le routeur
export default Rapports;
