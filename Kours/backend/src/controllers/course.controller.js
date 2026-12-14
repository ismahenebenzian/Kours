const courseService = require('../services/course.service');

const {
    deleteFile,
    isPdfFile
} = require('../utils/file.utils');


// Déposer un cours
async function depositCourse(req, res) {

    try {

        // Vérifier la présence du fichier
        if (!req.file) {

            return res.status(400).json({
                success: false,
                message: "Un fichier PDF est obligatoire."
            });
        }

        // Vérifier la signature du PDF
        if (!(await isPdfFile(req.file.path))) {

            await deleteFile(req.file.path);

            return res.status(400).json({
                success: false,
                message: "Le fichier PDF est invalide."
            });
        }

        // Utilisateur authentifié (ou repli sur req.body.id_utilisateur / 1 en dev)
        const bodyUserId = Number(req.body?.id_utilisateur);
        const userId =
            req.user?.id_utilisateur ??
            (Number.isInteger(bodyUserId) && bodyUserId > 0 ? bodyUserId : null) ??
            (process.env.NODE_ENV === 'development' ? 1 : null);

        if (!userId) {

            await deleteFile(req.file.path);

            return res.status(401).json({
                success: false,
                message: "Vous devez être connecté."
            });
        }

        // Enregistrer le cours
        const courseId = await courseService.depositCourse(
            req.body,
            req.file,
            userId
        );

        return res.status(201).json({
            success: true,
            message: "Cours déposé avec succès.",
            id_document: courseId
        });

    } catch (error) {

        await deleteFile(req.file?.path);

        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Erreur lors du dépôt du cours."
        });
    }
}


// Récupérer tous les cours
async function getAllCourses(req, res) {

    try {

        const courses = await courseService.getAllCourses();

        return res.status(200).json({
            success: true,
            total: courses.length,
            data: courses
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Erreur lors de la récupération des cours."
        });
    }
}


// Récupérer un cours par son ID
async function getCourseById(req, res) {

    try {

        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {

            return res.status(400).json({
                success: false,
                message: "Identifiant invalide."
            });
        }

        const course = await courseService.getCourseById(id);

        if (!course) {

            return res.status(404).json({
                success: false,
                message: "Cours introuvable."
            });
        }

        return res.status(200).json({
            success: true,
            data: course
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Erreur lors de la récupération du cours."
        });
    }
}


module.exports = {
    depositCourse,
    getAllCourses,
    getCourseById
};