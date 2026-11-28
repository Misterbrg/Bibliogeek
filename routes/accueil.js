const express = require("express");
const { eq, avg, count, desc } = require("drizzle-orm");
const db = require("../db");
const { jeu, noteJeu, tag, likeTag } = require("../db/schema");

const router = express.Router();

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

        res.render("accueil", { bestGames, popularTags });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

module.exports = router;