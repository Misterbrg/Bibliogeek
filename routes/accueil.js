// Route pour la page d'accueil
const express = require("express"); // Créer un serveur Express.js
const { eq, avg, count, desc } = require("drizzle-orm"); // Importe les bases du code SQL
const db = require("../db"); // Récupère la base de donnée
const { jeu, noteJeu, tag, likeTag } = require("../db/schema"); // Récupère le schema de la base de donnée

const  router  = express.Router(); // Implante un router d'express pour faire fonctionner les routes

// Route pour afficher les jeux dans l'actualité.
router.get("/", async (req, res) => {
    try {
        // Meilleurs jeux : classés par note moyenne
        const bestGames = await db
            .select({
                id: jeu.id,
                title: jeu.nom,
                rating: avg(noteJeu.notation),
                reviewCount: count(noteJeu.notation),
            })
            .from(jeu)
            .innerJoin(noteJeu, eq(noteJeu.jeuId, jeu.id))
            .groupBy(jeu.id)
            .orderBy(desc(avg(noteJeu.notation)))
            .limit(6);

        // Tags les plus likés
        const popularTags = await db
            .select({
                id: tag.id,
                name: tag.nom,
                likes: count(likeTag.userId),
            })
            .from(tag)
            .leftJoin(likeTag, eq(likeTag.tagId, tag.id))
            .groupBy(tag.id)
            .orderBy(desc(count(likeTag.userId)))
            .limit(5);

        res.render("accueil", { bestGames, popularTags }); // Renvoie à la page d'accueil.hbs
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

module.exports = { router }; // Renvoie une route