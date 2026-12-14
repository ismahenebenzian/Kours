import { useEffect, useState } from 'react';
import type { Course } from '../Types';
import FiltersCard from './FiltersCard';
import CoursCard from './CourCard';
import Pagination from '../Pagination';
import { fetchCourses } from '../../services/api';
type filters = 'Matiere' | 'Niveau' | 'Etablissement' | 'Note minimal ';

export default function ExploreList() {
    const [activeTab, setActiveTab] = useState<filters>('Matiere');
    const [currentPage, setCurrentPage] = useState(1);
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const itemsPerPage = 15;

    useEffect(() => {
        let active = true;
        async function load() {
            setLoading(true);
            setError(null);
            try {
                const data = await fetchCourses();
                if (active) setCourses(data);
            } catch (err) {
                if (active) {
                    setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
                    setCourses([]);
                }
            } finally {
                if (active) setLoading(false);
            }
        }
        load();
        return () => {
            active = false;
        };
    }, []);

    const filterList: filters[] = ['Matiere', 'Niveau', 'Etablissement', 'Note minimal '];

    const uniqueDomains = new Set(courses.map((c) => c.domain).filter(Boolean)).size;
    const uniqueUniversities = new Set(courses.map((c) => c.university).filter(Boolean)).size;

    const totalPages = Math.max(1, Math.ceil(courses.length / itemsPerPage));
    const startIndex = (currentPage - 1) * itemsPerPage;
    const currentCourses = courses.slice(startIndex, startIndex + itemsPerPage);

    return (
        <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/60 pb-4">
                <FiltersCard
                    filters={filterList}
                    activeFilter={activeTab}
                    onFilterChange={(tab) => {
                        setActiveTab(tab as filters);
                        setCurrentPage(1);
                    }}
                    getFilterCount={(filter) => {
                        switch (filter) {
                            case 'Matiere':
                                return uniqueDomains;
                            case 'Niveau':
                                return 0;
                            case 'Etablissement':
                                return uniqueUniversities;
                            case 'Note minimal ':
                                return 0;
                            default:
                                return 0;
                        }
                    }}
                />
            </div>

            {loading ? (
                <p className="text-sm text-slate-500">Chargement des cours depuis la base de données...</p>
            ) : error ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            ) : currentCourses.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    Aucun cours disponible dans la base de données.
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 transition-all duration-300">
                        {currentCourses.map((course) => (
                            <CoursCard key={course.id} course={course} adminsCours={course.adminsCours} />
                        ))}
                    </div>

                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={(page) => {
                            setCurrentPage(page);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                    />
                </>
            )}
        </div>
    );
}