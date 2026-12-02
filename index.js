// Point d'entrée : créer le serveur Express, configurer Handlebars,
// les fichiers statiques (public/) et brancher les routes de src/routes/.
// const express = require("express");
// const path = require("path");
// const app = express();
// const db = require("./db");
// const PORT = 8080;


// app.get("/", (req, res) => {
//     res.send("Hello, World!");
// });

// app.listen(PORT, () => {
//     console.log(`Server is running on port : http://localhost/${PORT}`);
// });

const express = require("express");
const path = require("path");
const hbs = require("hbs");
const session = require("express-session"); // NOUVEAU

const {router: accueilRouter} = require("./routes/accueil");
const {router: jeuxRouter} = require("./routes/jeux");
const {router: maisonRouter} = require("./routes/maison");
const {router: authRouter} = require("./routes/auth"); // NOUVEAU

const app = express();
const PORT = 8080;

// Fichiers statiques (css, images, js)
app.use(express.static(path.join(__dirname, "public")));

// NOUVEAU : permet de lire les données des formulaires (req.body)
app.use(express.urlencoded({ extended: true }));

// NOUVEAU : sessions (garde l'utilisateur connecté d'une page à l'autre)
app.use(session({
    secret: "un-secret-pour-le-projet",
    resave: false,
    saveUninitialized: false,
}));

// NOUVEAU : rend "user" utilisable dans tous les fichiers .hbs
app.use((req, res, next) => {
    res.locals.user = req.session.user;
    next();
});

// Handlebars
app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));
hbs.registerPartials(path.join(__dirname, "views", "partials")); // On définit le dossier des partials (composants e.g. header, footer, menu...)

// Affiche une date lisible (fonctionne si la date est un objet Date ou du texte)
hbs.registerHelper("formatDate", (date) => {
    if (!date) return "";
    const d = date instanceof Date ? date : new Date(date);
    return isNaN(d) ? date : d.toLocaleDateString("fr-FR");
});

hbs.registerHelper("formatNote", (n) => {
    const x = Number(n);
    return isNaN(x) ? "" : x.toFixed(1).replace(".", ",");
});

// Routes
app.use("/", accueilRouter);
app.use("/", authRouter); // NOUVEAU
app.use("/jeux", jeuxRouter);
app.use("/maisons", maisonRouter);

// const { router: utilisateurRouter } = require("./routes/utilisateur");
const { router: tagRouter } = require("./routes/tag");

// app.use("/utilisateurs", utilisateurRouter);
app.use("/tags", tagRouter);

// 404 : aucune route ne correspond
app.use((req, res) => {
    res.status(404).render("error", { status: 404, message: "Page introuvable" });
});

// 500 : erreur non gérée dans une route
app.use((error, req, res, next) => {
    console.error(error);
    res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
});

app.listen(PORT, () => {
    console.log(`Server is running on port : http://localhost:${PORT}`);
});