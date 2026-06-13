import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField } from "./FormField";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { SPECIALITES } from "@/lib/constants";
import { GraduationCap, Loader2 } from "lucide-react";

interface Encadrant {
    id: number;
    nom: string;
    email: string;
    specialite: string;
}

export const ProjectForm = ({ onSuccess }: { onSuccess: () => void }) => {
    const [formData, setFormData] = useState({
        titre: "",
        description: "",
        filiere: "",
        annee: new Date().getFullYear().toString(),
        id_encadrant: "",
    });
    const [loading, setLoading] = useState(false);
    const [encadrants, setEncadrants] = useState<Encadrant[]>([]);
    const [loadingEncadrants, setLoadingEncadrants] = useState(false);

    // Fetch encadrants when specialite changes
    useEffect(() => {
        if (!formData.filiere) {
            setEncadrants([]);
            setFormData(prev => ({ ...prev, id_encadrant: "" }));
            return;
        }

        setLoadingEncadrants(true);
        setFormData(prev => ({ ...prev, id_encadrant: "" }));

        api.fetch<Encadrant[]>(`/encadrants/${formData.filiere}`)
            .then(data => {
                setEncadrants(Array.isArray(data) ? data : []);
            })
            .catch(() => {
                setEncadrants([]);
                toast.error("Impossible de charger les encadrants.");
            })
            .finally(() => setLoadingEncadrants(false));
    }, [formData.filiere]);

    const handleChange = (e: any) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleEncadrantChange = (value: string) => {
        setFormData(prev => ({ ...prev, id_encadrant: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.id_encadrant) {
            toast.error("Veuillez sélectionner un encadrant.");
            return;
        }
        setLoading(true);
        try {
            await api.fetch('/projets', {
                method: 'POST',
                body: {
                    ...formData,
                    id_encadrant: parseInt(formData.id_encadrant),
                }
            });
            toast.success("Projet créé avec succès !");
            onSuccess();
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    const encadrantOptions = [
        { value: "", label: loadingEncadrants ? "⏳ Chargement..." : "Sélectionner un encadrant" },
        ...encadrants.map(enc => ({
            value: enc.id.toString(),
            label: `Prof. ${enc.nom}`
        }))
    ];

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Titre du projet" name="titre" value={formData.titre} onChange={handleChange} required />
            <FormField label="Description" name="description" value={formData.description} onChange={handleChange} required isTextArea />

            <FormField
                label="Année"
                name="annee"
                type="number"
                value={formData.annee}
                onChange={handleChange}
                required
            />

            <FormField
                label="Spécialité"
                name="filiere"
                value={formData.filiere}
                onChange={handleChange}
                type="select"
                options={[{ value: "", label: "Sélectionner une spécialité" }, ...SPECIALITES]}
                required
            />

            {/* Dynamic Encadrant Select */}
            <div className={`transition-all duration-500 ease-in-out overflow-hidden ${formData.filiere ? 'max-h-40 opacity-100 mt-4' : 'max-h-0 opacity-0 m-0'}`}>
                <div className="space-y-2 p-4 rounded-xl border bg-slate-50 dark:bg-slate-900/50 shadow-sm">
                    <div className="flex items-center gap-2 mb-1">
                        {loadingEncadrants ? (
                            <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                        ) : (
                            <GraduationCap className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                        )}
                        <label htmlFor="id_encadrant" className="text-sm font-semibold tracking-tight text-slate-800 dark:text-slate-200">
                            Professeur Encadrant
                        </label>
                    </div>
                    
                    <Select
                        value={formData.id_encadrant}
                        onValueChange={handleEncadrantChange}
                        disabled={!formData.filiere || loadingEncadrants}
                    >
                        <SelectTrigger id="id_encadrant" className="w-full bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 transition-colors focus:ring-slate-300 dark:focus:ring-slate-700">
                            <SelectValue placeholder={loadingEncadrants ? "Chargement des professeurs..." : "Sélectionner un professeur"} />
                        </SelectTrigger>
                        <SelectContent>
                            {encadrants.map(enc => (
                                <SelectItem key={enc.id.toString()} value={enc.id.toString()} className="cursor-pointer">
                                    Prof. {enc.nom}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    
                    {formData.filiere && !loadingEncadrants && encadrants.length > 0 && (
                        <p className="text-[13px] text-slate-500 dark:text-slate-400 font-medium">
                            {encadrants.length} encadrants experts disponibles pour la spécialité {formData.filiere}.
                        </p>
                    )}
                </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full">
                {loading ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Création...</>
                ) : (
                    'Créer le projet'
                )}
            </Button>
        </form>
    );
};
