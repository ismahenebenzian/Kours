import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import PopUp from '../PopUp';
import type { Space, JoinRequest } from '../Types';
import EspacesCard from './EspacesCard';
import Demande from './Demande';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const CURRENT_USER_ID = 1;

async function parseJsonSafe(res: Response) {
    const text = await res.text();
    try {
        return JSON.parse(text);
    } catch {
        throw new Error(`Réponse non-JSON du serveur (${res.status}) : ${text.slice(0, 100)}`);
    }
}

export default function EspacesPrives() {
    const [spaces, setSpaces] = useState<Space[]>([]);
    const [requests, setRequests] = useState<JoinRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isJoinOpen, setIsJoinOpen] = useState(false);
    const [newSpaceTitle, setNewSpaceTitle] = useState('');
    const [joinSpaceTitle, setJoinSpaceTitle] = useState('');

    const loadSpacesAndRequests = async () => {
        setLoading(true);
        setError(null);
        try {
            const [spacesRes, requestsRes] = await Promise.all([
                fetch(`${API_BASE_URL}/spaces?userId=${CURRENT_USER_ID}`),
                fetch(`${API_BASE_URL}/spaces/requests?userId=${CURRENT_USER_ID}`)
            ]);

            const spacesJson = await parseJsonSafe(spacesRes);
            const requestsJson = await parseJsonSafe(requestsRes);

            if (!spacesRes.ok || !spacesJson.success) {
                throw new Error(spacesJson.message || 'Impossible de charger les espaces depuis la base de données.');
            }

            if (!requestsRes.ok || !requestsJson.success) {
                throw new Error(requestsJson.message || 'Impossible de charger les demandes depuis la base de données.');
            }

            setSpaces(Array.isArray(spacesJson.data) ? spacesJson.data : []);
            setRequests(Array.isArray(requestsJson.data) ? requestsJson.data : []);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erreur de chargement');
            setSpaces([]);
            setRequests([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSpacesAndRequests();
    }, []);

    const handleAcceptRequest = async (id: string) => {
        setError(null);
        try {
            const res = await fetch(`${API_BASE_URL}/spaces/requests/${id}/accept`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: CURRENT_USER_ID })
            });
            const json = await parseJsonSafe(res);
            if (!res.ok || !json.success) {
                throw new Error(json.message || "Erreur lors de l'acceptation de la demande.");
            }
            setRequests((prev) => prev.filter((req) => req.id !== id));
            await loadSpacesAndRequests();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erreur action');
        }
    };

    const handleRefuseRequest = async (id: string) => {
        setError(null);
        try {
            const res = await fetch(`${API_BASE_URL}/spaces/requests/${id}/refuse`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: CURRENT_USER_ID })
            });
            const json = await parseJsonSafe(res);
            if (!res.ok || !json.success) {
                throw new Error(json.message || 'Erreur lors du refus de la demande.');
            }
            setRequests((prev) => prev.filter((req) => req.id !== id));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erreur action');
        }
    };

    const submitCreateSpace = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newSpaceTitle.trim()) return;

        setError(null);
        try {
            const res = await fetch(`${API_BASE_URL}/spaces`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nom_groupe: newSpaceTitle.trim(),
                    id_createur: CURRENT_USER_ID
                })
            });
            const json = await parseJsonSafe(res);
            if (!res.ok || !json.success) {
                throw new Error(json.message || "Erreur lors de la création de l'espace.");
            }

            setNewSpaceTitle('');
            setIsCreateOpen(false);
            await loadSpacesAndRequests();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erreur création');
        }
    };

    const submitJoinSpace = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!joinSpaceTitle.trim()) return;

        setError(null);
        try {
            const res = await fetch(`${API_BASE_URL}/spaces/join-request`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nom_groupe: joinSpaceTitle.trim(),
                    id_utilisateur: CURRENT_USER_ID
                })
            });
            const json = await parseJsonSafe(res);
            if (!res.ok || !json.success) {
                throw new Error(json.message || "Erreur lors de l'envoi de la demande.");
            }

            setJoinSpaceTitle('');
            setIsJoinOpen(false);
            await loadSpacesAndRequests();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erreur demande');
        }
    };

    return (
        <div className="min-h-screen bg-slate-50/60 p-6 sm:p-10 font-sans text-slate-900">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                            Espaces privés
                        </h1>
                        <p className="text-slate-500 text-sm mt-1">
                            Partage des cours avec ton groupe de travail.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setIsJoinOpen(true)}
                            className="px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-2xl border border-slate-200 shadow-xs transition-all cursor-pointer"
                        >
                            Rejoindre un espace
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsCreateOpen(true)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-xs rounded-2xl shadow-xs transition-all cursor-pointer"
                        >
                            <Plus className="w-4 h-4 stroke-[3]" />
                            Créer un espace
                        </button>
                    </div>
                </div>

                {loading ? (
                    <p className="text-sm text-slate-500">Chargement des espaces depuis la base de données...</p>
                ) : error ? (
                    <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </div>
                ) : spaces.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                        Aucun espace privé disponible en base pour le moment.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {spaces.map((space) => (
                            <EspacesCard key={space.id} Espace={space} />
                        ))}
                    </div>
                )}

                {requests.length > 0 && (
                    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
                        <h2 className="font-extrabold text-slate-900 text-base">
                            Demandes d'accès ({requests.length})
                        </h2>

                        <div className="space-y-4">
                            {requests.map((req) => (
                                <Demande
                                    key={req.id}
                                    D={req}
                                    handlaAccepte={handleAcceptRequest}
                                    handleRefuse={handleRefuseRequest}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* POPUP : CRÉER UN ESPACE */}
            <PopUp IsOpen={isCreateOpen}>
                <div className="space-y-6 text-left">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-extrabold text-slate-900">Créer un espace privé</h3>
                        <button
                            type="button"
                            onClick={() => setIsCreateOpen(false)}
                            className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <form onSubmit={submitCreateSpace} className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="block text-xs font-bold text-slate-700">Nom de l'espace</label>
                            <input
                                type="text"
                                placeholder="Ex: Groupe TD Info"
                                value={newSpaceTitle}
                                onChange={(e) => setNewSpaceTitle(e.target.value)}
                                className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:border-indigo-600 bg-slate-50/30"
                                autoFocus
                            />
                        </div>

                        <div className="flex items-center gap-3 pt-2">
                            <button
                                type="button"
                                onClick={() => setIsCreateOpen(false)}
                                className="flex-1 py-3 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-2xl border border-slate-200 shadow-xs transition-all cursor-pointer"
                            >
                                Annuler
                            </button>
                            <button
                                type="submit"
                                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-2xl shadow-sm transition-all cursor-pointer"
                            >
                                Créer
                            </button>
                        </div>
                    </form>
                </div>
            </PopUp>

            {/* POPUP : REJOINDRE UN ESPACE */}
            <PopUp IsOpen={isJoinOpen}>
                <div className="space-y-6 text-left">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-extrabold text-slate-900">Rejoindre un espace</h3>
                        <button
                            type="button"
                            onClick={() => setIsJoinOpen(false)}
                            className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <form onSubmit={submitJoinSpace} className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="block text-xs font-bold text-slate-700">Nom de l'espace à rejoindre</label>
                            <input
                                type="text"
                                placeholder="Ex: Révisions partiels"
                                value={joinSpaceTitle}
                                onChange={(e) => setJoinSpaceTitle(e.target.value)}
                                className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:border-indigo-600 bg-slate-50/30"
                                autoFocus
                            />
                        </div>

                        <div className="flex items-center gap-3 pt-2">
                            <button
                                type="button"
                                onClick={() => setIsJoinOpen(false)}
                                className="flex-1 py-3 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-2xl border border-slate-200 shadow-xs transition-all cursor-pointer"
                            >
                                Annuler
                            </button>
                            <button
                                type="submit"
                                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-2xl shadow-sm transition-all cursor-pointer"
                            >
                                Demander l'accès
                            </button>
                        </div>
                    </form>
                </div>
            </PopUp>
        </div>
    );
}