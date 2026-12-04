const express = require("express");
const { eq, avg } = require("drizzle-orm"); // eq = "égal à", avg = moyenne (comme en SQL)
const db = require("../db");
const { maison, jeu, tag, jeuTag, avis, utilisateur } = require("../db/schema");

const router = express.Router();

// Les cases à cocher "tags" arrivent en texte si une seule est cochée,
// en tableau si plusieurs le sont, et n'existent pas si aucune ne l'est.
// Cette fonction renvoie toujours un tableau.
function tagsCoches(body) {
    if (!body.tags) return [];
    if (Array.isArray(body.tags)) return body.tags;
    return [body.tags];
}

// Remplace les tags d'un jeu par ceux cochés dans le formulaire (relation N-N)
async function enregistrerTags(jeuId, tagIds) {
    await db.delete(jeuTag).where(eq(jeuTag.jeuId, jeuId)); // on retire tous les anciens tags
    for (const tagId of tagIds) {
        await db.insert(jeuTag).values({ jeuId: jeuId, tagId: Number(tagId) }); // on ajoute les tags cochés
    }
}

// Récupère les données du formulaire (création et modification)
function donneesDuFormulaire(body) {
    return {
        nom: body.nom,
        image: body.image || null,
        date: body.date || null,
        description: body.description || null,
        maisonId: body.maisonId ? Number(body.maisonId) : null, // "" = aucune maison
        misEnAvant: body.misEnAvant === "on", // une case cochée envoie "on"
    };
}

// GET /jeux : liste de tous les jeux, avec leur maison et leur note moyenne
router.get("/", async (req, res) => {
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
        .orderBy(jeu.nom); // ordre alphabétique

    res.render("jeux/liste", { games });
});

// GET /jeux/nouveau : formulaire de création
// (déclarée AVANT /:id, sinon "nouveau" serait pris pour un id)
router.get("/nouveau", async (req, res) => {
    const maisons = await db.select().from(maison).orderBy(maison.nom);
    const tags = await db.select().from(tag).orderBy(tag.nom);
    res.render("jeux/nouveau", { maisons, tags });
});

// POST /jeux : création d'un jeu
router.post("/", async (req, res) => {
    const [nouveauJeu] = await db.insert(jeu).values(donneesDuFormulaire(req.body)).returning();
    await enregistrerTags(nouveauJeu.id, tagsCoches(req.body));
    res.redirect(`/jeux/${nouveauJeu.id}`);
});

// GET /jeux/:id : détail d'un jeu, avec sa maison, ses tags et ses avis
router.get("/:id", async (req, res) => {
    const id = Number(req.params.id);
    const [game] = await db.select().from(jeu).where(eq(jeu.id, id));
    if (!game) {
        return res.status(404).render("error", { status: 404, message: "Jeu introuvable" });
    }

    // Sa maison d'édition (relation 1-N), s'il en a une
    let editeur = null;
    if (game.maisonId) {
        [editeur] = await db.select().from(maison).where(eq(maison.id, game.maisonId));
    }

    // Ses tags (relation N-N, on passe par la table de liaison jeuTag)
    const tags = await db
        .select({ id: tag.id, nom: tag.nom })
        .from(jeuTag)
        .innerJoin(tag, eq(jeuTag.tagId, tag.id))
        .where(eq(jeuTag.jeuId, id))
        .orderBy(tag.nom);

    // Ses avis (relation 1-N), avec le pseudo de leur auteur
    const listeAvis = await db
        .select({ note: avis.note, commentaire: avis.commentaire, userId: utilisateur.id, pseudo: utilisateur.pseudo })
        .from(avis)
        .innerJoin(utilisateur, eq(avis.userId, utilisateur.id))
        .where(eq(avis.jeuId, id))
        .orderBy(utilisateur.pseudo);

    res.render("jeux/detail", { game, editeur, tags, avis: listeAvis });
});

// GET /jeux/:id/modifier : formulaire de modification, pré-rempli
router.get("/:id/modifier", async (req, res) => {
    const id = Number(req.params.id);
    const [game] = await db.select().from(jeu).where(eq(jeu.id, id));
    if (!game) {
        return res.status(404).render("error", { status: 404, message: "Jeu introuvable" });
    }

    // Maisons : on marque celle du jeu pour la sélectionner dans la liste déroulante
    const maisons = await db.select().from(maison).orderBy(maison.nom);
    for (const m of maisons) {
        m.selection = m.id === game.maisonId;
    }

    // Tags : on coche ceux que le jeu possède déjà
    const tags = await db.select().from(tag).orderBy(tag.nom);
    const liens = await db.select().from(jeuTag).where(eq(jeuTag.jeuId, id));
    const idsDuJeu = liens.map((lien) => lien.tagId);
    for (const t of tags) {
        t.coche = idsDuJeu.includes(t.id);
    }

    res.render("jeux/modifier", { game, maisons, tags });
});

// POST /jeux/:id : modification d'un jeu (tous ses champs, sa maison et ses tags)
router.post("/:id", async (req, res) => {
    const id = Number(req.params.id);
    const [game] = await db.update(jeu).set(donneesDuFormulaire(req.body)).where(eq(jeu.id, id)).returning();
    if (!game) {
        return res.status(404).render("error", { status: 404, message: "Jeu introuvable" });
    }
    await enregistrerTags(id, tagsCoches(req.body));
    res.redirect(`/jeux/${id}`);
});

// POST /jeux/:id/mise-en-avant : met le jeu à la une, ou l'en retire
router.post("/:id/mise-en-avant", async (req, res) => {
    const id = Number(req.params.id);
    const [game] = await db.select().from(jeu).where(eq(jeu.id, id));
    if (!game) {
        return res.status(404).render("error", { status: 404, message: "Jeu introuvable" });
    }
    await db.update(jeu).set({ misEnAvant: !game.misEnAvant }).where(eq(jeu.id, id)); // true <-> false
    res.redirect(`/jeux/${id}`);
});

// POST /jeux/:id/supprimer : suppression d'un jeu
router.post("/:id/supprimer", async (req, res) => {
    const id = Number(req.params.id);
    // On supprime d'abord ce qui dépend du jeu (ses tags et ses avis), puis le jeu
    await db.delete(jeuTag).where(eq(jeuTag.jeuId, id));
    await db.delete(avis).where(eq(avis.jeuId, id));
    await db.delete(jeu).where(eq(jeu.id, id));
    res.redirect("/jeux");
});

module.exports = { router };
