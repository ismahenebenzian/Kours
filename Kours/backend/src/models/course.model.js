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


// Récupérer tous les cours publics
async function getAllCourses() {

    const { data, error } = await supabase
        .from('documents')
        .select(`
            id_document,
            titre,
            description,
            type_document,
            auteur_enseignant,
            annee_academique,
            visibilite,
            utilisateurs:id_utilisateur!inner ( nom, prenom ),
            domaines!inner ( nom_domaine ),
            etablissements ( nom_etablissement )
        `)
        .eq('statut_publication', 'publie')
        .eq('visibilite', 'public');

    if (error) {
        throw new Error(error.message);
    }

    // Aplatir les relations pour conserver exactement la même structure que le SELECT SQL d'origine
    return (data || []).map((row) => ({
        id_document: row.id_document,
        titre: row.titre,
        description: row.description,
        type_document: row.type_document,
        auteur_enseignant: row.auteur_enseignant,
        annee_academique: row.annee_academique,
        visibilite: row.visibilite,
        nom: row.utilisateurs?.nom ?? null,
        prenom: row.utilisateurs?.prenom ?? null,
        nom_domaine: row.domaines?.nom_domaine ?? null,
        nom_etablissement: row.etablissements?.nom_etablissement ?? null
    }));
}


// Récupérer un cours public par son ID
async function getCourseById(id) {

    const { data, error } = await supabase
        .from('documents')
        .select(`
            id_document,
            titre,
            description,
            auteur_enseignant,
            annee_academique,
            type_document,
            visibilite,
            id_utilisateur,
            id_domaine,
            id_etablissement
        `)
        .eq('id_document', id)
        .eq('statut_publication', 'publie')
        .eq('visibilite', 'public')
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