import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
    FileText,
    Search,
    Download,
    Eye,
    Filter,
    Calendar,
    GraduationCap
} from "lucide-react";
import { api } from "@/lib/api";

const Rapports = () => {
    const [reports, setReports] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");

    useEffect(() => {
        const fetchReports = async () => {
            try {
                console.log("Fetching validated reports from /rapports...");
                const data = await api.fetch<any[]>('/rapports');
                console.log("Reports received:", data);
                setReports(data || []);
            } catch (error) {
                console.error("Failed to fetch reports", error);
            } finally {
                setLoading(false);
            }
        };
        fetchReports();
    }, []);

    const getFileUrl = (path: string) => {
        const base = 'http://localhost/php/juin-version-main/backend';
        return path.startsWith('http') ? path : `${base}${path.startsWith('/') ? '' : '/'}${path}`;
    };

    const filteredReports = (Array.isArray(reports) ? reports : []).filter((report) => {
        const matchesQuery = report.titre.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (report.etudiant_nom && report.etudiant_nom.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (report.projet_titre && report.projet_titre.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (report.stage_entreprise && report.stage_entreprise.toLowerCase().includes(searchQuery.toLowerCase()));
        return matchesQuery;
    });

    return (
        <div className="min-h-screen">
            <section className="hero-gradient py-12">
                <div className="container mx-auto px-4">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                            <FileText className="w-7 h-7 text-primary" />
                        </div>
                        <div>
                            <h1 className="text-3xl md:text-4xl font-bold">Rapports de PFE</h1>
                            <p className="text-muted-foreground">Consultez et téléchargez les mémoires validés.</p>
                        </div>
                    </div>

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

            <section className="py-8">
                <div className="container mx-auto px-4">
                    {loading ? (
                        <p className="text-center text-muted-foreground">Chargement...</p>
                    ) : filteredReports.length === 0 ? (
                        <div className="text-center py-12">
                            <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                            <p className="text-muted-foreground">Aucun rapport trouvé.</p>
                        </div>
                    ) : (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredReports.map((report, index) => {
                                const filiere = report.type === 'projet' ? (report.projet_filiere || report.student_filiere) : report.student_filiere;
                                const annee = report.type === 'projet' ? report.projet_annee : report.stage_annee;
                                const typeLabel = report.type === 'projet' ? 'Projet' : 'Stage';
                                const contextTitle = report.type === 'projet' ? report.projet_titre : report.stage_entreprise;
                                const fileName = report.chemin_fichier ? report.chemin_fichier.split('/').pop() : `Rapport_${typeLabel}_${annee}.pdf`;

                                return (
                                    <Card key={report.id} className="glass card-hover animate-fade-in" style={{ animationDelay: `${index * 50}ms` }}>
                                        <CardHeader className="pb-3">
                                            <div className="flex justify-between items-start mb-2">
                                                <Badge variant="outline" className="bg-primary/5 border-primary/20 text-primary uppercase font-bold text-[10px]">
                                                    <GraduationCap className="w-3 h-3 mr-1" />
                                                    {filiere || 'BTS'}
                                                </Badge>
                                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" />
                                                    {annee || 'N/A'}
                                                </span>
                                            </div>
                                            <CardTitle className="text-lg leading-tight line-clamp-2">
                                                {report.titre}
                                            </CardTitle>
                                            <CardDescription className="line-clamp-2 mt-2 text-xs">
                                                {typeLabel} : {contextTitle || 'Sujet BTS'}
                                                {report.etudiant_nom && ` • Par ${report.etudiant_nom}`}
                                            </CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="bg-secondary/50 rounded-lg p-3 mb-4 flex items-center gap-3">
                                                <div className="w-10 h-10 bg-white rounded flex items-center justify-center shadow-sm text-red-500 reduce-on-dark:bg-slate-800">
                                                    <FileText className="w-6 h-6" />
                                                </div>
                                                <div className="flex-1 overflow-hidden">
                                                    <p className="text-sm font-medium truncate">{fileName}</p>
                                                    <p className="text-xs text-muted-foreground">PDF</p>
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                {report.type === 'projet' && report.id_projet && (
                                                    <Link to={`/projet/${report.id_projet}`} className="flex-1">
                                                        <Button variant="outline" className="w-full gap-2">
                                                            <Eye className="w-4 h-4" />
                                                            Aperçu
                                                        </Button>
                                                    </Link>
                                                )}
                                                {report.type === 'stage' && report.id_stage && (
                                                    <Link to={`/stage/${report.id_stage}`} className="flex-1">
                                                        <Button variant="outline" className="w-full gap-2">
                                                            <Eye className="w-4 h-4" />
                                                            Aperçu
                                                        </Button>
                                                    </Link>
                                                )}
                                                <Button 
                                                    className="flex-1 gap-2"
                                                    disabled={!report.chemin_fichier}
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

export default Rapports;
