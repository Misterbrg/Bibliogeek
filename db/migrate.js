// Crée la base de données à partir des migrations (dossier db/migrations).
// Lancé par "npm run setup", avant le seed.
// On repart d'une base vide à chaque fois : ça évite les conflits avec une ancienne base.
const fs = require("fs");
const path = require("path");
const { migrate } = require("drizzle-orm/libsql/migrator");
const db = require("./index");

async function main() {
    // "file:./db/database.db" -> "./db/database.db"
    const fichier = db.DATABASE_URL.replace(/^file:/, "");

    // On supprime l'ancienne base (et ses fichiers temporaires) si elle existe
    for (const f of [fichier, `${fichier}-journal`, `${fichier}-wal`, `${fichier}-shm`]) {
        if (fs.existsSync(f)) fs.rmSync(f);
    }

    await migrate(db, { migrationsFolder: path.join(__dirname, "migrations") });
    console.log("Base de données créée :", fichier);
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
