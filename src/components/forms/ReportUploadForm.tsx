import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { uploadReportPdf } from "@/lib/uploadReport";
import { toast } from "sonner";
import { Upload } from "lucide-react";

interface ReportUploadFormProps {
    projects: { id: number | string; titre: string }[];
    stages?: { id: number | string; entreprise: string }[];
    onSuccess: () => void;
}

export const ReportUploadForm = ({ projects, stages = [], onSuccess }: ReportUploadFormProps) => {
    const [selectedProject, setSelectedProject] = useState("");
    const [selectedStage, setSelectedStage] = useState("");
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) {
            toast.error("Veuillez sélectionner un fichier PDF.");
            return;
        }
        if (!selectedProject && !selectedStage) {
            toast.error("Veuillez choisir un projet ou un stage.");
            return;
        }

        setLoading(true);
        try {
            await uploadReportPdf(file, {
                id_projet: selectedProject || undefined,
                id_stage: selectedStage || undefined,
            });
            toast.success("Rapport déposé avec succès. En attente de validation.");
            setFile(null);
            setSelectedProject("");
            setSelectedStage("");
            onSuccess();
        } catch (error: any) {
            toast.error(error.message || "Erreur lors du dépôt du rapport.");
        } finally {
            setLoading(false);
        }
    };

    if (projects.length === 0 && stages.length === 0) {
        return (
            <p className="text-sm text-muted-foreground">
                Créez d'abord un projet ou un stage avant de déposer un rapport.
            </p>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {projects.length > 0 && (
                <div>
                    <Label>Projet associé</Label>
                    <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                        value={selectedProject}
                        onChange={(e) => {
                            setSelectedProject(e.target.value);
                            if (e.target.value) setSelectedStage("");
                        }}
                    >
                        <option value="">— Sélectionner un projet —</option>
                        {projects.map((p) => (
                            <option key={p.id} value={p.id}>{p.titre}</option>
                        ))}
                    </select>
                </div>
            )}

            {stages.length > 0 && (
                <div>
                    <Label>Stage associé</Label>
                    <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                        value={selectedStage}
                        onChange={(e) => {
                            setSelectedStage(e.target.value);
                            if (e.target.value) setSelectedProject("");
                        }}
                    >
                        <option value="">— Sélectionner un stage —</option>
                        {stages.map((s) => (
                            <option key={s.id} value={s.id}>{s.entreprise}</option>
                        ))}
                    </select>
                </div>
            )}

            <div>
                <Label>Fichier PDF</Label>
                <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    className="mt-1 flex w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-primary/10 file:text-primary"
                />
            </div>

            <Button type="submit" disabled={loading || !file} className="w-full gap-2">
                {loading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                    <Upload className="w-4 h-4" />
                )}
                {loading ? "Envoi en cours..." : "Déposer le rapport"}
            </Button>
        </form>
    );
};
