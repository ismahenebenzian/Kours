const express = require('express');
const router = express.Router();
const supabase = require('../config/db');

router.get('/users/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Identifiant utilisateur invalide.'
            });
        }

        const { data: user, error: userError } = await supabase
            .from('utilisateurs')
            .select('id_utilisateur, nom, prenom, email, role, domaine_etude, niveau_academique')
            .eq('id_utilisateur', id)
            .maybeSingle();

        if (userError) {
            return res.status(400).json({ success: false, message: userError.message });
        }

        if (!user) {
            return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
        }

        const { data: quota } = await supabase
            .from('quotas_utilisateurs')
            .select('cours_deposes, points_gagnes, acces_illimite')
            .eq('id_utilisateur', id)
            .maybeSingle();

        return res.json({
            success: true,
            data: {
                ...user,
                cours_deposes: quota?.cours_deposes ?? 0,
                points_gagnes: quota?.points_gagnes ?? 0,
                acces_illimite: quota?.acces_illimite ?? false,
                likes_recus: 0
            }
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Erreur serveur.' });
    }
});

module.exports = router;