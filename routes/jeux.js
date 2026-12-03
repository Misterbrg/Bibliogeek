const express = require("express");
const { eq, avg, inArray } = require("drizzle-orm"); // eq = "égal à", avg = moyenne, inArray = "dans la liste"
const db = require("../db");
const { maison, jeu, tag, jeuTag, avis, utilisateur } = require("../db/schema");
const { alpha, versId, versListeIds, pageIntrouvable, erreurServeur } = require("./outils");

const router = express.Router();

// ---------- Fonctions utiles au formulaire (création ET modification) ----------

// Prépare tout ce dont la vue jeux/formulaire.hbs a besoin :
// les maisons (pour la liste déroulante) et les tags (pour les cases à cocher)
async function donneesFormulaire(valeurs, maisonIdChoisie, tagIdsChoisis) {
    const maisons = await db.select({ id: maison.id, nom: maison.nom }).from(maison).orderBy(alpha(maison.nom));
    const tags = await db.select({ id: tag.id, nom: tag.nom }).from(tag).orderBy(alpha(tag.nom));

    return {
        jeu: valeurs,
        maisons: maisons.map((m) => ({ ...m, selection: m.id === maisonIdChoisie })),
        tags: tags.map((t) => ({ ...t, coche: tagIdsChoisis.includes(t.id) })),
    };
}

// Lit et vérifie les données envoyées par le formulaire
async function lireFormulaire(body) {
    const valeurs = {
        nom: (body.nom || "").trim(),
        image: (body.image || "").trim() || null,
        date: (body.date || "").trim() || null,
        description: (body.description || "").trim() || null,
        misEnAvant: body.misEnAvant ? 1 : 0,
    };

    // La maison choisie doit exister (sinon : pas de maison)
    let maisonId = versId(body.maisonId);
    if (maisonId) {
        const [m] = await db.select({ id: maison.id }).from(maison).where(eq(maison.id, maisonId));
        if (!m) maisonId = null;
    }

    // On ne garde que les tags qui existent vraiment
    let tagIds = versListeIds(body.tags);
    if (tagIds.length > 0) {
        const existants = await db.select({ id: tag.id }).from(tag).where(inArray(tag.id, tagIds));
        tagIds = existants.map((t) => t.id);
    }

    const erreur = valeurs.nom === "" ? "Le nom du jeu est obligatoire." : null;
    return { valeurs, maisonId, tagIds, erreur };
}

// Remplace les tags d'un jeu par ceux cochés (relation N-N : ajout ET retrait)
async function enregistrerTags(jeuId, tagIds) {
    await db.delete(jeuTag).where(eq(jeuTag.jeuId, jeuId));
    for (const tagId of tagIds) {
        await db.insert(jeuTag).values({ jeuId, tagId });
    }
}

// ---------- Liste (F2) ----------

// Liste de tous les jeux, avec leur maison et leur note moyenne, par ordre alphabétique
router.get("/", async (req, res) => {
    try {
        const games = await db
            .select({
                id: jeu.id,
                nom: jeu.nom,
                image: jeu.image,
                maisonId: maison.id,
                maison: maison.nom,
                note: avg(avis.note), // moyenne des notes du jeu
            })
            .from(jeu)
            .leftJoin(maison, eq(jeu.maisonId, maison.id)) // ajoute le nom de la maison
            .leftJoin(avis, eq(avis.jeuId, jeu.id)) // leftJoin : les jeux sans avis restent affichés
            .groupBy(jeu.id) // une ligne par jeu
            .orderBy(alpha(jeu.nom));

        res.render("jeux/liste", { titre: "Jeux", games });
    } catch (error) {
        erreurServeur(res, error);
    }
});

// ---------- Création (F1) ----------
// Attention : "/nouveau" doit être déclaré AVANT "/:id", sinon "nouveau" serait pris pour un id

router.get("/nouveau", async (req, res) => {
    try {
        const donnees = await donneesFormulaire({}, null, []);
        res.render("jeux/formulaire", { titre: "Ajouter un jeu", action: "/jeux", retour: "/jeux", ...donnees });
    } catch (error) {
        erreurServeur(res, error);
    }
});

router.post("/", async (req, res) => {
    try {
        const { valeurs, maisonId, tagIds, erreur } = await lireFormulaire(req.body || {});

        // Formulaire incomplet : on le réaffiche avec ce qui a déjà été saisi
        if (erreur) {
            const donnees = await donneesFormulaire(valeurs, maisonId, tagIds);
            return res.status(400).render("jeux/formulaire", {
                titre: "Ajouter un jeu", action: "/jeux", retour: "/jeux", erreur, ...donnees,
            });
        }

        const [nouveau] = await db
            .insert(jeu)
            .values({ ...valeurs, maisonId })
            .returning({ id: jeu.id });
        await enregistrerTags(nouveau.id, tagIds);

        res.redirect(`/jeux/${nouveau.id}`);
    } catch (error) {
        erreurServeur(res, error);
    }
});

// ---------- Détail (F3) ----------

