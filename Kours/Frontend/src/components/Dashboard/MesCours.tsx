import { useCallback, useEffect, useMemo, useState } from 'react';
import { Star, Plus } from 'lucide-react';
import type { Course } from '../Types';
import FiltersCard from './FiltersCard';
import StatsCard from './StatsCard';
import CoursCard from './CourCard';
import AddCoursForm from './AddCoursForm';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const CURRENT_USER_ID = 1;

type FilterTab = 'deposes' | 'favoris' | 'quiz' | 'notes';

interface RawCourseRecord {
  id_document?: number | string;
  id?: number | string;
  titre?: string;
  title?: string;
  description?: string;
  type_document?: string;
  type?: string;
  statut_publication?: string;
  visibilite?: string;
  status?: string;
  nom_domaine?: string;
  domain?: string;
  niveau?: string;
  niveau_academique?: string;
  level?: string;
  nom_etablissement?: string;
  university?: string;
  auteur_enseignant?: string;
  prenom?: string;
  nom?: string;
  author?: string;
  annee_academique?: string;
  year?: string;
  note_moyenne?: number | string;
  rating?: number | string;
  nb_likes?: number;
  likes?: number;
  nb_commentaires?: number;
  comments?: number;
  nb_vues?: number;
  views?: number;
  id_utilisateur?: number;
}

function mapApiCourseToUi(item: RawCourseRecord): Course {
  const fullName = [item.prenom, item.nom].filter(Boolean).join(' ').trim();
  const authorLabel =
    item.author ||
    item.auteur_enseignant ||
    (fullName ? fullName : 'Utilisateur');

  const rawType = (item.type || item.type_document || '').toLowerCase();
  const courseType: Course['type'] =
    rawType.includes('fiche') ||
    rawType.includes('note') ||
    rawType.includes('résumé') ||
    rawType.includes('resume')
      ? 'Fiche révision'
      : 'Cours complet';

  const rawStatus = (item.status || item.visibilite || item.statut_publication || '').toLowerCase();
  const courseStatus: Course['status'] =
    rawStatus.includes('priv') ? 'Privé' : 'Publié';

  const parsedRating: Course['rating'] =
    item.rating !== undefined && item.rating !== null && item.rating !== ''
      ? (item.rating as Course['rating'])
      : item.note_moyenne !== undefined && item.note_moyenne !== null && item.note_moyenne !== ''
      ? (item.note_moyenne as Course['rating'])
      : ('—' as Course['rating']);

  return {
    id: String(item.id_document ?? item.id ?? ''),
    title: item.title || item.titre || 'Cours sans titre',
    type: courseType,
    status: courseStatus,
    domain: item.domain || item.nom_domaine || 'Non précisé',
    level: item.level || item.niveau || item.niveau_academique || '—',
    university: item.university || item.nom_etablissement || '—',
    author: authorLabel,
    year: item.year || item.annee_academique || '—',
    rating: parsedRating,
    likes: Number(item.likes ?? item.nb_likes ?? 0),
    comments: Number(item.comments ?? item.nb_commentaires ?? 0),
    adminsCours:
      item.id_utilisateur !== undefined
        ? Number(item.id_utilisateur) === CURRENT_USER_ID
        : true,
  };
}

