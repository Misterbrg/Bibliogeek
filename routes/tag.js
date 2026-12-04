const express = require("express");
const { eq } = require("drizzle-orm");
const db = require("../db");
const { tag, jeuTag, jeu, maison } = require("../db/schema");

const router = express.Router();

// GET /tags : liste de tous les tags
router.get("/", async (req, res) => {
    const tags = await db.select().from(tag).orderBy(tag.nom);
    res.render("tags/liste", { tags });
});

// GET /tags/:id : un tag et les jeux qui le possèdent (l'autre côté de la relation N-N)
router.get("/:id", async (req, res) => {
    const id = Number(req.params.id);
    const [t] = await db.select().from(tag).where(eq(tag.id, id));
    if (!t) {
        return res.status(404).render("error", { status: 404, message: "Tag introuvable" });
    }

    // Les jeux ayant ce tag (on passe par la table de liaison jeuTag)
    const games = await db
        .select({ id: jeu.id, nom: jeu.nom, image: jeu.image, maisonId: maison.id, maison: maison.nom })
        .from(jeuTag)
        .innerJoin(jeu, eq(jeuTag.jeuId, jeu.id))
        .leftJoin(maison, eq(jeu.maisonId, maison.id))
        .where(eq(jeuTag.tagId, id))
        .orderBy(jeu.nom);

    res.render("tags/detail", { tag: t, games });
});

module.exports = { router };
