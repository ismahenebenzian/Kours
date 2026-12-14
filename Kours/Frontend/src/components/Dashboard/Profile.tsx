import { useEffect, useState } from 'react';
import { fetchUserProfile, type UserProfileData } from '../../services/api';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const CURRENT_USER_ID = 1;

function formatRoleLabel(role?: UserProfileData['role']): string {
  switch (role) {
    case 'administrateur':
      return 'Administrateur';
    case 'contributeur':
      return 'Contributeur';
    case 'etudiant':
      return 'Étudiant';
    case 'visiteur':
      return 'Visiteur';
    default:
      return 'Membre';
  }
}

export default function Profile() {
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [domaineEtude, setDomaineEtude] = useState('');
  const [niveauAcademique, setNiveauAcademique] = useState('');
  const [etablissement, setEtablissement] = useState('');

  const syncFormFromProfile = (data: UserProfileData) => {
    setProfile(data);
    setPrenom(data.prenom || '');
    setNom(data.nom || '');
    setEmail(data.email || '');
    setDomaineEtude(data.domaine_etude || '');
    setNiveauAcademique(data.niveau_academique || '');
    setEtablissement(data.nom_etablissement || '');
  };

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchUserProfile(CURRENT_USER_ID);
        if (!isMounted) return;

        if (!data) {
          setError('Profil introuvable dans la base de données.');
          setProfile(null);
          return;
        }

        syncFormFromProfile(data);
      } catch (err) {
        if (!isMounted) return;
        setError(err instanceof Error ? err.message : 'Erreur lors du chargement du profil.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const response = await fetch(`${API_BASE_URL}/users/${CURRENT_USER_ID}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prenom: prenom.trim(),
          nom: nom.trim(),
          email: email.trim(),
          domaine_etude: domaineEtude.trim() || null,
          niveau_academique: niveauAcademique.trim() || null,
          nom_etablissement: etablissement.trim() || null,
        }),
      });

      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(json.message || 'Impossible de mettre à jour le profil.');
      }

      if (json.data) {
        syncFormFromProfile(json.data);
      }
      setSuccessMessage('Informations enregistrées dans la base de données.');
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] p-8 w-full text-gray-800">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Mon profil</h1>
        <p className="text-sm text-gray-500">Chargement du profil depuis la base de données...</p>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] p-8 w-full text-gray-800">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Mon profil</h1>
        <div className="max-w-5xl rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      </div>
    );
  }

  const displayName =
    [profile?.prenom, profile?.nom].filter(Boolean).join(' ').trim() || 'Utilisateur';

  const subtitleParts = [
    profile?.nom_etablissement,
    profile?.niveau_academique,
    profile?.domaine_etude,
  ].filter(Boolean);

  const coursesCount = profile?.cours_deposes ?? 0;
  const likesCount = profile?.likes_recus ?? 0;
  const pointsCount = profile?.points_gagnes ?? 0;
  const quotaCurrent = Math.min(coursesCount, 3);
  const quotaPercent = profile?.acces_illimite
    ? 100
    : Math.min(100, Math.round((quotaCurrent / 3) * 100));

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-8 w-full text-gray-800">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Mon profil</h1>

      {error && (
        <div className="max-w-5xl mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="max-w-5xl mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {successMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-5xl">
        {/* Carte de gauche : Profil utilisateur */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100/80 flex flex-col items-center text-center">
          <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center text-gray-400 mb-4 overflow-hidden">
            <svg className="w-16 h-16 mt-2" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
            </svg>
          </div>

          <h2 className="font-bold text-gray-900 text-base">{displayName}</h2>
          <p className="text-[11px] text-gray-400 mt-1">
            {subtitleParts.length > 0 ? subtitleParts.join(' - ') : 'Informations académiques non renseignées'}
          </p>

          <span className="inline-block bg-emerald-50 text-emerald-500 text-[11px] font-medium px-3 py-1 rounded-full mt-3">
            {formatRoleLabel(profile?.role)}
          </span>

          <div className="w-full mt-10 text-left">
            <div className="flex justify-between text-xs font-semibold text-gray-800 mb-2">
              <span>Lectures illimitées</span>
              <span className="text-gray-400 font-normal">
                {profile?.acces_illimite ? 'Débloqué' : `${quotaCurrent}/3`}
              </span>
            </div>
            <div className="w-full bg-indigo-50 h-2 rounded-full overflow-hidden">
              <div
                className="bg-indigo-600 h-full rounded-full transition-all"
                style={{ width: `${quotaPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Colonne de droite : Statistiques & Formulaire */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
              <p className="text-[11px] text-gray-400 font-medium">Cours déposés</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{coursesCount}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
              <p className="text-[11px] text-gray-400 font-medium">J'aime reçus</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{likesCount}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
              <p className="text-[11px] text-gray-400 font-medium">Points</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{pointsCount}</p>
            </div>
          </div>

          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100/80"
          >
            <h3 className="text-sm font-bold text-gray-900 mb-5">Mes informations</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-medium text-gray-700 mb-1.5">Prénom</label>
                <input
                  type="text"
                  value={prenom}
                  onChange={(e) => setPrenom(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-xl px-3 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-400/50 transition-all"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gray-700 mb-1.5">Nom</label>
                <input
                  type="text"
                  placeholder="Nom"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-xl px-3 py-2.5 text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-400/50 transition-all"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-gray-700 mb-1.5">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-xl px-3 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-400/50 transition-all"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gray-700 mb-1.5">Domaine d'étude</label>
                <input
                  type="text"
                  value={domaineEtude}
                  onChange={(e) => setDomaineEtude(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-xl px-3 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-400/50 transition-all"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gray-700 mb-1.5">Niveau</label>
                <input
                  type="text"
                  value={niveauAcademique}
                  onChange={(e) => setNiveauAcademique(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-xl px-3 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-400/50 transition-all"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-gray-700 mb-1.5">Etablissement</label>
                <input
                  type="text"
                  value={etablissement}
                  onChange={(e) => setEtablissement(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-xl px-3 py-2.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-400/50 transition-all"
                />
              </div>
            </div>

            <div className="flex items-center justify-between mt-8">
              <button
                type="submit"
                disabled={saving}
                className="bg-[#EEAD2D] hover:bg-[#d99b24] disabled:opacity-60 text-white font-medium text-xs px-6 py-2.5 rounded-xl transition-colors shadow-xs cursor-pointer"
              >
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>

              <button
                type="button"
                className="bg-[#FDF2F2] hover:bg-red-100 text-[#E54D4D] font-medium text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
              >
                Supprimer mon compte
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}