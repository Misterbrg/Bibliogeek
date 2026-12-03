const express = require("express");
const { eq } = require("drizzle-orm");
const db = require("../db");
const { tag, jeuTag, jeu, maison } = require("../db/schema");

const router = express.Router();

// Liste de tous les tags, par ordre alphabétique
router.get("/", async (req, res) => {
    try {
        const tags = await db
            .select({ id: tag.id, nom: tag.nom })
            .from(tag)
            .orderBy(tag.nom);

        res.render("tags/liste", { tags });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

// Détail d'un tag : les jeux qui le possèdent
router.get("/:id", async (req, res) => {
    try {
        // L'id vient de l'adresse (/tags/4) : on le convertit en nombre
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
            return res.status(404).render("error", { status: 404, message: "Tag introuvable" });
        }

        // Le tag lui-même
        const [t] = await db.select().from(tag).where(eq(tag.id, id));
        if (!t) {
            return res.status(404).render("error", { status: 404, message: "Tag introuvable" });
        }

        // Les jeux ayant ce tag (on passe par la table de liaison jeuTag)
        const games = await db
            .select({ id: jeu.id, nom: jeu.nom, image: jeu.image, maison: maison.nom })
            .from(jeuTag)
            .innerJoin(jeu, eq(jeuTag.jeuId, jeu.id))
            .leftJoin(maison, eq(jeu.maisonId, maison.id))
            .where(eq(jeuTag.tagId, id));

        res.render("tags/detail", { tag: t, games });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

module.exports = { router };