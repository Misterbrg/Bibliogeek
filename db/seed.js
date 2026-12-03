// Seed : remplit la base avec des données de départ.
// Lancement : npm run seed (après npx drizzle-kit migrate)
const bcrypt = require("bcryptjs");
const db = require("./index");
const { maison, jeu, utilisateur, tag, avis, jeuTag, likeTag, suitMaison } = require("./schema");

async function main() {
    // 1. On vide les tables pour pouvoir relancer le seed sans créer de doublons.
    //    (ici, pas de .where() : on veut volontairement supprimer TOUTES les lignes)
    //    On commence par les tables qui dépendent des autres.
    await db.delete(avis);
    await db.delete(jeuTag);
    await db.delete(likeTag);
    await db.delete(suitMaison);
    await db.delete(jeu);
    await db.delete(tag);
    await db.delete(maison);
    await db.delete(utilisateur);

    // 2. Maisons d'édition
    await db.insert(maison).values([
        { id: 1, nom: "Sega", photo: "/Images/Maison/SEGA_logo.svg.webp", dateCreation: "1960" },
        { id: 2, nom: "Valve", photo: "/Images/Maison/Valve_logo.svg", dateCreation: "1996" },
        { id: 3, nom: "CD Projekt RED", photo: "/Images/Maison/images_CD_Project.png", dateCreation: "2002" },
        { id: 4, nom: "FromSoftware", photo: "/Images/Maison/FromSoftware_Logo.svg.webp", dateCreation: "1986" },
        { id: 5, nom: "Supergiant Games", photo: "/Images/Maison/Supergiant_Games_New_Logo.png", dateCreation: "2009" },
    ]);

    // 3. Tags
    await db.insert(tag).values([
        { id: 1, nom: "Aventure" },
        { id: 2, nom: "Monde ouvert" },
        { id: 3, nom: "Plateforme" },
        { id: 4, nom: "Action" },
        { id: 5, nom: "Stratégie" },
        { id: 6, nom: "Puzzle" },
        { id: 7, nom: "Science-fiction" },
        { id: 8, nom: "FPS" },
        { id: 9, nom: "RPG" },
        { id: 10, nom: "Roguelike" },
        { id: 11, nom: "MMORPG" },
    ]);

    // 4. Jeux (maisonId = relation 1-N, misEnAvant = affiché sur l'accueil)
    await db.insert(jeu).values([
        { id: 1, nom: "Sonic Frontiers", image: "/Images/Jeux/Sonic.jpg", date: "2022-11-08", description: "Sonic explore des îles ouvertes dans une aventure à grande vitesse.", maisonId: 1, misEnAvant: false },
        { id: 2, nom: "Yakuza 0", image: "/Images/Jeux/Yakuza_0.jpg", date: "2018-08-01", description: "Deux destins croisés dans le Japon des années 80.", maisonId: 1, misEnAvant: false },
        { id: 3, nom: "Total War: Warhammer III", image: "/Images/Jeux/totalWar.jpg", date: "2022-02-17", description: "Stratégie à grande échelle dans l'univers de Warhammer.", maisonId: 1, misEnAvant: false },
        { id: 4, nom: "Portal 2", image: "/Images/Jeux/portal2.jpg", date: "2011-04-19", description: "Casse-têtes à base de portails et d'humour noir.", maisonId: 2, misEnAvant: true },
        { id: 5, nom: "Half-Life 2", image: "/Images/Jeux/half_life2.jpg", date: "2004-11-16", description: "Gordon Freeman face à l'invasion de City 17.", maisonId: 2, misEnAvant: false },
        { id: 6, nom: "Counter-Strike 2", image: "/Images/Jeux/CounterStrike2.jpg", date: "2023-09-27", description: "Le FPS compétitif par équipes, dans une nouvelle version.", maisonId: 2, misEnAvant: false },
        { id: 7, nom: "The Witcher 3: Wild Hunt", image: "/Images/Jeux/TheWitcher3WildHunt.jpg", date: "2015-05-19", description: "Geralt cherche sa fille adoptive dans un vaste monde.", maisonId: 3, misEnAvant: true },
        { id: 8, nom: "Cyberpunk 2077", image: "/Images/Jeux/Cyberpunk2077.jpg", date: "2020-12-10", description: "Mercenaire dans la mégalopole de Night City.", maisonId: 3, misEnAvant: false },
        { id: 9, nom: "Elden Ring", image: "/Images/Jeux/EldenRing.jpg", date: "2022-02-25", description: "Explorer les Terres Intermédiaires et devenir seigneur d'Elden.", maisonId: 4, misEnAvant: true },
        { id: 10, nom: "Dark Souls III", image: "/Images/Jeux/DarkSoulsIII.jpg", date: "2016-03-24", description: "Un monde sombre et des combats exigeants.", maisonId: 4, misEnAvant: false },
        { id: 11, nom: "Hades", image: "/Images/Jeux/Hades.jpg", date: "2020-09-17", description: "S'évader des Enfers, encore et encore.", maisonId: 5, misEnAvant: true },
        { id: 12, nom: "Bastion", image: "/Images/Jeux/Bastion.jpg", date: "2011-07-20", description: "Reconstruire un monde brisé, narré en direct.", maisonId: 5, misEnAvant: false },
    ]);

    // 5. Tags des jeux (relation N-N) : [id du jeu, id du tag]
    const liens = [
        [1, 1], [1, 2], [1, 3],
        [2, 4], [2, 1],
        [3, 5],
        [4, 6], [4, 7],
        [5, 8], [5, 7],
        [6, 8], [6, 4],
        [7, 9], [7, 2], [7, 1],
        [8, 9], [8, 2], [8, 7],
        [9, 9], [9, 2], [9, 4],
        [10, 9], [10, 4],
        [11, 10], [11, 4],
        [12, 4], [12, 9],
    ];
    for (const [jeuId, tagId] of liens) {
        await db.insert(jeuTag).values({ jeuId, tagId });
    }

    // 6. Utilisateurs : le mot de passe est haché avec bcrypt avant d'être enregistré
    const utilisateurs = [
        { id: 1, nom: "Martin", prenom: "Alice", pseudo: "alice", mail: "alice@test.fr", mdp: "motdepasse1" },
        { id: 2, nom: "Durand", prenom: "Bob", pseudo: "bob", mail: "bob@test.fr", mdp: "motdepasse2" },
        { id: 3, nom: "Moreau", prenom: "Chloé", pseudo: "chloe", mail: "chloe@test.fr", mdp: "motdepasse3" },
        { id: 4, nom: "Petit", prenom: "David", pseudo: "david", mail: "david@test.fr", mdp: "motdepasse4" },
        { id: 5, nom: "Leroy", prenom: "Emma", pseudo: "emma", mail: "emma@test.fr", mdp: "motdepasse5" },
    ];
    for (const u of utilisateurs) {
        u.mdp = await bcrypt.hash(u.mdp, 10);
        u.image = "/Images/pp.png";
        await db.insert(utilisateur).values(u);
    }

    // 7. Avis (un avis = un utilisateur + un jeu, relations 1-N)
    await db.insert(avis).values([
        { userId: 1, jeuId: 9, note: 5, commentaire: "Un monde immense, une claque." },
        { userId: 1, jeuId: 11, note: 5, commentaire: "Impossible de s'arrêter." },
        { userId: 1, jeuId: 4, note: 5, commentaire: "Génial du début à la fin." },
        { userId: 1, jeuId: 1, note: 3, commentaire: "Sympa mais inégal." },
        { userId: 2, jeuId: 9, note: 4, commentaire: "Très beau mais difficile." },
        { userId: 2, jeuId: 7, note: 5, commentaire: "Une référence." },
        { userId: 2, jeuId: 8, note: 4, commentaire: "Bien meilleur après les patchs." },
        { userId: 2, jeuId: 6, note: 3, commentaire: "Toujours efficace." },
        { userId: 3, jeuId: 11, note: 4, commentaire: "Super rythme." },
        { userId: 3, jeuId: 2, note: 5, commentaire: "Histoire incroyable." },
        { userId: 3, jeuId: 5, note: 4, commentaire: "Un classique." },
        { userId: 3, jeuId: 12, note: 4, commentaire: "Narration superbe." },
        { userId: 4, jeuId: 3, note: 4, commentaire: "Très riche." },
        { userId: 4, jeuId: 10, note: 5, commentaire: "Brutal et magnifique." },
        { userId: 4, jeuId: 9, note: 5, commentaire: "Mon jeu de l'année." },
        { userId: 4, jeuId: 4, note: 4, commentaire: "Très malin." },
        { userId: 5, jeuId: 7, note: 5, commentaire: "Les quêtes secondaires sont incroyables." },
        { userId: 5, jeuId: 1, note: 4, commentaire: "Très fun à pleine vitesse." },
    ]);

    // 8. Tags favoris des utilisateurs (favori : 1 = oui, 0 = non)
    await db.insert(likeTag).values([
        { userId: 1, tagId: 4, favori: 1 }, { userId: 1, tagId: 9, favori: 0 }, { userId: 1, tagId: 6, favori: 1 },
        { userId: 2, tagId: 9, favori: 1 }, { userId: 2, tagId: 2, favori: 1 }, { userId: 2, tagId: 8, favori: 0 },
        { userId: 3, tagId: 1, favori: 1 }, { userId: 3, tagId: 10, favori: 0 },
        { userId: 4, tagId: 5, favori: 1 }, { userId: 4, tagId: 9, favori: 0 }, { userId: 4, tagId: 4, favori: 0 },
        { userId: 5, tagId: 9, favori: 1 }, { userId: 5, tagId: 3, favori: 1 },
    ]);

    // 9. Abonnements des utilisateurs aux maisons d'édition
    await db.insert(suitMaison).values([
        { userId: 1, maisonId: 5 }, { userId: 1, maisonId: 4 },
        { userId: 2, maisonId: 3 }, { userId: 2, maisonId: 4 },
        { userId: 3, maisonId: 1 }, { userId: 3, maisonId: 5 },
        { userId: 4, maisonId: 1 }, { userId: 4, maisonId: 2 },
        { userId: 5, maisonId: 3 },
    ]);

    console.log("Seed terminé : 5 maisons, 11 tags, 12 jeux, 5 utilisateurs, 18 avis.");
}

main();
