const express = require('express');
const router = express.Router();
const supabase = require('../config/db');

function generateAccessCode(name) {
    const prefix = name
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 6)
        .padEnd(4, 'X');
    const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${prefix}-${suffix}`;
}

router.get('/spaces', async (req, res) => {
    try {
        const userId = Number(req.query.userId || 1);

        const { data: groups, error: groupsError } = await supabase
            .from('groupes_prives')
            .select('id_groupe, nom_groupe, code_acces, id_createur, date_creation')
            .order('date_creation', { ascending: false });

        if (groupsError) {
            return res.status(400).json({ success: false, message: groupsError.message });
        }

        const { data: memberships, error: memError } = await supabase
            .from('membres_groupe')
            .select('id_groupe, id_utilisateur, role_membre');

        if (memError) {
            return res.status(400).json({ success: false, message: memError.message });
        }

        const { data: groupDocs } = await supabase
            .from('document_groupe')
            .select('id_groupe, id_document');

        const formatted = (groups || []).map((g) => {
            const membersForGroup = (memberships || []).filter((m) => m.id_groupe === g.id_groupe);
            const myMembership = membersForGroup.find((m) => m.id_utilisateur === userId);
            const isAdmin = myMembership?.role_membre === 'admin' || g.id_createur === userId;
            const docsCount = (groupDocs || []).filter((d) => d.id_groupe === g.id_groupe).length;

            return {
                id: String(g.id_groupe),
                title: g.nom_groupe,
                membersCount: membersForGroup.length,
                role: isAdmin ? 'Admin' : 'Membre',
                newCoursesCount: docsCount,
            };
        });

        return res.json({ success: true, data: formatted });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Erreur serveur.' });
    }
});
router.get('/spaces/requests', async (req, res) => {
    try {
        const userId = Number(req.query.userId || 1);

        const { data: adminMemberships, error: adminError } = await supabase
            .from('membres_groupe')
            .select('id_groupe')
            .eq('id_utilisateur', userId)
            .eq('role_membre', 'admin');

        if (adminError) {
            return res.status(400).json({ success: false, message: adminError.message });
        }

        const { data: createdGroups } = await supabase
            .from('groupes_prives')
            .select('id_groupe')
            .eq('id_createur', userId);

        const adminGroupIds = Array.from(
            new Set([
                ...(adminMemberships || []).map((m) => m.id_groupe),
                ...(createdGroups || []).map((g) => g.id_groupe),
            ])
        );

        if (adminGroupIds.length === 0) {
            return res.json({ success: true, data: [] });
        }

        const { data: reqRows, error: reqError } = await supabase
            .from('demandes_acces')
            .select(`
                id_demande,
                id_groupe,
                id_utilisateur,
                statut,
                groupes_prives!inner ( nom_groupe ),
                utilisateurs!inner ( prenom, nom )
            `)
            .in('id_groupe', adminGroupIds)
            .eq('statut', 'en_attente');

        if (reqError) {
            return res.status(400).json({ success: false, message: reqError.message });
        }

        const formatted = (reqRows || []).map((r) => ({
            id: String(r.id_demande),
            userName: [r.utilisateurs?.prenom, r.utilisateurs?.nom].filter(Boolean).join(' ') || 'Utilisateur',
            spaceName: r.groupes_prives?.nom_groupe || 'Espace privé',
        }));

        return res.json({ success: true, data: formatted });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Erreur serveur.' });
    }
});
router.post('/spaces', async (req, res) => {
    try {
        const nomGroupe = req.body.nom_groupe?.trim();
        const idCreateur = Number(req.body.id_createur || 1);

        if (!nomGroupe) {
            return res.status(400).json({ success: false, message: "Le nom de l'espace est requis." });
        }

        const codeAcces = generateAccessCode(nomGroupe);

        const { data: created, error: createError } = await supabase
            .from('groupes_prives')
            .insert([{
                nom_groupe: nomGroupe,
                code_acces: codeAcces,
                id_createur: idCreateur,
            }])
            .select()
            .single();

        if (createError) {
            return res.status(400).json({ success: false, message: createError.message });
        }

        await supabase
            .from('membres_groupe')
            .upsert([{
                id_groupe: created.id_groupe,
                id_utilisateur: idCreateur,
                role_membre: 'admin',
            }]);

        return res.status(201).json({ success: true, data: created });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Erreur serveur.' });
    }
});

router.post('/spaces/join-request', async (req, res) => {
    try {
        const nomGroupe = req.body.nom_groupe?.trim();
        const idUtilisateur = Number(req.body.id_utilisateur || 1);

        if (!nomGroupe) {
            return res.status(400).json({ success: false, message: "Le nom de l'espace est requis." });
        }

        const { data: group, error: groupError } = await supabase
            .from('groupes_prives')
            .select('id_groupe, nom_groupe')
            .ilike('nom_groupe', nomGroupe)
            .maybeSingle();

        if (groupError) {
            return res.status(400).json({ success: false, message: groupError.message });
        }

        if (!group) {
            return res.status(404).json({ success: false, message: 'Espace introuvable.' });
        }

        const { data, error } = await supabase
            .from('demandes_acces')
            .upsert(
                [{
                    id_groupe: group.id_groupe,
                    id_utilisateur: idUtilisateur,
                    statut: 'en_attente',
                    date_reponse: null,
                }],
                { onConflict: 'id_groupe,id_utilisateur' }
            )
            .select()
            .single();

        if (error) {
            return res.status(400).json({ success: false, message: error.message });
        }

        return res.status(201).json({ success: true, data });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Erreur serveur.' });
    }
});


router.post('/spaces/requests/:id/accept', async (req, res) => {
    try {
        const idDemande = Number(req.params.id);

        const { data: requestRow, error: reqError } = await supabase
            .from('demandes_acces')
            .select('id_demande, id_groupe, id_utilisateur')
            .eq('id_demande', idDemande)
            .maybeSingle();

        if (reqError || !requestRow) {
            return res.status(404).json({ success: false, message: 'Demande introuvable.' });
        }

        await supabase
            .from('membres_groupe')
            .upsert([{
                id_groupe: requestRow.id_groupe,
                id_utilisateur: requestRow.id_utilisateur,
                role_membre: 'membre',
            }]);

        const { error: updateError } = await supabase
            .from('demandes_acces')
            .update({ statut: 'acceptee', date_reponse: new Date().toISOString() })
            .eq('id_demande', idDemande);

        if (updateError) {
            return res.status(400).json({ success: false, message: updateError.message });
        }

        return res.json({ success: true, message: 'Demande acceptée.' });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Erreur serveur.' });
    }
});


router.post('/spaces/requests/:id/refuse', async (req, res) => {
    try {
        const idDemande = Number(req.params.id);

        const { error } = await supabase
            .from('demandes_acces')
            .update({ statut: 'refusee', date_reponse: new Date().toISOString() })
            .eq('id_demande', idDemande);

        if (error) {
            return res.status(400).json({ success: false, message: error.message });
        }

        return res.json({ success: true, message: 'Demande refusée.' });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Erreur serveur.' });
    }
});

module.exports = router;