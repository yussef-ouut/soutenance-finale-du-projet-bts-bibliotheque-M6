/**
 * FICHIER : uploadReport.ts
 * RÔLE : Module utilitaire pour l'upload (dépôt) de rapports PDF
 * BUT : Ce fichier fournit les fonctions nécessaires pour :
 *       1. Envoyer un fichier PDF au backend (upload via FormData/multipart)
 *       2. Créer l'enregistrement du rapport en base de données (via l'API REST)
 *       3. Construire l'URL complète pour télécharger/visualiser un rapport existant
 *       Le processus d'upload se fait en 2 étapes :
 *         Étape 1 : Upload du fichier physique vers le serveur (POST /upload/report)
 *         Étape 2 : Création de la fiche rapport en BDD avec le chemin du fichier (POST /rapports)
 */

// Importation du module API pour l'étape 2 (création en base de données)
import { api } from "@/lib/api";

// URL de l'endpoint d'upload de fichiers sur le backend PHP
const UPLOAD_URL = "http://localhost/php/juin-version-main/backend/public/api/upload/report";

/**
 * Fonction uploadReportPdf : gère le dépôt complet d'un rapport PDF
 * @param file - Le fichier PDF sélectionné par l'utilisateur
 * @param options - Les options du rapport :
 *   - id_projet : l'identifiant du projet associé (optionnel)
 *   - id_stage : l'identifiant du stage associé (optionnel)
 *   - titre : le titre personnalisé du rapport (optionnel, par défaut = nom du fichier)
 */
export async function uploadReportPdf(
    file: File,
    options: {
        id_projet?: string | number;
        id_stage?: string | number;
        titre?: string;
    }
) {
    // Récupération du token JWT depuis le localStorage pour authentifier la requête
    const token = localStorage.getItem("token");
    // Création d'un objet FormData pour l'upload multipart (nécessaire pour envoyer des fichiers)
    const formData = new FormData();
    // Ajout du fichier PDF dans le FormData sous la clé "file"
    formData.append("file", file);

    // ===== ÉTAPE 1 : Upload du fichier physique vers le backend =====
    // Appel HTTP POST vers /upload/report avec le fichier en multipart/form-data
    const uploadRes = await fetch(UPLOAD_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }, // Authentification JWT
        body: formData, // Le navigateur définit automatiquement Content-Type: multipart/form-data
    });
    // Lecture de la réponse JSON du backend (contient le chemin du fichier uploadé)
    const uploadData = await uploadRes.json();
    // Vérification que l'upload a réussi
    if (!uploadRes.ok) {
        throw new Error(uploadData.message || "Erreur lors de l'upload du fichier.");
    }

    // ===== ÉTAPE 2 : Création de la fiche rapport en base de données =====
    // Appel API POST /rapports pour enregistrer les métadonnées du rapport
    await api.fetch("/rapports", {
        method: "POST",
        body: {
            // Titre du rapport : titre personnalisé OU nom du fichier sans l'extension .pdf
            titre: options.titre || file.name.replace(/\.pdf$/i, ""),
            // Type de rapport : "stage" si associé à un stage, sinon "projet"
            type: options.id_stage ? "stage" : "projet",
            // Identifiant du projet associé (null si c'est un rapport de stage)
            id_projet: options.id_projet ?? null,
            // Identifiant du stage associé (null si c'est un rapport de projet)
            id_stage: options.id_stage ?? null,
            // Chemin du fichier sur le serveur, retourné par l'étape 1
            chemin_fichier: uploadData.path,
        },
    });
}

// URL de base du backend pour construire les liens vers les fichiers de rapports
export const REPORTS_FILE_BASE = "http://localhost/php/juin-version-main/backend";

/**
 * Fonction getReportFileUrl : construit l'URL complète pour accéder à un fichier de rapport
 * @param chemin - Le chemin relatif du fichier stocké en base de données (ex: "/uploads/reports/rapport.pdf")
 * @returns L'URL complète pour télécharger le fichier, ou null si aucun chemin n'est fourni
 */
export function getReportFileUrl(chemin?: string | null) {
    // Si aucun chemin n'est fourni, on retourne null
    if (!chemin) return null;
    // Construction de l'URL complète en ajoutant un "/" si le chemin ne commence pas par "/"
    return `${REPORTS_FILE_BASE}${chemin.startsWith("/") ? chemin : `/${chemin}`}`;
}