export default function MesCours() {
  const [activeTab, setActiveTab] = useState<FilterTab>('deposes');
  const filters: FilterTab[] = ['deposes', 'favoris', 'quiz', 'notes'];
  const [addcoursDisplay, setAddcoursDisplay] = useState(false);

  const [courses, setCourses] = useState<Course[]>([]);
  const [totalViews, setTotalViews] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/courses?userId=${CURRENT_USER_ID}`, {
        cache: 'no-store',
      });
      const text = await response.text();

      let json: {
        success?: boolean;
        message?: string;
        data?: RawCourseRecord[] | { courses?: RawCourseRecord[]; totalViews?: number };
      };
      try {
        json = JSON.parse(text);
      } catch {
        throw new Error(`Réponse non-JSON du serveur (${response.status})`);
      }

      if (!response.ok || json.success === false) {
        throw new Error(json.message || 'Erreur lors de la récupération des cours.');
      }

      const rawList = Array.isArray(json.data)
        ? json.data
        : Array.isArray(json.data?.courses)
        ? json.data.courses
        : [];

      const mapped = rawList.map(mapApiCourseToUi).filter((c) => c.id !== '');
      setCourses(mapped);

      if (!Array.isArray(json.data) && typeof json.data?.totalViews === 'number') {
        setTotalViews(json.data.totalViews);
      } else {
        const sumViews = rawList.reduce((acc, row) => acc + Number(row.nb_vues ?? row.views ?? 0), 0);
        setTotalViews(sumViews);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la récupération des cours.');
      setCourses([]);
      setTotalViews(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/courses/${id}`, {
        method: 'DELETE',
      });
      const text = await response.text();
      let json: { success?: boolean; message?: string } = {};
      if (text) {
        try {
          json = JSON.parse(text);
        } catch {
          throw new Error(`Réponse non-JSON du serveur (${response.status})`);
        }
      }

      if (!response.ok || json.success === false) {
        throw new Error(json.message || 'Impossible de supprimer ce cours.');
      }

      setCourses((prevCourses) => prevCourses.filter((course) => course.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la suppression.');
    }
  };

  const filteredCourses = useMemo(() => {
    switch (activeTab) {
      case 'quiz':
        return courses.filter((c) => c.type.toLowerCase().includes('quiz'));
      case 'notes':
        return courses.filter(
          (c) => c.type.toLowerCase().includes('fiche') || c.type.toLowerCase().includes('note')
        );
      case 'favoris':
      case 'deposes':
      default:
        return courses;
    }
  }, [courses, activeTab]);

  const totalLikes = useMemo(
    () => courses.reduce((acc, c) => acc + (Number.isFinite(c.likes) ? c.likes : 0), 0),
    [courses]
  );

  const averageRatingLabel = useMemo(() => {
    const numericRatings = courses
      .map((c) => (typeof c.rating === 'number' ? c.rating : Number(String(c.rating).replace(',', '.'))))
      .filter((n) => Number.isFinite(n) && n > 0);

    if (numericRatings.length === 0) return '—';
    const avg = numericRatings.reduce((acc, n) => acc + n, 0) / numericRatings.length;
    return avg.toFixed(1).replace('.', ',');
  }, [courses]);

  const openCreateForm = () => setAddcoursDisplay(true);

  return (
    <div className="min-h-screen bg-slate-50/50 p-6 sm:p-10">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Mes cours</h1>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold px-6 py-3 rounded-2xl shadow-sm transition-all text-sm cursor-pointer"
          >
            Déposer un cours
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/60 pb-4">
          <FiltersCard
            filters={filters}
            activeFilter={activeTab}
            onFilterChange={setActiveTab}
            getFilterCount={(filter) => {
              switch (filter) {
                case 'deposes':
                  return courses.length;
                case 'favoris':
                  return 0;
                case 'quiz':
                  return courses.filter((c) => c.type.toLowerCase().includes('quiz')).length;
                case 'notes':
                  return courses.filter(
                    (c) => c.type.toLowerCase().includes('fiche') || c.type.toLowerCase().includes('note')
                  ).length;
                default:
                  return 0;
              }
            }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatsCard title="Vues totales" value={String(totalViews)} />

          <StatsCard
            title="Note moyenne"
            value={averageRatingLabel}
            icon={<Star className="w-5 h-5 fill-slate-900 text-slate-900" />}
          />

          <StatsCard title="J'aime reçus" value={String(totalLikes)} />
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Chargement des cours depuis la base de données...</p>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Aucun cours trouvé pour ce filtre dans la base de données.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => (
              <CoursCard
                key={course.id}
                course={course}
                adminsCours={course.adminsCours}
                handleDelete={handleDelete}
              />
            ))}
          </div>
        )}

        <div className="border-2 border-dashed border-indigo-200 bg-indigo-50/30 rounded-3xl p-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={openCreateForm}
              className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 hover:bg-indigo-200 transition-colors cursor-pointer"
              aria-label="Ajouter un nouveau cours"
            >
              <Plus className="w-6 h-6" />
            </button>
            <div>
              <h4 className="font-bold text-slate-900 text-base">Ajouter un nouveau cours</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Dépose 1 à 2 cours pour débloquer les lectures illimitées.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-6 py-3 rounded-2xl shadow-sm transition-all shrink-0 cursor-pointer"
          >
            Déposer maintenant
          </button>
        </div>

        {addcoursDisplay && (
          <AddCoursForm
            setAddcoursDisplay={(open) => {
              setAddcoursDisplay(open);
              if (!open) {
                loadCourses();
              }
            }}
          />
        )}
      </div>
    </div>
  );
}