import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  FolderKanban,
  Filter,
  SortAsc,
  ChevronLeft,
  ChevronRight,
  Eye,
  Calendar,
  GraduationCap,
  Tag
} from "lucide-react";
import { SPECIALITES } from "@/lib/constants";
import { api } from "@/lib/api";

// const filieres = ["Tous", ...SPECIALITES_LIST];
const currentYear = new Date().getFullYear();
const annees = ["Toutes", ...Array.from({ length: 6 }, (_, i) => (currentYear - i).toString())];
const themes = ["Tous", "E-learning", "Gestion", "IA", "E-commerce", "IoT", "Santé"];
const technologies = ["Toutes", "React", "Python", "Flutter", "Node.js", "TensorFlow"];

const BibliotequeProjets = () => {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const [selectedFiliere, setSelectedFiliere] = useState("Tous");
  const [selectedAnnee, setSelectedAnnee] = useState("Toutes");
  const [selectedTheme, setSelectedTheme] = useState("Tous");
  const [selectedTech, setSelectedTech] = useState("Toutes");
  const [sortBy, setSortBy] = useState("recent");
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 9;

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        console.log("Fetching projects from /projets...");
        const data = await api.fetch<any[]>('/projets');
        console.log("Projects received:", data);
        setProjects(data);
      } catch (error) {
        console.error("Failed to fetch projects", error);
        alert("Erreur lors du chargement des projets: " + (error as Error).message);
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, []);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedFiliere, selectedAnnee, selectedTheme, selectedTech, sortBy]);

  const filteredProjects = (Array.isArray(projects) ? projects : []).filter((project) => {
    const matchesSearch = project.titre.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (project.description && project.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesFiliere = selectedFiliere === "Tous" || project.filiere === selectedFiliere;
    const matchesAnnee = selectedAnnee === "Toutes" || (project.annee || "").toString() === selectedAnnee;
    const matchesTech = selectedTech === "Toutes" || (project.description && project.description.toLowerCase().includes(selectedTech.toLowerCase()));

    // Theme filter - approximate via description or title
    const matchesTheme = selectedTheme === "Tous" ||
      (project.titre.toLowerCase().includes(selectedTheme.toLowerCase()) ||
        (project.description && project.description.toLowerCase().includes(selectedTheme.toLowerCase())));

    return matchesSearch && matchesFiliere && matchesAnnee && matchesTech && matchesTheme;
  }).sort((a, b) => {
    if (sortBy === "recent") return (b.annee || 0) - (a.annee || 0);
    if (sortBy === "old") return (a.annee || 0) - (b.annee || 0);
    return 0;
  });

  const totalPages = Math.ceil(filteredProjects.length / ITEMS_PER_PAGE);
  const paginatedProjects = filteredProjects.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="min-h-screen">
      {/* Header Section */}
      <section className="hero-gradient py-12">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
            <Link to="/bibliotheque" className="hover:text-primary transition-colors">BTS Marrakech M6</Link>
            <ChevronRight className="w-4 h-4" />
            <span className="text-foreground">Projets</span>
          </div>

          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
              <FolderKanban className="w-7 h-7 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold">Projets de Fin d'Études</h1>
              <p className="text-muted-foreground">{filteredProjects.length} projets disponibles</p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative max-w-xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Rechercher un projet..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 py-5 glass border-border/50"
            />
          </div>
        </div>
      </section>

      {/* Filters Section */}
      <section className="py-6 border-b border-border bg-background/80 backdrop-blur-sm sticky top-16 z-40">
        <div className="container mx-auto px-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Filter className="w-4 h-4" />
              Filtres:
            </div>

            <Select value={selectedFiliere} onValueChange={setSelectedFiliere}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filière" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Tous">Toutes</SelectItem>
                {SPECIALITES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedAnnee} onValueChange={setSelectedAnnee}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Année" />
              </SelectTrigger>
              <SelectContent>
                {annees.map((a) => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedTheme} onValueChange={setSelectedTheme}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Thème" />
              </SelectTrigger>
              <SelectContent>
                {themes.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedTech} onValueChange={setSelectedTech}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Technologie" />
              </SelectTrigger>
              <SelectContent>
                {technologies.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="ml-auto flex items-center gap-2">
              <SortAsc className="w-4 h-4 text-muted-foreground" />
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="Trier par" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Plus récents</SelectItem>
                  <SelectItem value="old">Plus anciens</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </section>

      {/* Projects Grid */}
      <section className="py-8">
        <div className="container mx-auto px-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mb-4"></div>
              <p className="text-center text-muted-foreground">Chargement des projets...</p>
            </div>
          ) : filteredProjects.length === 0 ? (
            <Card className="glass p-12 text-center max-w-2xl mx-auto">
              <FolderKanban className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-xl font-bold mb-2">Aucun projet trouvé</h3>
              <p className="text-muted-foreground text-sm">Essayez de modifier vos filtres ou votre recherche.</p>
            </Card>
          ) : (
            <>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedProjects.map((project, index) => {
                  // Extract technologies from description
                  const techMatch = project.description?.match(/Technologies:\s*(.*)/i);
                  const projectTechs = techMatch ? techMatch[1].split(',').map((t: string) => t.trim()) : [];

                  // Specialty label mapping
                  const specialtyInfo = SPECIALITES.find(s => s.value === project.filiere);
                  const specialtyLabel = specialtyInfo?.label || project.filiere;

                  return (
                    <Link key={project.id} to={`/projet/${project.id}`} className="block h-full group">
                      <Card
                        className="glass card-hover h-full flex flex-col animate-fade-in group border-border/50 hover:border-primary/50 transition-all duration-300 relative p-6"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        {/* Top Row: Specialty Badge & Year */}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <GraduationCap className="w-3.5 h-3.5 text-primary/80" />
                            <Badge variant="secondary" className="bg-primary/5 text-primary hover:bg-primary/10 border-primary/10 font-medium text-xs">
                              {project.filiere || "PFE"}
                            </Badge>
                          </div>
                          <span className="text-xs font-medium text-muted-foreground bg-secondary/50 px-2.5 py-1 rounded-full flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {project.annee}
                          </span>
                        </div>

                        {/* Title Row with Folder Icon */}
                        <div className="flex items-start gap-4 mt-2">
                          <div className="w-10 h-10 rounded-lg bg-white border border-border flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform duration-300 reduce-on-dark:bg-slate-800">
                            <FolderKanban className="w-5 h-5 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <CardTitle className="text-lg font-bold leading-tight mb-1 group-hover:text-primary transition-colors line-clamp-2 min-h-[2.75rem]">
                              {project.titre}
                            </CardTitle>
                            {project.nom_encadrant && (
                              <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1 font-medium">
                                <GraduationCap className="w-3 h-3" />
                                Encadrant: Prof. {project.nom_encadrant}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Description (Split techs if present) */}
                        <div className="mt-4 mb-4 flex-1">
                          <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                            {project.description?.split('Technologies:')[0] || "Aucune description disponible."}
                          </p>
                        </div>

                        {/* Tech Chips */}
                        <div className="mt-auto space-y-4">
                          {projectTechs.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {projectTechs.slice(0, 3).map((tech: string) => (
                                <span key={tech} className="px-2.5 py-1 rounded-md bg-secondary text-[10px] font-medium text-secondary-foreground border border-border/50">
                                  {tech}
                                </span>
                              ))}
                              {projectTechs.length > 3 && (
                                <span className="px-2.5 py-1 rounded-md bg-secondary text-[10px] font-medium text-muted-foreground">
                                  +{projectTechs.length - 3}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant="secondary" className="text-[10px] h-6 font-normal bg-primary/5 text-primary border-primary/10">
                                Projet PFE
                              </Badge>
                              <Badge variant="secondary" className="text-[10px] h-6 font-normal">
                                Temps plein
                              </Badge>
                            </div>
                          )}

                          <Button className="w-full justify-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-300 shadow-sm mt-2">
                            <Eye className="w-4 h-4" />
                            <span className="font-medium">Afficher détails</span>
                          </Button>
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-12 flex items-center justify-center gap-2">
                  <Button
                    variant="outline" size="icon" className="w-9 h-9 rounded-lg border-slate-200"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                    <Button
                      key={page}
                      variant={page === currentPage ? "default" : "ghost"}
                      className={`w-9 h-9 rounded-lg text-sm font-bold ${page === currentPage ? "bg-blue-600 text-white" : "hover:bg-slate-100"}`}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </Button>
                  ))}
                  <Button
                    variant="outline" size="icon" className="w-9 h-9 rounded-lg border-slate-200"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default BibliotequeProjets;
