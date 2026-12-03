const express = require("express");
const { eq } = require("drizzle-orm");
const db = require("../db");
const { tag, jeuTag, jeu, maison } = require("../db/schema");
const { alpha, versId, pageIntrouvable, erreurServeur } = require("./outils");

const router = express.Router();

// Liste de tous les tags, par ordre alphabétique
router.get("/", async (req, res) => {
    try {
        const tags = await db
            .select({ id: tag.id, nom: tag.nom })
            .from(tag)
            .orderBy(alpha(tag.nom));

        res.render("tags/liste", { titre: "Tags", tags });
    } catch (error) {
        erreurServeur(res, error);
    }
});

// Détail d'un tag : les jeux qui le possèdent (l'autre côté de la relation N-N)
router.get("/:id", async (req, res) => {
    try {
        const id = versId(req.params.id);
        if (!id) return pageIntrouvable(res, "Tag introuvable");

        // Le tag lui-même
        const [t] = await db.select().from(tag).where(eq(tag.id, id));
        if (!t) return pageIntrouvable(res, "Tag introuvable");

        // Les jeux ayant ce tag (on passe par la table de liaison jeuTag), par ordre alphabétique
        const games = await db
            .select({ id: jeu.id, nom: jeu.nom, image: jeu.image, maisonId: maison.id, maison: maison.nom })
            .from(jeuTag)
            .innerJoin(jeu, eq(jeuTag.jeuId, jeu.id))
            .leftJoin(maison, eq(jeu.maisonId, maison.id))
            .where(eq(jeuTag.tagId, id))
            .orderBy(alpha(jeu.nom));

        res.render("tags/detail", { titre: t.nom, tag: t, games });
    } catch (error) {
        erreurServeur(res, error);
    }
});

module.exports = { router };
