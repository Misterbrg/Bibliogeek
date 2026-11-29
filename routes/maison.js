const express = require("express"); // Créer un serveur Express.js
const { eq } = require("drizzle-orm"); // Reprend les notions du code SQL
const db = require("../db"); // Récupère la base de donnée
const { maison, jeu } = require("../db/schema"); // Importe les tables de la base de donnée

const  router = express.Router();

// Liste des maisons d'édition
router.get("/", async (req, res) => {
    try {
        const maisons = await db.select().from(maison);
        res.render("maison/liste", { maisons });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

// Détail d'une maison d'édition et de ses jeux
router.get("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
            return res.status(404).render("error", { status: 404, message: "Maison d'édition introuvable" });
        }

        const [editeur] = await db.select().from(maison).where(eq(maison.id, id));
        if (!editeur) {
            return res.status(404).render("error", { status: 404, message: "Maison d'édition introuvable" });
        }

        const jeux = await db.select().from(jeu).where(eq(jeu.maisonId, id));

        res.render("maison/detail", { editeur, jeux });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

module.exports = { router };