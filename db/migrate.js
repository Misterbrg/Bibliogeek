// Crée ou met à jour la base de données à partir des migrations (dossier db/migrations).
//
// - "npm run setup" lance ce fichier directement : on repart d'une base VIDE
//   (l'ancienne est supprimée), puis le seed la remplit.
// - index.js utilise aussi appliquerMigrations() au démarrage du serveur :
//   la base est ainsi toujours à jour, même si on a oublié "npm run setup".
require("dotenv").config();
const fs = require("fs");
const path = require("path");

const DATABASE_URL = process.env.DATABASE_URL || "file:./db/database.db";
const dossierMigrations = path.join(__dirname, "migrations");

// Applique les migrations qui n'ont pas encore été appliquées (sans rien supprimer)
async function appliquerMigrations() {
    const { migrate } = require("drizzle-orm/libsql/migrator");
    const db = require("./index");
    await migrate(db, { migrationsFolder: dossierMigrations });
}

// Supprime l'ancienne base. IMPORTANT : à faire AVANT d'ouvrir la connexion
// (require("./index")), sinon Windows refuse de supprimer un fichier ouvert.
function supprimerAncienneBase() {
    const fichier = DATABASE_URL.replace(/^file:/, "");
    for (const f of [fichier, `${fichier}-journal`, `${fichier}-wal`, `${fichier}-shm`]) {
        if (!fs.existsSync(f)) continue;
        try {
            fs.rmSync(f);
        } catch (error) {
            console.error(`Impossible de supprimer ${f} : le serveur est sans doute encore lancé.`);
            console.error("Arrête-le (Ctrl+C dans son terminal), puis relance : npm run setup");
            process.exit(1);
        }
    }
    return fichier;
}

// Lancé directement par "node db/migrate.js" (npm run setup)
if (require.main === module) {
    const fichier = supprimerAncienneBase();
    appliquerMigrations()
        .then(() => console.log("Base de données créée :", fichier))
        .catch((error) => {
            console.error(error);
            process.exit(1);
        });
}

module.exports = { appliquerMigrations };
