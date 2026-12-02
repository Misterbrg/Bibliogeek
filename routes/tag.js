const express = require("express");
const { eq, count } = require("drizzle-orm");
const db = require("../db");
const { tag, jeuTag, jeu, maison } = require("../db/schema");

const router = express.Router();

router.get("/", async (req, res) => {
    try {
        const tags = await db
            .select({ id: tag.id, nom: tag.nom, nbJeux: count(jeuTag.jeuId) })
            .from(tag)
            .leftJoin(jeuTag, eq(jeuTag.tagId, tag.id))
            .groupBy(tag.id)
            .orderBy(tag.nom);
        res.render("tags/liste", { tags });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
            return res.status(404).render("error", { status: 404, message: "Tag introuvable" });
        }

        const [t] = await db.select().from(tag).where(eq(tag.id, id));
        if (!t) {
            return res.status(404).render("error", { status: 404, message: "Tag introuvable" });
        }

        const games = await db
            .select({ id: jeu.id, nom: jeu.nom, image: jeu.image, maison: maison.nom })
            .from(jeuTag)
            .innerJoin(jeu, eq(jeuTag.jeuId, jeu.id))
            .leftJoin(maison, eq(jeu.maisonId, maison.id))
            .where(eq(jeuTag.tagId, id));

        res.render("tags/detail", { tag: t, games, nbJeux: games.length });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

module.exports = { router };