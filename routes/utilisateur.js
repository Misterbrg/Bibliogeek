const express = require("express");
const { eq } = require("drizzle-orm");
const db = require("../db");
const { utilisateur, avis, jeu } = require("../db/schema");
const { alpha, versId, pageIntrouvable, erreurServeur } = require("./outils");

const router = express.Router();

// Liste des membres, par ordre alphabétique de pseudo
router.get("/", async (req, res) => {
    try {
        const membres = await db
            .select({ id: utilisateur.id, pseudo: utilisateur.pseudo, image: utilisateur.image })
            .from(utilisateur)
            .orderBy(alpha(utilisateur.pseudo));

        res.render("utilisateurs/liste", { titre: "Membres", membres });
    } catch (error) {
        erreurServeur(res, error);
    }
});

// Page publique d'un membre + ses avis (F11, relation 1-N utilisateur -> avis)
router.get("/:id", async (req, res) => {
    try {
        const id = versId(req.params.id);
        if (!id) return pageIntrouvable(res, "Membre introuvable");

        // On ne sélectionne pas le mail ni le mot de passe : la page est publique
        const [membre] = await db
            .select({ id: utilisateur.id, pseudo: utilisateur.pseudo, image: utilisateur.image })
            .from(utilisateur)
            .where(eq(utilisateur.id, id));
        if (!membre) return pageIntrouvable(res, "Membre introuvable");

        // Ses avis, avec le jeu concerné, par ordre alphabétique du jeu
        const listeAvis = await db
            .select({
                id: avis.id,
                note: avis.note,
                commentaire: avis.commentaire,
                jeuId: jeu.id,
                jeuNom: jeu.nom,
                jeuImage: jeu.image,
            })
            .from(avis)
            .innerJoin(jeu, eq(avis.jeuId, jeu.id))
            .where(eq(avis.userId, id))
            .orderBy(alpha(jeu.nom));

        res.render("utilisateurs/detail", { titre: membre.pseudo, membre, avis: listeAvis });
    } catch (error) {
        erreurServeur(res, error);
    }
});

module.exports = { router };
