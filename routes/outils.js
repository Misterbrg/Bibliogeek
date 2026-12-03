// Petites fonctions réutilisées dans plusieurs fichiers de routes
const { sql } = require("drizzle-orm");

// Tri alphabétique sans tenir compte des majuscules ("bastion" et "Bastion" au même endroit)
function alpha(colonne) {
    return sql`${colonne} COLLATE NOCASE`;
}

// Convertit un id venant de l'adresse (/jeux/3) en nombre, ou renvoie null s'il est invalide
function versId(valeur) {
    const id = Number(valeur);
    return Number.isInteger(id) && id > 0 ? id : null;
}

// Les cases à cocher d'un formulaire arrivent :
// - en tableau si plusieurs sont cochées, en texte si une seule l'est, absentes si aucune.
// On renvoie toujours un tableau de nombres.
function versListeIds(valeur) {
    return [].concat(valeur || []).map(Number).filter((n) => Number.isInteger(n) && n > 0);
}

// Affiche la page d'erreur 404
function pageIntrouvable(res, message) {
    return res.status(404).render("error", { status: 404, message });
}

// Affiche la page d'erreur 500 (et écrit l'erreur dans la console)
function erreurServeur(res, error) {
    console.error(error);
    return res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
}

module.exports = { alpha, versId, versListeIds, pageIntrouvable, erreurServeur };
