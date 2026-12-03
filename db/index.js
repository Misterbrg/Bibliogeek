require("dotenv").config();
const { drizzle } = require("drizzle-orm/libsql");

// Si le fichier .env n'existe pas (clone vierge), on utilise la base par défaut
const db = drizzle(process.env.DATABASE_URL || "file:./db/database.db");

module.exports = db;
