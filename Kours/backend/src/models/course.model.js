const supabase = require('../config/db');


// Déposer un nouveau cours
async function createCourse(course) {

    const payload = {
        titre: course.titre,
        description: course.description,
        chemin_fichier_pdf: course.chemin_fichier_pdf,
        auteur_enseignant: course.auteur_enseignant,
        annee_academique: course.annee_academique,
        engagement_honneur: course.engagement_honneur,
        type_document: course.type_document,
        statut_publication: course.statut_publication,
        visibilite: course.visibilite,
        id_utilisateur: course.id_utilisateur,
        id_domaine: course.id_domaine,
        id_etablissement: course.id_etablissement || null
    };

    const { data, error } = await supabase
        .from('documents')
        .insert([payload])
        .select('id_document')
        .single();

    if (error) {
        if (error.code === '23503') {
            throw new Error(`Référence invalide en base (clé étrangère) : ${error.message}`);
        }
        throw new Error(error.message);
    }

    return data.id_document;
}


// Récupérer tous les cours enregistrés dans Supabase (sans filtre bloquant)
async function getAllCourses() {

    const { data, error } = await supabase
        .from('documents')
        .select(`
            id_document,
            titre,
            description,
            chemin_fichier_pdf,
            type_document,
            statut_publication,
            auteur_enseignant,
            annee_academique,
            visibilite,
            id_utilisateur,
            id_domaine,
            id_etablissement,
            utilisateurs:id_utilisateur ( nom, prenom ),
            domaines:id_domaine ( nom_domaine ),
            etablissements:id_etablissement ( nom_etablissement )
        `)
        .order('id_document', { ascending: false });

    if (error) {
        console.error('Erreur Supabase getAllCourses:', error);
        throw new Error(error.message);
    }

    console.log('DEBUG getAllCourses raw count:', (data || []).length);

    return (data || []).map((row) => ({
        id_document: row.id_document,
        titre: row.titre,
        description: row.description,
        chemin_fichier_pdf: row.chemin_fichier_pdf,
        type_document: row.type_document,
        statut_publication: row.statut_publication,
        auteur_enseignant: row.auteur_enseignant,
        annee_academique: row.annee_academique,
        visibilite: row.visibilite,
        id_utilisateur: row.id_utilisateur,
        id_domaine: row.id_domaine,
        id_etablissement: row.id_etablissement,
        nom: row.utilisateurs?.nom ?? null,
        prenom: row.utilisateurs?.prenom ?? null,
        nom_domaine: row.domaines?.nom_domaine ?? null,
        nom_etablissement: row.etablissements?.nom_etablissement ?? null
    }));
}


// Récupérer un cours par son ID
async function getCourseById(id) {

    const { data, error } = await supabase
        .from('documents')
        .select(`
            id_document,
            titre,
            description,
            chemin_fichier_pdf,
            auteur_enseignant,
            annee_academique,
            type_document,
            statut_publication,
            visibilite,
            id_utilisateur,
            id_domaine,
            id_etablissement
        `)
        .eq('id_document', id)
        .maybeSingle();

    if (error) {
        throw new Error(error.message);
    }

    return data;
}


module.exports = {
    createCourse,
    getAllCourses,
    getCourseById
};