const express = require("express");
const bcrypt = require("bcryptjs");
const { eq } = require("drizzle-orm");
const db = require("../db");
const { utilisateur } = require("../db/schema");

const router = express.Router();

// ---------- Inscription ----------
router.get("/inscription", (req, res) => {
    res.render("auth/inscription");
});

router.post("/inscription", async (req, res) => {
    try {
        const { nom, prenom, pseudo, mail, mdp } = req.body;

        const [existant] = await db
            .select()
            .from(utilisateur)
            .where(eq(utilisateur.pseudo, pseudo));

        if (existant) {
            return res.render("auth/inscription", { erreur: "Ce pseudo est déjà pris." });
        }

        const mdpHache = await bcrypt.hash(mdp, 10);

        await db.insert(utilisateur).values({
            nom: nom,
            prenom: prenom,
            pseudo: pseudo,
            mail: mail,
            mdp: mdpHache,
            image: "/Images/pp.png",
        });

        res.redirect("/connexion");
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

// ---------- Connexion ----------
router.get("/connexion", (req, res) => {
    res.render("auth/connexion");
});

router.post("/connexion", async (req, res) => {
    try {
        const { pseudo, mdp } = req.body;

        const [u] = await db
            .select()
            .from(utilisateur)
            .where(eq(utilisateur.pseudo, pseudo));

        if (!u) {
            return res.render("auth/connexion", { erreur: "Pseudo ou mot de passe incorrect." });
        }

        const mdpValide = await bcrypt.compare(mdp, u.mdp);
        if (!mdpValide) {
            return res.render("auth/connexion", { erreur: "Pseudo ou mot de passe incorrect." });
        }

        req.session.user = { id: u.id, pseudo: u.pseudo, image : u.image };
        res.redirect("/");
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

// ---------- Déconnexion ----------
router.post("/deconnexion", (req, res) => {
    req.session.destroy(() => {
        res.redirect("/");
    });
});

// ---------- Profil ----------
router.get("/profil", async (req, res) => {
    try {
        if (!req.session.user) {
            return res.redirect("/connexion");
        }

        const [u] = await db
            .select()
            .from(utilisateur)
            .where(eq(utilisateur.id, req.session.user.id));

        res.render("profil", { profil: u });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

module.exports = { router };