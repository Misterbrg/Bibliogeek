const express = require("express");
const { eq, desc, inArray, count } = require("drizzle-orm");
const db = require("../db");
const { maison, jeu, tag, jeuTag, likeTag } = require("../db/schema");
const { alpha, erreurServeur } = require("./outils");

const router = express.Router();

// Page d'accueil
router.get("/", async (req, res) => {
    try {
        // 0. Jeux mis en avant ("À la une"), par ordre alphabétique (F13)
        const aLaUne = await db
            .select({ id: jeu.id, nom: jeu.nom, image: jeu.image, maisonId: maison.id, maison: maison.nom })
            .from(jeu)
            .leftJoin(maison, eq(jeu.maisonId, maison.id))
            .where(eq(jeu.misEnAvant, 1))
            .orderBy(alpha(jeu.nom));

        // 1. Jeux d'actualité : les 6 jeux les plus récents
        const actus = await db
            .select({ id: jeu.id, nom: jeu.nom, image: jeu.image, date: jeu.date, maisonId: maison.id, maison: maison.nom })
            .from(jeu)
            .leftJoin(maison, eq(jeu.maisonId, maison.id))
            .orderBy(desc(jeu.date))
            .limit(6);

        // 2. Tags favoris : les 3 tags les plus souvent mis en favori (favori = 1)
        const tagsFavoris = await db
            .select({ id: tag.id, nom: tag.nom })
            .from(likeTag)
            .innerJoin(tag, eq(likeTag.tagId, tag.id))
            .where(eq(likeTag.favori, 1))
            .groupBy(tag.id)
            .orderBy(desc(count()), alpha(tag.nom)); // le tag le plus aimé en premier, puis alphabétique

        // 3. Jeux qui possèdent un de ces tags favoris
        let jeuxFavoris = [];
        const top3 = tagsFavoris.slice(0, 3);

        // On ne cherche que s'il y a au moins un tag favori
        if (top3.length > 0) {
            // On récupère seulement les identifiants des tags favoris
            const idsTags = [];
            for (const t of top3) {
                idsTags.push(t.id);
            }

            jeuxFavoris = await db
                .selectDistinct({ id: jeu.id, nom: jeu.nom, image: jeu.image, date: jeu.date, maisonId: maison.id, maison: maison.nom })
                .from(jeuTag)
                .innerJoin(jeu, eq(jeuTag.jeuId, jeu.id))
                .leftJoin(maison, eq(jeu.maisonId, maison.id))
                .where(inArray(jeuTag.tagId, idsTags))
                .orderBy(desc(jeu.date))
                .limit(6);
        }

        // 4. Dernière sortie de chaque maison d'édition
        // On récupère tous les jeux, du plus récent au plus ancien
        const tousLesJeux = await db
            .select({
                id: jeu.id,
                nom: jeu.nom,
                date: jeu.date,
                maisonId: maison.id,
                maison: maison.nom,
                logo: maison.photo,
            })
            .from(jeu)
            .innerJoin(maison, eq(jeu.maisonId, maison.id))
            .orderBy(desc(jeu.date));

        // On garde le premier jeu rencontré pour chaque maison (donc son plus récent)
        const maisonsVues = [];
        const sorties = [];
        for (const j of tousLesJeux) {
            if (!maisonsVues.includes(j.maisonId)) {
                maisonsVues.push(j.maisonId);
                sorties.push(j);
            }
        }

        // 5. Liste de tous les tags, par ordre alphabétique
        const tags = await db
            .select({ id: tag.id, nom: tag.nom })
            .from(tag)
            .orderBy(alpha(tag.nom));

        // On envoie tout à la vue accueil.hbs (on affiche seulement 4 sorties)
        res.render("accueil", {
            tags,
            aLaUne,
            actus,
            tagsFavoris: top3,
            jeuxFavoris,
            sorties: sorties.slice(0, 4),
        });
    } catch (error) {
        erreurServeur(res, error);
    }
});

module.exports = { router };
