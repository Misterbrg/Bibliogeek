const express = require("express");
const { eq, count } = require("drizzle-orm");
const db = require("../db");
const { maison, jeu, suitMaison } = require("../db/schema");

const router = express.Router();

// Récupère les données du formulaire (création et modification)
function donneesDuFormulaire(body) {
    return {
        nom: body.nom,
        photo: body.photo || null,
        dateCreation: body.dateCreation,
    };
}

// GET /maisons : liste de toutes les maisons d'édition
router.get("/", async (req, res) => {
    const maisons = await db.select().from(maison).orderBy(maison.nom);
    res.render("maison/liste", { maisons });
});

// GET /maisons/nouveau : formulaire de création (déclarée AVANT /:id)
router.get("/nouveau", (req, res) => {
    res.render("maison/nouveau");
});

// POST /maisons : création d'une maison
router.post("/", async (req, res) => {
    const [nouvelleMaison] = await db.insert(maison).values(donneesDuFormulaire(req.body)).returning();
    res.redirect(`/maisons/${nouvelleMaison.id}`);
});

// GET /maisons/:id : détail d'une maison et liste de ses jeux (relation 1-N)
router.get("/:id", async (req, res) => {
    const id = Number(req.params.id);
    const [m] = await db.select().from(maison).where(eq(maison.id, id));
    if (!m) {
        return res.status(404).render("error", { status: 404, message: "Maison introuvable" });
    }

    // Les jeux de cette maison
    const games = await db.select().from(jeu).where(eq(jeu.maisonId, id)).orderBy(jeu.nom);

    // Le nombre d'abonnés (nombre de lignes dans suitMaison pour cette maison)
    const [resultat] = await db.select({ total: count() }).from(suitMaison).where(eq(suitMaison.maisonId, id));

    res.render("maison/detail", {
        maison: m,
        games,
        nbJeux: games.length,
        nbAbonnes: resultat.total,
    });
});

// GET /maisons/:id/modifier : formulaire de modification, pré-rempli
router.get("/:id/modifier", async (req, res) => {
    const id = Number(req.params.id);
    const [m] = await db.select().from(maison).where(eq(maison.id, id));
    if (!m) {
        return res.status(404).render("error", { status: 404, message: "Maison introuvable" });
    }
    res.render("maison/modifier", { maison: m });
});

// POST /maisons/:id : modification d'une maison
router.post("/:id", async (req, res) => {
    const id = Number(req.params.id);
    const [m] = await db.update(maison).set(donneesDuFormulaire(req.body)).where(eq(maison.id, id)).returning();
    if (!m) {
        return res.status(404).render("error", { status: 404, message: "Maison introuvable" });
    }
    res.redirect(`/maisons/${id}`);
});

// POST /maisons/:id/supprimer : suppression d'une maison
router.post("/:id/supprimer", async (req, res) => {
    const id = Number(req.params.id);
    // Les jeux de la maison sont gardés, mais n'ont plus de maison
    await db.update(jeu).set({ maisonId: null }).where(eq(jeu.maisonId, id));
    // Les abonnements à cette maison sont supprimés
    await db.delete(suitMaison).where(eq(suitMaison.maisonId, id));
    await db.delete(maison).where(eq(maison.id, id));
    res.redirect("/maisons");
});

module.exports = { router };
