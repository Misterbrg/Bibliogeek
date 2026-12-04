const { sqliteTable, integer, text, primaryKey } = require("drizzle-orm/sqlite-core");

// ---------- Entités métier ----------

// Maison d'édition (entité B)
const maison = sqliteTable("maison_d_edition", {
    id: integer("ID_Maison").primaryKey({ autoIncrement: true }),
    nom: text("Name_Maison", { length: 100 }).notNull(),
    photo: text("Photo_Profil_Maison"),
    dateCreation: text("Date_Creation_Maison").notNull(),
});

// Jeu vidéo (entité A) : un jeu appartient à une maison (relation 1-N)
const jeu = sqliteTable("jeu", {
    id: integer("ID_Game").primaryKey({ autoIncrement: true }),
    nom: text("Name_Game").notNull(),
    image: text("image_Game"),
    date: text("Date_Parution_Game"),
    description: text("Description_Game"),
    maisonId: integer("ID_Maison").references(() => maison.id),
    // mode "boolean" : Drizzle convertit pour nous 0/1 en false/true
    misEnAvant: integer("Mis_En_Avant", { mode: "boolean" }).notNull().default(false), // true = affiché "À la une" sur l'accueil
});

const utilisateur = sqliteTable("utilisateur", {
    id: integer("ID_Users").primaryKey({ autoIncrement: true }),
    nom: text("Nom_Users").notNull(),
    prenom: text("Prenom_Users").notNull(),
    image: text("image_Users").notNull(),
    pseudo: text("Pseudo_Users").notNull(),
    mail: text("Mail_Users").notNull(),
    mdp: text("MDP_Users").notNull(),
});

const tag = sqliteTable("tag", {
    id: integer("ID_Tag").primaryKey({ autoIncrement: true }),
    nom: text("Name_Tag").notNull(),
});

// Avis : un avis concerne UN jeu et est écrit par UN utilisateur
// => deux relations 1-N (un jeu a plusieurs avis, un utilisateur écrit plusieurs avis)
const avis = sqliteTable("avis", {
    id: integer("ID_Avis").primaryKey({ autoIncrement: true }),
    note: integer("Notation").notNull(), // de 0 à 5
    commentaire: text("Commentaire"),
    jeuId: integer("ID_Game").notNull().references(() => jeu.id),
    userId: integer("ID_Users").notNull().references(() => utilisateur.id),
});

// ---------- Tables de liaison (relations N-N) ----------

// Un jeu a plusieurs tags, un tag concerne plusieurs jeux
const jeuTag = sqliteTable(
    "jeu_tag",
    {
        jeuId: integer("ID_Game").references(() => jeu.id, { onDelete: "cascade" }),
        tagId: integer("ID_Tag").references(() => tag.id, { onDelete: "cascade" }),
    },
    (t) => [primaryKey({ columns: [t.jeuId, t.tagId] })],
);

const likeTag = sqliteTable(
    "like_tag",
    {
        userId: integer("ID_Users").references(() => utilisateur.id),
        tagId: integer("ID_Tag").references(() => tag.id),
        favori: integer("Favori"),
    },
    (t) => [primaryKey({ columns: [t.userId, t.tagId] })],
);

const suitMaison = sqliteTable(
    "suit_maison",
    {
        userId: integer("ID_Users").references(() => utilisateur.id),
        maisonId: integer("ID_Maison").references(() => maison.id, { onDelete: "cascade" }),
    },
    (t) => [primaryKey({ columns: [t.userId, t.maisonId] })],
);

module.exports = { maison, jeu, utilisateur, tag, avis, jeuTag, likeTag, suitMaison };
