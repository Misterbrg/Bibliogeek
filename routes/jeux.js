const express = require("express");
const { eq, avg } = require("drizzle-orm"); // eq = "égal à", avg = moyenne (comme en SQL)
const db = require("../db");
const { maison, jeu, tag, jeuTag, noteJeu } = require("../db/schema");

const router = express.Router();

// Liste de tous les jeux, avec leur maison et leur note moyenne
router.get("/", async (req, res) => {
    try {
        const games = await db
            .select({
                id: jeu.id,
                nom: jeu.nom,
                image: jeu.image,
                maison: maison.nom,
                note: avg(noteJeu.notation), // moyenne des notes du jeu
            })
            .from(jeu)
            .leftJoin(maison, eq(jeu.maisonId, maison.id)) // ajoute le nom de la maison
            .leftJoin(noteJeu, eq(noteJeu.jeuId, jeu.id)) // ajoute les notes (leftJoin : les jeux sans note restent affichés)
            .groupBy(jeu.id); // une ligne par jeu

        res.render("jeux/liste", { games });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

// Détail d'un jeu
router.get("/:id", async (req, res) => {
    try {
        // L'id vient de l'adresse (/jeux/3) : on le convertit en nombre
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
            return res.status(404).render("error", { status: 404, message: "Jeu introuvable" });
        }

        // Le jeu lui-même
        const [game] = await db.select().from(jeu).where(eq(jeu.id, id));
        if (!game) {
            return res.status(404).render("error", { status: 404, message: "Jeu introuvable" });
        }

        // Sa maison d'édition
        const [editeur] = await db
            .select({ id: maison.id, nom: maison.nom })
            .from(maison)
            .where(eq(maison.id, game.maisonId));

        // Ses tags (on passe par la table de liaison jeuTag)
        const tags = await db
            .select({ id: tag.id, nom: tag.nom })
            .from(jeuTag)
            .innerJoin(tag, eq(jeuTag.tagId, tag.id))
            .where(eq(jeuTag.jeuId, id));

        res.render("jeux/detail", { game, editeur, tags });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

module.exports = { router };