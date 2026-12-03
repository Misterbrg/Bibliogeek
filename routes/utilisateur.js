const express = require("express");
const { eq } = require("drizzle-orm");
const db = require("../db");
const { utilisateur, avis, jeu } = require("../db/schema");

const router = express.Router();

// GET /utilisateurs : liste des membres
router.get("/", async (req, res) => {
    const membres = await db.select().from(utilisateur).orderBy(utilisateur.pseudo);
    res.render("utilisateurs/liste", { membres });
});

// GET /utilisateurs/:id : un membre et ses avis (relation 1-N)
router.get("/:id", async (req, res) => {
    const id = Number(req.params.id);
    const [membre] = await db.select().from(utilisateur).where(eq(utilisateur.id, id));
    if (!membre) {
        return res.status(404).render("error", { status: 404, message: "Membre introuvable" });
    }

    // Ses avis, avec le nom du jeu concerné
    const listeAvis = await db
        .select({ note: avis.note, commentaire: avis.commentaire, jeuId: jeu.id, jeuNom: jeu.nom })
        .from(avis)
        .innerJoin(jeu, eq(avis.jeuId, jeu.id))
        .where(eq(avis.userId, id))
        .orderBy(jeu.nom);

    // On n'envoie à la vue que le pseudo et la photo (pas le mail ni le mot de passe)
    res.render("utilisateurs/detail", {
        membre: { pseudo: membre.pseudo, image: membre.image },
        avis: listeAvis,
    });
});

module.exports = { router };
