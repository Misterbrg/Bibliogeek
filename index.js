// Point d'entrée : créer le serveur Express, configurer Handlebars,
// les fichiers statiques (public/) et brancher les routes du dossier routes/.

const express = require("express");
const path = require("path");
const hbs = require("hbs");
const session = require("express-session");

const {router: accueilRouter} = require("./routes/accueil");
const {router: jeuxRouter} = require("./routes/jeux");
const {router: maisonRouter} = require("./routes/maison");
const {router: tagRouter} = require("./routes/tag");
const {router: utilisateurRouter} = require("./routes/utilisateur");
const {router: authRouter} = require("./routes/auth");

const app = express();
const PORT = 8080;

// Fichiers statiques (css, images, js)
app.use(express.static(path.join(__dirname, "public")));

// Permet de lire les données des formulaires (req.body)
app.use(express.urlencoded({ extended: true }));

// Sessions (garde l'utilisateur connecté d'une page à l'autre)
app.use(session({
    secret: "un-secret-pour-le-projet",
    resave: false,
    saveUninitialized: false,
}));

// Rend "user" utilisable dans tous les fichiers .hbs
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
app.use("/", authRouter);
app.use("/jeux", jeuxRouter);
app.use("/maisons", maisonRouter);
app.use("/tags", tagRouter);
app.use("/utilisateurs", utilisateurRouter);

// 404 : aucune route ne correspond
app.use((req, res) => {
    res.status(404).render("error", { status: 404, message: "Page introuvable" });
});

// 500 : erreur dans une route.
// Avec Express 5, une erreur dans une route async arrive automatiquement ici :
// pas besoin de try/catch dans chaque route.
app.use((error, req, res, next) => {
    console.error(error);
    res.status(500).render("error", { status: 500, message: "Erreur interne du serveur" });
});

app.listen(PORT, () => {
    console.log(`Server is running on port : http://localhost:${PORT}`);
});