router.get("/:id", async (req, res) => {
    try {
        const id = versId(req.params.id);
        if (!id) return pageIntrouvable(res, "Jeu introuvable");

        // Le jeu lui-même
        const [game] = await db.select().from(jeu).where(eq(jeu.id, id));
        if (!game) return pageIntrouvable(res, "Jeu introuvable");

        // Sa maison d'édition (peut ne pas exister)
        let editeur = null;
        if (game.maisonId) {
            [editeur] = await db
                .select({ id: maison.id, nom: maison.nom })
                .from(maison)
                .where(eq(maison.id, game.maisonId));
        }

        // Ses tags (on passe par la table de liaison jeuTag), par ordre alphabétique
        const tags = await db
            .select({ id: tag.id, nom: tag.nom })
            .from(jeuTag)
            .innerJoin(tag, eq(jeuTag.tagId, tag.id))
            .where(eq(jeuTag.jeuId, id))
            .orderBy(alpha(tag.nom));

        // Ses avis (relation 1-N jeu -> avis), avec l'utilisateur qui les a écrits, triés par pseudo
        const listeAvis = await db
            .select({
                id: avis.id,
                note: avis.note,
                commentaire: avis.commentaire,
                userId: utilisateur.id,
                pseudo: utilisateur.pseudo,
            })
            .from(avis)
            .innerJoin(utilisateur, eq(avis.userId, utilisateur.id))
            .where(eq(avis.jeuId, id))
            .orderBy(alpha(utilisateur.pseudo));

        // Moyenne des notes
        let moyenne = null;
        if (listeAvis.length > 0) {
            moyenne = listeAvis.reduce((somme, a) => somme + a.note, 0) / listeAvis.length;
        }

        res.render("jeux/detail", { titre: game.nom, game, editeur, tags, avis: listeAvis, moyenne });
    } catch (error) {
        erreurServeur(res, error);
    }
});

// ---------- Modification (F4 et F12) ----------

router.get("/:id/modifier", async (req, res) => {
    try {
        const id = versId(req.params.id);
        if (!id) return pageIntrouvable(res, "Jeu introuvable");

        const [game] = await db.select().from(jeu).where(eq(jeu.id, id));
        if (!game) return pageIntrouvable(res, "Jeu introuvable");

        // Les tags actuels du jeu seront cochés dans le formulaire
        const liens = await db.select({ tagId: jeuTag.tagId }).from(jeuTag).where(eq(jeuTag.jeuId, id));
        const donnees = await donneesFormulaire(game, game.maisonId, liens.map((l) => l.tagId));

        res.render("jeux/formulaire", {
            titre: `Modifier ${game.nom}`,
            action: `/jeux/${id}/modifier`,
            retour: `/jeux/${id}`,
            modification: true,
            ...donnees,
        });
    } catch (error) {
        erreurServeur(res, error);
    }
});

router.post("/:id/modifier", async (req, res) => {
    try {
        const id = versId(req.params.id);
        if (!id) return pageIntrouvable(res, "Jeu introuvable");

        const [game] = await db.select({ id: jeu.id }).from(jeu).where(eq(jeu.id, id));
        if (!game) return pageIntrouvable(res, "Jeu introuvable");

        const { valeurs, maisonId, tagIds, erreur } = await lireFormulaire(req.body || {});
        if (erreur) {
            const donnees = await donneesFormulaire(valeurs, maisonId, tagIds);
            return res.status(400).render("jeux/formulaire", {
                titre: "Modifier le jeu",
                action: `/jeux/${id}/modifier`,
                retour: `/jeux/${id}`,
                modification: true,
                erreur,
                ...donnees,
            });
        }

        await db.update(jeu).set({ ...valeurs, maisonId }).where(eq(jeu.id, id));
        await enregistrerTags(id, tagIds);

        res.redirect(`/jeux/${id}`);
    } catch (error) {
        erreurServeur(res, error);
    }
});

// ---------- Mise en avant (F14) ----------

// Inverse la mise en avant : 0 -> 1 ou 1 -> 0
router.post("/:id/mise-en-avant", async (req, res) => {
    try {
        const id = versId(req.params.id);
        if (!id) return pageIntrouvable(res, "Jeu introuvable");

        const [game] = await db.select({ misEnAvant: jeu.misEnAvant }).from(jeu).where(eq(jeu.id, id));
        if (!game) return pageIntrouvable(res, "Jeu introuvable");

        await db.update(jeu).set({ misEnAvant: game.misEnAvant ? 0 : 1 }).where(eq(jeu.id, id));
        res.redirect(`/jeux/${id}`);
    } catch (error) {
        erreurServeur(res, error);
    }
});

// ---------- Suppression (F5) ----------

router.post("/:id/supprimer", async (req, res) => {
    try {
        const id = versId(req.params.id);
        if (!id) return pageIntrouvable(res, "Jeu introuvable");

        // On supprime d'abord ce qui dépend du jeu (ses tags et ses avis), puis le jeu
        await db.delete(jeuTag).where(eq(jeuTag.jeuId, id));
        await db.delete(avis).where(eq(avis.jeuId, id));
        await db.delete(jeu).where(eq(jeu.id, id));

        res.redirect("/jeux");
    } catch (error) {
        erreurServeur(res, error);
    }
});

module.exports = { router };
