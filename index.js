const express = require("express");
const path = require("path");
const hbs = require("hbs");
const { eq } = require("drizzle-orm");
const db = require("./db");
const { utilisateur } = require("./db/schema");

const {router: accueilRouter} = require("./routes/accueil");
const {router: jeuxRouter} = require("./routes/jeux");
const {router: maisonRouter} = require("./routes/maison");
const { router: userRouter } = require("./routes/users");

const app = express();
const PORT = 8080;

app.use(express.urlencoded({ extended: true }));

//Connexion à un compte obligatoire pour accéder au web


// Fichiers statiques (css, images, js)
app.use(express.static(path.join(__dirname, "public")));

// Handlebars
app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));
app.set("view options", { layout: "layouts" }); // ton fichier s'appelle layouts.hbs

//Connexion à un compte obligatoire pour accéder au web*
app.use(async (req, res, next) => {
    res.locals.user = null;
    try {
        const cookieHeader = req.headers.cookie;
        if (cookieHeader) {
            // Recherche simple du cookie userId=...
            const match = cookieHeader.match(/userId=([^;]+)/);
            if (match) {
                const userId = Number(match[1]);
                const [user] = await db.select().from(utilisateur).where(eq(utilisateur.id, userId));
                res.locals.user = user || null;
            }
        }
    } catch (error) {
        console.error("Erreur cookie :", error);
    }
    next();
});
app.use("/user", userRouter);

// 🚪 Sécurité : Si l'utilisateur n'est pas connecté, on bloque tout le reste et on l'envoie sur la connexion
app.use((req, res, next) => {
    if (!res.locals.user) {
        return res.redirect("/user/connexion");
    }
    next();
});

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
app.use("/jeux", jeuxRouter);
app.use("/maisons", maisonRouter);
app.use("/user", userRouter);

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