const express = require("express");
const { eq, desc, inArray, count } = require("drizzle-orm");
const db = require("../db");
const { maison, jeu, tag, jeuTag, likeTag } = require("../db/schema");

const router = express.Router();

router.get("/", async (req, res) => {
    try {
        // 1. Jeux d'actualité : les plus récents
        const actus = await db
            .select({ id: jeu.id, nom: jeu.nom, image: jeu.image, date: jeu.date, maison: maison.nom })
            .from(jeu)
            .leftJoin(maison, eq(jeu.maisonId, maison.id))
            .orderBy(desc(jeu.date))
            .limit(6);

        // 2. Tags favoris : les 3 tags les plus souvent mis en favori
        const tagsFavoris = await db
            .select({ id: tag.id, nom: tag.nom, nbFavoris: count() })
            .from(likeTag)
            .innerJoin(tag, eq(likeTag.tagId, tag.id))
            .where(eq(likeTag.favori, 1))
            .groupBy(tag.id)
            .orderBy(desc(count()))
            .limit(3);

        let jeuxFavoris = [];
        if (tagsFavoris.length > 0) {
            jeuxFavoris = await db
                .selectDistinct({ id: jeu.id, nom: jeu.nom, image: jeu.image, date: jeu.date, maison: maison.nom })
                .from(jeuTag)
                .innerJoin(jeu, eq(jeuTag.jeuId, jeu.id))
                .leftJoin(maison, eq(jeu.maisonId, maison.id))
                .where(inArray(jeuTag.tagId, tagsFavoris.map((t) => t.id)))
                .orderBy(desc(jeu.date))
                .limit(6);
        }

        // 3. Dernière sortie de chaque maison d'édition
        const tous = await db
            .select({
                id: jeu.id, nom: jeu.nom, date: jeu.date,
                maisonId: maison.id, maison: maison.nom, logo: maison.photo,
            })
            .from(jeu)
            .innerJoin(maison, eq(jeu.maisonId, maison.id))
            .orderBy(desc(jeu.date));

        const dejaVues = new Set();
        const sorties = [];
        for (const g of tous) {
            if (!dejaVues.has(g.maisonId)) {
                dejaVues.add(g.maisonId);
                sorties.push(g);
            }
        }

        // 4. Liste des tags disponibles
        const tags = await db
            .select({ id: tag.id, nom: tag.nom })
            .from(tag)
            .orderBy(tag.nom);

        res.render("accueil", { tags, actus, tagsFavoris, jeuxFavoris, sorties: sorties.slice(0, 4) });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

module.exports = { router };   // garde la ligne d'export que tu avais déjà