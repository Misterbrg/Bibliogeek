const express = require("express");
const { eq, count } = require("drizzle-orm");
const db = require("../db");
const { maison, jeu, suitMaison } = require("../db/schema");

const router = express.Router();

router.get("/", async (req, res, next) => {
    try {
        const maisons = await db.select().from(maison);
        res.render("maison/liste", { maisons, titre: "Éditeurs" });
    } catch (error) {
        next(error);
    }
});

router.get("/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const [m] = await db.select().from(maison).where(eq(maison.id, id));

        if (!m) {
            return res.status(404).render("error", { status: 404, message: "Maison introuvable" });
        }

        const jeux = await db
            .select({ id: jeu.id, nom: jeu.nom, image: jeu.image })
            .from(jeu)
            .where(eq(jeu.maisonId, id));

        const [{ total }] = await db
            .select({ total: count() })
            .from(suitMaison)
            .where(eq(suitMaison.maisonId, id));

        res.render("maison/detail", {
            maison: m,
            jeux,
            nbJeux: jeux.length,
            nbAbonnes: total,
            titre: m.nom,
        });
    } catch (error) {
        next(error);
    }
});

module.exports = { router };