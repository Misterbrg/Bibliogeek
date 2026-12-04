const express = require("express");
const bcrypt = require("bcryptjs"); // sert à hacher et vérifier les mots de passe
const { eq } = require("drizzle-orm");
const db = require("../db");
const { utilisateur } = require("../db/schema");

const router = express.Router();

// ---------- Inscription ----------

// Affiche le formulaire d'inscription
router.get("/inscription", (req, res) => {
    res.render("auth/inscription");
});

// Reçoit le formulaire d'inscription
router.post("/inscription", async (req, res) => {
    try {
        // Données saisies dans le formulaire
        const { nom, prenom, pseudo, mail, mdp } = req.body;

        // On vérifie que le pseudo n'est pas déjà utilisé
        const [existant] = await db
            .select()
            .from(utilisateur)
            .where(eq(utilisateur.pseudo, pseudo));

        if (existant) {
            return res.render("auth/inscription", { erreur: "Ce pseudo est déjà pris." });
        }

        // On hache le mot de passe : on ne stocke jamais le mot de passe en clair
        const mdpHache = await bcrypt.hash(mdp, 10);

        // On crée l'utilisateur avec l'image de profil par défaut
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

// Affiche le formulaire de connexion
router.get("/connexion", (req, res) => {
    res.render("auth/connexion");
});

// Reçoit le formulaire de connexion
router.post("/connexion", async (req, res) => {
    try {
        const { pseudo, mdp } = req.body;

        // On cherche l'utilisateur avec ce pseudo
        const [u] = await db
            .select()
            .from(utilisateur)
            .where(eq(utilisateur.pseudo, pseudo));

        // Pseudo inconnu
        if (!u) {
            return res.render("auth/connexion", { erreur: "Pseudo ou mot de passe incorrect." });
        }

        // On compare le mot de passe saisi avec le mot de passe haché en base
        const mdpValide = await bcrypt.compare(mdp, u.mdp);
        if (!mdpValide) {
            return res.render("auth/connexion", { erreur: "Pseudo ou mot de passe incorrect." });
        }

        // Tout est bon : on garde l'utilisateur en session (pas le mot de passe)
        req.session.user = { id: u.id, pseudo: u.pseudo, image: u.image };
        res.redirect("/");
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

// ---------- Déconnexion ----------

// Supprime la session puis retourne à l'accueil
router.post("/deconnexion", (req, res) => {
    req.session.destroy(() => {
        res.redirect("/");
    });
});

// ---------- Profil ----------

// Affiche les informations de l'utilisateur connecté
router.get("/profil", async (req, res) => {
    try {
        // Pas connecté : on renvoie vers la page de connexion
        if (!req.session.user) {
            return res.redirect("/connexion");
        }

        // On relit l'utilisateur en base grâce à l'id gardé en session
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