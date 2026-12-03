const express = require("express"); 
const { eq, and, or, count } = require("drizzle-orm"); 
const db = require("../db"); 
const { utilisateur, likeTag, suitMaison } = require("../db/schema"); 

const router = express.Router();

async function foundUser(element, mdp){
    const Users = await db.select()
        .from(utilisateur)
        .where(
            and(
                eq(utilisateur.mail, element), 
                eq(utilisateur.mdp, mdp)
            )
        );
    return Users.length > 0;
}

// MODIFICATION : On fait un .returning() pour récupérer l'ID créé par la BDD
async function AjouterUser(nom, prenom, pseudo, email, mdp){
    const [newUser] = await db.insert(utilisateur).values({
        nom: nom,
        prenom: prenom,
        pseudo: pseudo,
        email: email,
        mdp: mdp,
        photo: "photo-profil-avatar-homme-illustration-vectorielle_268834-538.avif",
    }).returning();
    
    return newUser; // On retourne l'utilisateur pour avoir son id
}

// Afficher la page de connexion
router.get("/connexion", (req, res) => {
    res.render("users/connexion");
});

// Afficher la page d'inscription
router.get("/inscription", (req, res) => {
    res.render("users/inscription");
});

router.post("/inscription", async (req, res) => {
    try {
        const { nom, prenom, pseudo, email, mdp } = req.body;
        
        // On récupère le nouvel utilisateur avec son ID généré
        const newUser = await AjouterUser(nom, prenom, pseudo, mail, mdp);

// On pose aussi le cookie pour l'inscription
res.cookie("userId", newUser.id, { httpOnly: true });
res.redirect("/");
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

router.post("/connexion", async (req, res) => {
    try {
        const { element, mdp } = req.body;
        const userExists = await foundUser(element, mdp);
        
        if (userExists) {
            const [user] = await db.select()
                .from(utilisateur)
                .where(
                    and(
                        eq(utilisateur.mail, element), // 👈 Bien utiliser .mail ici aussi
                        eq(utilisateur.mdp, mdp)
                    )
                );

            res.cookie("userId", user.id, { httpOnly: true });

            // Une fois le cookie posé, on redirige vers l'accueil (qui laissera passer le middleware)
            res.redirect("/");
        } else {
            res.status(401).render("error", { status: 401, message: "Identifiants incorrects" });
        } 
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

// Route pour afficher les détails d'un utilisateur
router.get("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
            return res.status(404).render("error", { status: 404, message: "Utilisateur introuvable" });
        }

        const [user] = await db.select().from(utilisateur).where(eq(utilisateur.id, id));
        if (!user) {
            return res.status(404).render("error", { status: 404, message: "Utilisateur introuvable" });
        }

        const Like_Tags = await db
            .select()
            .from(likeTag)
            .where(eq(likeTag.userId, id));

        const Abonnement_Maison = await db
            .select({ count: count() })
            .from(suitMaison)
            .where(eq(suitMaison.userId, id));

        res.render("users/detail", { user, Like_Tags, Abonnement_Maison });
    } catch (error) {
        console.error(error);
        res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
    }
});

module.exports = { router };