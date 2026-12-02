// // Route pour la page des jeux
const express = require("express"); // Créer un serveur Express.js
const { eq, avg } = require("drizzle-orm"); // Reprend les notions du code SQL
const db = require("../db"); // Connecte la base de données au site
const { maison, jeu, tag, jeuTag, noteJeu } = require("../db/schema"); // Importe les tables des bases de données

const  router  = express.Router();

// Route pour afficher la liste des jeux
router.get("/", async (req, res) => {
    try {
        const games = await db
            .select({
                id: jeu.id,
                nom: jeu.nom,
                image: jeu.image,
                date: jeu.date,
                description: jeu.description,
                maison: maison.nom,
                note: avg(noteJeu.notation),
            })
            .from(jeu)
            .leftJoin(maison, eq(jeu.maisonId, maison.id))
            .leftJoin(noteJeu, eq(noteJeu.jeuId, jeu.id))
            .groupBy(jeu.id);

            const Tags = await db
            .select({ id: tag.id, nom: tag.nom })
            .from(jeuTag)
            .innerJoin(tag, eq(jeuTag.tagId, tag.id))
            .where(and(eq(jeuTag.jeuId, tag.id), eq(jeuTag.jeuId, jeu.id)));

        console.log("Jeux trouvée : ", games);
        res.render("jeux/liste", { games, Tags }); // Renvoie à la page liste.hbs
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

// Route pour afficher les détails d'un jeu.
router.get("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
            return res.status(404).render("error", { status: 404, message: "Jeu introuvable" });
        }

        const [game] = await db.select().from(jeu).where(eq(jeu.id, id));
        if (!game) {
            return res.status(404).render("error", { status: 404, message: "Jeu introuvable" });
        }

        const [editeur] = await db
            .select({ id: maison.id, nom: maison.nom })
            .from(maison)
            .where(eq(maison.id, game.maisonId));

        const tags = await db
            .select({ id: tag.id, nom: tag.nom })
            .from(jeuTag)
            .innerJoin(tag, eq(jeuTag.tagId, tag.id))
            .where(eq(jeuTag.jeuId, id));

        res.render("jeux/detail", { game, editeur, tags }); // Renvoie à la page detail.hbs
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

module.exports = { router }; // Renvoie un objet