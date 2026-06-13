import { useParams, Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ChevronLeft,
  Briefcase,
  Calendar,
  MapPin,
  Building,
  Globe,
  FileText,
  Download,
  CheckCircle,
  Clock,
  User
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

const StageDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [stage, setStage] = useState<any>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch Stage items
        const stageData = await api.fetch<any>(`/stages/${id}`);
        setStage(stageData);

        // Fetch Reports for this stage
        try {
          const reportsData = await api.fetch<any[]>(`/rapports/stage/${id}`);
          setReports(reportsData);
        } catch (err) {
          console.log("No reports or error fetching reports", err);
          setReports([]);
        }

      } catch (err) {
        console.error("Failed to fetch stage data", err);
        setError("Impossible de charger les détails du stage.");
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchData();
  }, [id]);

  useEffect(() => {
    if (!isAuthenticated && stage && stage.visibilite === 'prive') {
      navigate('/auth');
    }
  }, [isAuthenticated, stage, navigate]);

  if (loading) return <div className="text-center py-20">Chargement...</div>;
  if (error || !stage) return <div className="text-center py-20 text-red-500">{error || "Stage non trouvé."}</div>;

  return (
    <div className="min-h-screen pb-16">
      {/* Header */}
      <section className="hero-gradient py-12">
        <div className="container mx-auto px-4">
          <Link to="/bibliotheque/stages" className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors mb-6">
            <ChevronLeft className="w-4 h-4" />
            Retour aux stages
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-start gap-6">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-4 flex-wrap">
                <Badge variant="outline" className="badge-warning bg-[#FFF8F0] border-orange-200 text-orange-850">
                  <Globe className="w-3 h-3 mr-1" />
                  Stage
                </Badge>
                <Badge variant="outline" className="badge-success bg-emerald-50 dark:bg-emerald-950/20 border-emerald-250 text-emerald-750 dark:text-emerald-450">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  {stage.visibilite}
                </Badge>
                <Badge variant="outline" className={`font-semibold ${
                    stage.etat === 'valide' ? 'bg-green-50 border-green-200 text-green-700 dark:bg-green-950/20 dark:border-green-800 dark:text-green-400' :
                    stage.etat === 'refuse' ? 'bg-red-50 border-red-200 text-red-750 dark:bg-red-950/20 dark:border-red-800 dark:text-red-400' :
                    'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/20 dark:border-amber-800 dark:text-amber-400'
                }`}>
                  {stage.etat === 'valide' ? 'Validé' : stage.etat === 'refuse' ? 'Refusé' : 'En attente de validation'}
                </Badge>
              </div>

              <h1 className="text-3xl md:text-4xl font-bold mb-2 flex items-center gap-3">
                <Building className="w-8 h-8 text-accent" />
                {stage.entreprise}
              </h1>
              <p className="text-xl text-muted-foreground mb-4">{stage.ville}</p>

              <div className="flex flex-wrap items-center gap-4 text-muted-foreground mb-6">
                <span className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  {stage.ville}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {stage.annee}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {stage.duree}
                </span>
              </div>
            </div>

            {/* Quick Info Card */}
            <Card className="glass lg:w-80">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Année</p>
                    <p className="font-medium">{stage.annee}</p>
                  </div>
                  <Separator />
                  <div>
                    <p className="text-sm text-muted-foreground">Durée</p>
                    <p className="font-medium">{stage.duree}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-8">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* Overview */}
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-accent" />
                    Description du stage
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground leading-relaxed">
                    {stage.description || "Aucune description fournie pour ce stage."}
                  </p>
                </CardContent>
              </Card>

              {/* Stagiaire & Encadrant Info */}
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="w-5 h-5 text-primary" />
                    Acteurs du Stage
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-semibold">Stagiaire</p>
                    <p className="font-semibold text-base mt-0.5">{stage.etudiant_nom || "Nom inconnu"}</p>
                    <p className="text-xs text-muted-foreground">ID Étudiant: {stage.id_etudiant}</p>
                  </div>
                  {stage.encadrant_nom && (
                    <div>
                      <p className="text-xs text-muted-foreground uppercase font-semibold">Encadrant PFE / Professeur</p>
                      <p className="font-semibold text-base mt-0.5">Prof. {stage.encadrant_nom}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Reports */}
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary" />
                    Rapports publics
                  </CardTitle>
                  <CardDescription>Documents validés</CardDescription>
                </CardHeader>
                <CardContent>
                  {reports.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Aucun rapport disponible.</p>
                  ) : (
                    <div className="space-y-3">
                      {reports.map((rapport) => (
                        <div key={rapport.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors">
                          <div>
                            <p className="font-medium text-sm">{rapport.titre}</p>
                            <p className="text-xs text-muted-foreground">{rapport.type} • {new Date(rapport.date_depot).toLocaleDateString()}</p>
                          </div>
                          <Button size="icon" variant="ghost">
                            <Download className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default StageDetail;
