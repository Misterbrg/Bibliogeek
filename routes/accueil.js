const express = require("express");
const db = require("../db");
const { jeu } = require("../db/schema");

const router = express.Router();

router.get("/", async (req, res) => {
    try {
        const games = await db.select().from(jeu).limit(6);
        res.render("accueil", { games });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

module.exports = router;