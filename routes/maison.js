const express = require("express");
const { eq, count } = require("drizzle-orm");
const db = require("../db");
const { maison, jeu, suitMaison } = require("../db/schema");

const router = express.Router();

// Liste de toutes les maisons d'édition
router.get("/", async (req, res) => {
    try {
        const maisons = await db.select().from(maison);
        res.render("maison/liste", { maisons });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

// Détail d'une maison d'édition
router.get("/:id", async (req, res) => {
    try {
        // L'id vient de l'adresse (/maisons/2) : on le convertit en nombre
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
            return res.status(404).render("error", { status: 404, message: "Maison introuvable" });
        }

        // La maison elle-même
        const [m] = await db.select().from(maison).where(eq(maison.id, id));
        if (!m) {
            return res.status(404).render("error", { status: 404, message: "Maison introuvable" });
        }

        // Les jeux de cette maison
        const games = await db
            .select({ id: jeu.id, nom: jeu.nom, image: jeu.image })
            .from(jeu)
            .where(eq(jeu.maisonId, id));

        // Le nombre d'abonnés (nombre de lignes dans suitMaison pour cette maison)
        const resultat = await db
            .select({ total: count() })
            .from(suitMaison)
            .where(eq(suitMaison.maisonId, id));
        const nbAbonnes = resultat[0].total;

        res.render("maison/detail", {
            maison: m,
            games: games,
            nbJeux: games.length, // nombre de jeux = taille de la liste
            nbAbonnes: nbAbonnes,
        });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

module.exports = { router };