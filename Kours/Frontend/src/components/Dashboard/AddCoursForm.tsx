import { useRef, useState } from "react";
import { ArrowLeft, Upload, FileText, X } from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
const CURRENT_USER_ID = 1;

function formatFileSize(bytes: number): string {
    if (!bytes) return "0 Ko";
    const mo = bytes / (1024 * 1024);
    if (mo >= 1) return `${mo.toFixed(1)} Mo`;
    return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
}

export default function AddCoursForm({
    setAddcoursDisplay,
}: {
    setAddcoursDisplay: React.Dispatch<React.SetStateAction<boolean>>;
}) {
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [domaineId, setDomaineId] = useState("1");
    const [niveau, setNiveau] = useState("");
    const [etablissementId, setEtablissementId] = useState("1");
    const [typeDocument, setTypeDocument] = useState("cours_complet");
    const [enseignant, setEnseignant] = useState("");
    const [anneeUniversitaire, setAnneeUniversitaire] = useState("2025-2026");
    const [visibilite, setVisibilite] = useState<"public" | "prive">("public");
    const [engagement, setEngagement] = useState(false);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleFileChange = (file: File | null | undefined) => {
        if (!file) return;
        const isPdf =
            file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
        if (!isPdf) {
            setError("Seuls les fichiers PDF sont autorisés.");
            return;
        }
        setError(null);
        setSelectedFile(file);
        if (!title.trim()) {
            const cleanName = file.name.replace(/\.pdf$/i, "").replace(/[-_]+/g, " ");
            setTitle(cleanName);
        }
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const droppedFile = e.dataTransfer.files?.[0];
        handleFileChange(droppedFile);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!selectedFile) {
            setError("Un fichier PDF est obligatoire.");
            return;
        }
        if (!title.trim()) {
            setError("Le titre est obligatoire.");
            return;
        }
        if (!/^\d+$/.test(domaineId.trim()) || Number(domaineId) <= 0) {
            setError("Le domaine sélectionné est invalide (identifiant numérique positif requis).");
            return;
        }
        if (!niveau.trim()) {
            setError("Le niveau est obligatoire.");
            return;
        }
        if (!/^\d+$/.test(etablissementId.trim()) || Number(etablissementId) <= 0) {
            setError("L'établissement sélectionné est invalide (identifiant numérique positif requis).");
            return;
        }
        if (!/^\d{4}-\d{4}$/.test(anneeUniversitaire.trim())) {
            setError("L'année universitaire doit respecter le format 2025-2026.");
            return;
        }
        if (!engagement) {
            setError("Vous devez accepter l'engagement sur l'honneur.");
            return;
        }

        setSubmitting(true);
        try {
            const formData = new FormData();
            formData.append("fichier", selectedFile);
            formData.append("titre", title.trim());
            formData.append("description", description.trim());
            formData.append("domaine_id", domaineId.trim());
            formData.append("niveau", niveau.trim());
            formData.append("etablissement_id", etablissementId.trim());
            formData.append("type_document", typeDocument);
            formData.append("enseignant", enseignant.trim());
            formData.append("annee_universitaire", anneeUniversitaire.trim());
            formData.append("visibilite", visibilite);
            formData.append("engagement", engagement ? "true" : "false");
            formData.append("id_utilisateur", String(CURRENT_USER_ID));

            const response = await fetch(`${API_BASE_URL}/courses`, {
                method: "POST",
                body: formData,
            });

            const text = await response.text();
            let json: { success?: boolean; message?: string; errors?: string[] } = {};
            if (text) {
                try {
                    json = JSON.parse(text);
                } catch {
                    throw new Error(`Réponse non-JSON du serveur (${response.status})`);
                }
            }

            if (!response.ok || json.success === false) {
                const detail =
                    Array.isArray(json.errors) && json.errors.length > 0
                        ? ` (${json.errors.join(" / ")})`
                        : "";
                throw new Error((json.message || "Erreur lors de l'envoi du cours.") + detail);
            }

            setAddcoursDisplay(false);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Erreur lors de la publication.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex flex-col overflow-y-auto p-4 sm:p-8 animate-in fade-in duration-200">
            <div className="max-w-4xl mx-auto w-full bg-slate-50 rounded-3xl shadow-2xl p-6 sm:p-10 my-auto space-y-6 relative">
                <button
                    type="button"
                    onClick={() => setAddcoursDisplay(false)}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Retour
                </button>

                <div className="bg-indigo-950 text-white p-6 sm:p-8 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-md">
                    <div className="space-y-2">
                        <h2 className="text-xl sm:text-2xl font-extrabold flex items-center gap-2">
                            Partage un peu, débloque beaucoup !
                        </h2>
                        <p className="text-xs sm:text-sm text-indigo-200 leading-relaxed">
                            Dépose 1 à 2 cours pour débloquer les lectures illimitées.
                            <br />
                            Récolte des likes, cumule des points et profite de récompenses supplémentaires.
                            <br />
                            <span className="italic text-indigo-300">
                                Un petit partage pour toi, un grand coup de pouce pour tous !
                            </span>
                        </p>
                    </div>

                    <div className="bg-indigo-900/80 border border-indigo-800/60 p-4 rounded-2xl w-full md:w-72 shrink-0 space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold text-white">
                            <span>Ta progression</span>
                            <span className="text-amber-400">
                                {selectedFile ? "1 sur 2" : "0 sur 2"}
                            </span>
                        </div>
                        <div className="w-full bg-indigo-950 rounded-full h-2 overflow-hidden">
                            <div
                                className={`bg-amber-400 h-full rounded-full transition-all ${
                                    selectedFile ? "w-1/2" : "w-0"
                                }`}
                            />
                        </div>
                        <p className="text-[10px] text-indigo-300">
                            {selectedFile
                                ? "Fichier prêt pour l'envoi"
                                : "Importe un PDF pour commencer"}
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* ÉTAPE 1 : Ton fichier */}
                    <div className="bg-white rounded-3xl p-6 shadow-xs border border-slate-200/60 space-y-4">
                        <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                                1
                            </span>
                            <h3 className="font-bold text-slate-900 text-sm">Ton fichier</h3>
                        </div>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="application/pdf,.pdf"
                            onChange={(e) => handleFileChange(e.target.files?.[0])}
                            className="hidden"
                        />

                        <div
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={handleDrop}
                            className={`border-2 border-dashed rounded-2xl p-8 text-center space-y-3 transition-colors ${
                                isDragging
                                    ? "border-indigo-500 bg-indigo-50/60"
                                    : "border-indigo-200 bg-indigo-50/20"
                            }`}
                        >
                            <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
                                <Upload className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-xs font-bold text-slate-800">Glisse ton PDF ici</p>
                                <p className="text-[11px] text-slate-400">ou</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                                Parcourir mes fichiers
                            </button>
                            <p className="text-[10px] text-slate-400">
                                Format PDF uniquement (10 Mo max)
                            </p>
                        </div>

                        {selectedFile && (
                            <>
                                <div className="flex items-center justify-between p-3 bg-emerald-50/40 border border-emerald-100 rounded-2xl">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                                            <FileText className="w-4 h-4" />
                                        </div>
                                        <div className="truncate">
                                            <p className="text-xs font-bold text-slate-800 truncate">
                                                {selectedFile.name}
                                            </p>
                                            <p className="text-[10px] text-slate-400">
                                                {formatFileSize(selectedFile.size)}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 shrink-0">
                                        <span className="text-xs font-bold text-emerald-600">
                                            Sélectionné
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedFile(null);
                                                if (fileInputRef.current) fileInputRef.current.value = "";
                                            }}
                                            className="text-slate-400 hover:text-slate-600 cursor-pointer"
                                            aria-label="Retirer le fichier"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-1 overflow-hidden">
                                    <div className="bg-emerald-500 h-full w-full rounded-full" />
                                </div>
                            </>
                        )}
                    </div>

                    {/* ÉTAPE 2 : Informations sur le cours */}
                    <div className="bg-white rounded-3xl p-6 shadow-xs border border-slate-200/60 space-y-4">
                        <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                                2
                            </span>
                            <h3 className="font-bold text-slate-900 text-sm">
                                Informations sur le cours
                            </h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                                    Titre
                                </label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Titre du cours"
                                    className="w-full px-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                                    Description
                                </label>
                                <textarea
                                    rows={3}
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Résumé rapide du contenu du document..."
                                    className="w-full px-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                                    Domaine (ID)
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    value={domaineId}
                                    onChange={(e) => setDomaineId(e.target.value)}
                                    placeholder="Ex. 1"
                                    className="w-full px-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                                    Niveau
                                </label>
                                <input
                                    type="text"
                                    value={niveau}
                                    onChange={(e) => setNiveau(e.target.value)}
                                    placeholder="Ex. BUT 2"
                                    className="w-full px-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                                    Établissement (ID)
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    value={etablissementId}
                                    onChange={(e) => setEtablissementId(e.target.value)}
                                    placeholder="Ex. 1"
                                    className="w-full px-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                                    Type de document
                                </label>
                                <select
                                    value={typeDocument}
                                    onChange={(e) => setTypeDocument(e.target.value)}
                                    className="w-full px-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
                                >
                                    <option value="cours_complet">Cours complet</option>
                                    <option value="fiche_revision">Fiche de révision</option>
                                    <option value="resume">Résumé</option>
                                    <option value="sujet">Sujet</option>
                                    <option value="sujet_corrige">Sujet corrigé</option>
                                    <option value="correction">Correction</option>
                                    <option value="autre">Autre</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                                    Enseignant ou auteur
                                </label>
                                <input
                                    type="text"
                                    value={enseignant}
                                    onChange={(e) => setEnseignant(e.target.value)}
                                    placeholder="Nom de l'enseignant ou auteur"
                                    className="w-full px-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                                    Année universitaire
                                </label>
                                <input
                                    type="text"
                                    value={anneeUniversitaire}
                                    onChange={(e) => setAnneeUniversitaire(e.target.value)}
                                    placeholder="Ex. 2025-2026"
                                    className="w-full px-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
                                />
                                <p className="text-[10px] text-slate-400 mt-1">
                                    Obligatoire (format AAAA-AAAA)
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* ÉTAPE 3 : Visibilité et engagement */}
                    <div className="bg-white rounded-3xl p-6 shadow-xs border border-slate-200/60 space-y-4">
                        <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                                3
                            </span>
                            <h3 className="font-bold text-slate-900 text-sm">
                                Visibilité et engagement
                            </h3>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div
                                onClick={() => setVisibilite("public")}
                                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                                    visibilite === "public"
                                        ? "border-indigo-600 bg-indigo-50/20"
                                        : "border-slate-200 bg-white"
                                }`}
                            >
                                <div className="flex items-center gap-2 mb-1">
                                    <input
                                        type="radio"
                                        checked={visibilite === "public"}
                                        readOnly
                                        className="text-indigo-600"
                                    />
                                    <span className="text-xs font-bold text-slate-900">Public</span>
                                </div>
                                <p className="text-[11px] text-slate-500 pl-5">
                                    Visible par tous les étudiants de Kours.
                                </p>
                            </div>

                            <div
                                onClick={() => setVisibilite("prive")}
                                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                                    visibilite === "prive"
                                        ? "border-indigo-600 bg-indigo-50/20"
                                        : "border-slate-200 bg-white"
                                }`}
                            >
                                <div className="flex items-center gap-2 mb-1">
                                    <input
                                        type="radio"
                                        checked={visibilite === "prive"}
                                        readOnly
                                        className="text-indigo-600"
                                    />
                                    <span className="text-xs font-bold text-slate-900">Privé</span>
                                </div>
                                <p className="text-[11px] text-slate-500 pl-5">
                                    Réservé à un groupe clos, accès sur demande.
                                </p>
                            </div>
                        </div>

                        <div className="p-4 bg-amber-50/60 border border-amber-200/60 rounded-2xl text-[11px] text-amber-900 leading-relaxed">
                            <span className="font-bold">Remarque :</span> Ton cours peut être vérifié
                            par l'équipe avant sa mise en ligne. Un document signalé peut être
                            retiré rapidement.
                        </div>

                        <label className="flex items-start gap-3 p-4 bg-amber-50/30 border border-amber-100 rounded-2xl cursor-pointer">
                            <input
                                type="checkbox"
                                checked={engagement}
                                onChange={(e) => setEngagement(e.target.checked)}
                                className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                            />
                            <span className="text-[11px] text-slate-700 leading-relaxed">
                                <strong className="text-slate-900">
                                    Engagement sur l'honneur.
                                </strong>{" "}
                                Je certifie être l'auteur de ce document, avoir l'accord de
                                son auteur ou qu'il est sous licence libre. Je respecte le
                                droit d'auteur.
                            </span>
                        </label>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full py-3.5 bg-amber-400 hover:bg-amber-500 disabled:opacity-60 text-slate-950 font-bold text-xs rounded-2xl shadow-sm transition-all cursor-pointer"
                        >
                            {submitting ? "Publication en cours..." : "Publier le cours"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}