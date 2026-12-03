require("dotenv").config();
const { drizzle } = require("drizzle-orm/libsql");

// Si le fichier .env n'existe pas (clone vierge), on utilise la base par défaut
const DATABASE_URL = process.env.DATABASE_URL || "file:./db/database.db";

const db = drizzle(DATABASE_URL);

module.exports = db;
module.exports.DATABASE_URL = DATABASE_URL;
