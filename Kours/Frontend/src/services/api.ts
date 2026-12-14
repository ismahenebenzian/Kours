import type { Course } from '../components/Types'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export interface BackendCourseRow {
  id_document: number;
  titre: string;
  description: string | null;
  type_document: string;
  auteur_enseignant: string | null;
  annee_academique: string | null;
  visibilite: 'public' | 'prive';
  nom?: string | null;
  prenom?: string | null;
  nom_domaine?: string | null;
  nom_etablissement?: string | null;
}

export interface UserProfileData {
  id_utilisateur?: number;
  prenom?: string;
  nom?: string;
  email?: string;
  role?: 'administrateur' | 'contributeur' | 'etudiant' | 'visiteur';
  domaine_etude?: string | null;
  niveau_academique?: string | null;
  nom_etablissement?: string | null;
  cours_deposes?: number;
  likes_recus?: number;
  points_gagnes?: number;
  acces_illimite?: boolean;
}

export function mapBackendCourseToCourse(row: BackendCourseRow): Course {
  const authorFromTeacher = row.auteur_enseignant?.trim();
  const authorFromUser = [row.prenom, row.nom].filter(Boolean).join(' ').trim();

  return {
    id: String(row.id_document),
    title: row.titre,
    type: row.type_document,
    status: row.visibilite === 'prive' ? 'Privé' : 'Publié',
    domain: row.nom_domaine || 'Non renseigné',
    level: '',
    university: row.nom_etablissement || 'Non renseigné',
    author: authorFromTeacher || authorFromUser || 'Auteur inconnu',
    year: row.annee_academique || '',
    rating: '—',
    likes: 0,
    comments: 0,
    adminsCours: true,
  } as Course;
}

export async function fetchCourses(): Promise<Course[]> {
  const response = await fetch(`${API_BASE_URL}/courses`);
  const json = await response.json();

  if (!response.ok || !json.success) {
    throw new Error(json.message || 'Impossible de charger les cours depuis la base.');
  }

  return Array.isArray(json.data) ? json.data.map(mapBackendCourseToCourse) : [];
}

export async function fetchUserProfile(userId = 1): Promise<UserProfileData | null> {
  const response = await fetch(`${API_BASE_URL}/users/${userId}`);
  if (response.status === 404) return null;

  const json = await response.json();
  if (!response.ok || !json.success) {
    throw new Error(json.message || 'Impossible de charger le profil depuis la base.');
  }

  return json.data || null;
}