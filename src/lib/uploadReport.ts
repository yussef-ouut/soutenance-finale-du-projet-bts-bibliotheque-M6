import { api } from "@/lib/api";

const UPLOAD_URL = "http://localhost/php/juin-version-main/backend/public/api/upload/report";

export async function uploadReportPdf(
    file: File,
    options: {
        id_projet?: string | number;
        id_stage?: string | number;
        titre?: string;
    }
) {
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("file", file);

    const uploadRes = await fetch(UPLOAD_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
    });
    const uploadData = await uploadRes.json();
    if (!uploadRes.ok) {
        throw new Error(uploadData.message || "Erreur lors de l'upload du fichier.");
    }

    await api.fetch("/rapports", {
        method: "POST",
        body: {
            titre: options.titre || file.name.replace(/\.pdf$/i, ""),
            type: options.id_stage ? "stage" : "projet",
            id_projet: options.id_projet ?? null,
            id_stage: options.id_stage ?? null,
            chemin_fichier: uploadData.path,
        },
    });
}

export const REPORTS_FILE_BASE = "http://localhost/php/juin-version-main/backend";

export function getReportFileUrl(chemin?: string | null) {
    if (!chemin) return null;
    return `${REPORTS_FILE_BASE}${chemin.startsWith("/") ? chemin : `/${chemin}`}`;
}
