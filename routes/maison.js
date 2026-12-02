const express = require("express");
const { eq, count } = require("drizzle-orm");
const db = require("../db");
const { maison, jeu, suitMaison, tag, jeuTag } = require("../db/schema");

const router = express.Router();

router.get("/", async (req, res) => {
    try {
        const maisons = await db.select().from(maison);
        res.render("maison/liste", { maisons });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
            return res.status(404).render("error", { status: 404, message: "Maison introuvable" });
        }

        const [m] = await db.select().from(maison).where(eq(maison.id, id));
        if (!m) {
            return res.status(404).render("error", { status: 404, message: "Maison introuvable" });
        }

        const games = await db
            .select({ id: jeu.id, nom: jeu.nom, image: jeu.image })
            .from(jeu)
            .where(eq(jeu.maisonId, id));

        const Tag = await db
        .select({ id: tag.id, nom: tag.nom })
        .from(tag)
        .leftJoin(jeuTag, eq(jeuTag.tagId, tag.id))
        .groupBy(tag.id)
        .orderBy(tag.nom);

        const [{ total }] = await db
            .select({ total: count() })
            .from(suitMaison)
            .where(eq(suitMaison.maisonId, id));

        res.render("maison/detail", {
            maison: m,
            games,
            nbJeux: games.length,
            nbAbonnes: total,
            tags: Tag,
        });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

module.exports = { router };   // même style que jeux.js : adapte à ce que ton index.js importe