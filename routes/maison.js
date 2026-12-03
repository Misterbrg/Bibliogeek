const express = require("express");
const { eq, count } = require("drizzle-orm");
const db = require("../db");
const { maison, jeu, suitMaison } = require("../db/schema");
const { alpha, versId, pageIntrouvable, erreurServeur } = require("./outils");

const router = express.Router();

// Lit et vérifie les données envoyées par le formulaire
function lireFormulaire(body) {
    const valeurs = {
        nom: (body.nom || "").trim(),
        photo: (body.photo || "").trim() || null,
        dateCreation: (body.dateCreation || "").trim(),
    };

    let erreur = null;
    if (valeurs.nom === "") erreur = "Le nom de la maison est obligatoire.";
    else if (valeurs.dateCreation === "") erreur = "La date de création est obligatoire.";

    return { valeurs, erreur };
}

// ---------- Liste (F7) ----------

// Liste de toutes les maisons d'édition, par ordre alphabétique
router.get("/", async (req, res) => {
    try {
        const maisons = await db.select().from(maison).orderBy(alpha(maison.nom));
        res.render("maison/liste", { titre: "Maisons d'édition", maisons });
    } catch (error) {
        erreurServeur(res, error);
    }
});

// ---------- Création (F6) ----------
// "/nouveau" est déclaré AVANT "/:id"

router.get("/nouveau", (req, res) => {
    res.render("maison/formulaire", {
        titre: "Ajouter une maison d'édition",
        action: "/maisons",
        retour: "/maisons",
        maison: {},
    });
});

router.post("/", async (req, res) => {
    try {
        const { valeurs, erreur } = lireFormulaire(req.body || {});
        if (erreur) {
            return res.status(400).render("maison/formulaire", {
                titre: "Ajouter une maison d'édition",
                action: "/maisons",
                retour: "/maisons",
                maison: valeurs,
                erreur,
            });
        }

        const [nouvelle] = await db.insert(maison).values(valeurs).returning({ id: maison.id });
        res.redirect(`/maisons/${nouvelle.id}`);
    } catch (error) {
        erreurServeur(res, error);
    }
});

// ---------- Détail (F8) + jeux de la maison (F11, relation 1-N maison -> jeux) ----------

router.get("/:id", async (req, res) => {
    try {
        const id = versId(req.params.id);
        if (!id) return pageIntrouvable(res, "Maison introuvable");

        // La maison elle-même
        const [m] = await db.select().from(maison).where(eq(maison.id, id));
        if (!m) return pageIntrouvable(res, "Maison introuvable");

        // Les jeux de cette maison, par ordre alphabétique
        const games = await db
            .select({ id: jeu.id, nom: jeu.nom, image: jeu.image })
            .from(jeu)
            .where(eq(jeu.maisonId, id))
            .orderBy(alpha(jeu.nom));

        // Le nombre d'abonnés (nombre de lignes dans suitMaison pour cette maison)
        const resultat = await db
            .select({ total: count() })
            .from(suitMaison)
            .where(eq(suitMaison.maisonId, id));
        const nbAbonnes = resultat[0].total;

        res.render("maison/detail", {
            titre: m.nom,
            maison: m,
            games: games,
            nbJeux: games.length, // nombre de jeux = taille de la liste
            nbAbonnes: nbAbonnes,
        });
    } catch (error) {
        erreurServeur(res, error);
    }
});

// ---------- Modification (F9) ----------

router.get("/:id/modifier", async (req, res) => {
    try {
        const id = versId(req.params.id);
        if (!id) return pageIntrouvable(res, "Maison introuvable");

        const [m] = await db.select().from(maison).where(eq(maison.id, id));
        if (!m) return pageIntrouvable(res, "Maison introuvable");

        res.render("maison/formulaire", {
            titre: `Modifier ${m.nom}`,
            action: `/maisons/${id}/modifier`,
            retour: `/maisons/${id}`,
            modification: true,
            maison: m,
        });
    } catch (error) {
        erreurServeur(res, error);
    }
});

router.post("/:id/modifier", async (req, res) => {
    try {
        const id = versId(req.params.id);
        if (!id) return pageIntrouvable(res, "Maison introuvable");

        const [m] = await db.select({ id: maison.id }).from(maison).where(eq(maison.id, id));
        if (!m) return pageIntrouvable(res, "Maison introuvable");

        const { valeurs, erreur } = lireFormulaire(req.body || {});
        if (erreur) {
            return res.status(400).render("maison/formulaire", {
                titre: "Modifier la maison",
                action: `/maisons/${id}/modifier`,
                retour: `/maisons/${id}`,
                modification: true,
                maison: valeurs,
                erreur,
            });
        }

        await db.update(maison).set(valeurs).where(eq(maison.id, id));
        res.redirect(`/maisons/${id}`);
    } catch (error) {
        erreurServeur(res, error);
    }
});

// ---------- Suppression (F10) ----------

router.post("/:id/supprimer", async (req, res) => {
    try {
        const id = versId(req.params.id);
        if (!id) return pageIntrouvable(res, "Maison introuvable");

        // Les jeux de la maison sont gardés, mais n'ont plus de maison
        await db.update(jeu).set({ maisonId: null }).where(eq(jeu.maisonId, id));
        // Les abonnements à cette maison sont supprimés
        await db.delete(suitMaison).where(eq(suitMaison.maisonId, id));
        await db.delete(maison).where(eq(maison.id, id));

        res.redirect("/maisons");
    } catch (error) {
        erreurServeur(res, error);
    }
});

module.exports = { router };
