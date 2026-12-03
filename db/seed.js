const { sql } = require("drizzle-orm");
const db = require("./index");
const bcrypt = require("bcryptjs");

async function main() {
    // On vide les tables (celles qui dépendent des autres d'abord),
    // pour pouvoir relancer le seed sans créer de doublons
    const tables = ["avis", "jeu_tag", "like_tag", "suit_maison", "jeu", "tag", "maison_d_edition", "utilisateur"];
    for (const table of tables) {
        await db.run(sql.raw(`DELETE FROM ${table}`));
    }
    await db.run(sql`DELETE FROM sqlite_sequence`); // remet les identifiants à 1

    // ---------- Maisons d'édition : [id, nom, logo, date de création] ----------
    const maisons = [
        [1, "Sega", "/Images/Maison/SEGA_logo.svg.webp", "1960"],
        [2, "Valve", "/Images/Maison/Valve_logo.svg", "1996"],
        [3, "CD Projekt RED", "/Images/Maison/images_CD_Project.png", "2002"],
        [4, "FromSoftware", "/Images/Maison/FromSoftware_Logo.svg.webp", "1986"],
        [5, "Supergiant Games", "/Images/Maison/Supergiant_Games_New_Logo.png", "2009"],
    ];
    for (const [id, nom, photo, dateCreation] of maisons) {
        await db.run(sql`INSERT INTO maison_d_edition (ID_Maison, Name_Maison, Photo_Profil_Maison, Date_Creation_Maison)
            VALUES (${id}, ${nom}, ${photo}, ${dateCreation})`);
    }

    // ---------- Tags : [id, nom] ----------
    const tags = [
        [1, "Aventure"],
        [2, "Monde ouvert"],
        [3, "Plateforme"],
        [4, "Action"],
        [5, "Stratégie"],
        [6, "Puzzle"],
        [7, "Science-fiction"],
        [8, "FPS"],
        [9, "RPG"],
        [10, "Roguelike"],
        [11, "MMORPG"],
    ];
    for (const [id, nom] of tags) {
        await db.run(sql`INSERT INTO tag (ID_Tag, Name_Tag) VALUES (${id}, ${nom})`);
    }

    // ---------- Jeux : [id, nom, image, date, description, id maison, [id des tags], mis en avant (1 ou 0)] ----------
    const jeux = [
        [1, "Sonic Frontiers", "/Images/Jeux/Sonic.jpg", "2022-11-08", "Sonic explore des îles ouvertes dans une aventure à grande vitesse.", 1, [1, 2, 3], 0],
        [2, "Yakuza 0", "/Images/Jeux/Yakuza_0.jpg", "2018-08-01", "Deux destins croisés dans le Japon des années 80.", 1, [4, 1], 0],
        [3, "Total War: Warhammer III", "/Images/Jeux/totalWar.jpg", "2022-02-17", "Stratégie à grande échelle dans l'univers de Warhammer.", 1, [5], 0],
        [4, "Portal 2", "/Images/Jeux/portal2.jpg", "2011-04-19", "Casse-têtes à base de portails et d'humour noir.", 2, [6, 7], 1],
        [5, "Half-Life 2", "/Images/Jeux/half_life2.jpg", "2004-11-16", "Gordon Freeman face à l'invasion de City 17.", 2, [8, 7], 0],
        [6, "Counter-Strike 2", "/Images/Jeux/CounterStrike2.jpg", "2023-09-27", "Le FPS compétitif par équipes, dans une nouvelle version.", 2, [8, 4], 0],
        [7, "The Witcher 3: Wild Hunt", "/Images/Jeux/TheWitcher3WildHunt.jpg", "2015-05-19", "Geralt cherche sa fille adoptive dans un vaste monde.", 3, [9, 2, 1], 1],
        [8, "Cyberpunk 2077", "/Images/Jeux/Cyberpunk2077.jpg", "2020-12-10", "Mercenaire dans la mégalopole de Night City.", 3, [9, 2, 7], 0],
        [9, "Elden Ring", "/Images/Jeux/EldenRing.jpg", "2022-02-25", "Explorer les Terres Intermédiaires et devenir seigneur d'Elden.", 4, [9, 2, 4], 1],
        [10, "Dark Souls III", "/Images/Jeux/DarkSoulsIII.jpg", "2016-03-24", "Un monde sombre et des combats exigeants.", 4, [9, 4], 0],
        [11, "Hades", "/Images/Jeux/Hades.jpg", "2020-09-17", "S'évader des Enfers, encore et encore.", 5, [10, 4], 1],
        [12, "Bastion", "/Images/Jeux/Bastion.jpg", "2011-07-20", "Reconstruire un monde brisé, narré en direct.", 5, [4, 9], 0],
    ];
    for (const [id, nom, image, date, description, maisonId, tagIds, misEnAvant] of jeux) {
        await db.run(sql`
            INSERT INTO jeu (ID_Game, Name_Game, image_Game, Date_Parution_Game, Description_Game, ID_Maison, Mis_En_Avant)
            VALUES (${id}, ${nom}, ${image}, ${date}, ${description}, ${maisonId}, ${misEnAvant})
        `);
        for (const tagId of tagIds) {
            await db.run(sql`INSERT INTO jeu_tag (ID_Game, ID_Tag) VALUES (${id}, ${tagId})`);
        }
    }

    // ---------- Utilisateurs : [id, nom, prénom, pseudo, mail, mot de passe, image] ----------
    // Les mots de passe sont hachés avec bcrypt avant d'être enregistrés
    const utilisateurs = [
        [1, "Martin", "Alice", "alice", "alice@test.fr", "motdepasse1", "/Images/pp.png"],
        [2, "Durand", "Bob", "bob", "bob@test.fr", "motdepasse2", "/Images/pp.png"],
        [3, "Moreau", "Chloé", "chloe", "chloe@test.fr", "motdepasse3", "/Images/pp.png"],
        [4, "Petit", "David", "david", "david@test.fr", "motdepasse4", "/Images/pp.png"],
        [5, "Leroy", "Emma", "emma", "emma@test.fr", "motdepasse5", "/Images/pp.png"],
    ];
    for (const [id, nom, prenom, pseudo, mail, mdp, image] of utilisateurs) {
        const mdpHache = await bcrypt.hash(mdp, 10);
        await db.run(sql`
            INSERT INTO utilisateur (ID_Users, Nom_Users, Prenom_Users, Pseudo_Users, Mail_Users, MDP_Users, image_Users)
            VALUES (${id}, ${nom}, ${prenom}, ${pseudo}, ${mail}, ${mdpHache}, ${image})
        `);
    }

    // ---------- Avis : [id utilisateur, id jeu, note sur 5, commentaire] ----------
    const avis = [
        [1, 9, 5, "Un monde immense, une claque."],
        [1, 11, 5, "Impossible de s'arrêter."],
        [1, 4, 5, "Génial du début à la fin."],
        [1, 1, 3, "Sympa mais inégal."],
        [2, 9, 4, "Très beau mais difficile."],
        [2, 7, 5, "Une référence."],
        [2, 8, 4, "Bien meilleur après les patchs."],
        [2, 6, 3, "Toujours efficace."],
        [3, 11, 4, "Super rythme."],
        [3, 2, 5, "Histoire incroyable."],
        [3, 5, 4, "Un classique."],
        [3, 12, 4, "Narration superbe."],
        [4, 3, 4, "Très riche."],
        [4, 10, 5, "Brutal et magnifique."],
        [4, 9, 5, "Mon jeu de l'année."],
        [4, 4, 4, "Très malin."],
        [5, 7, 5, "Les quêtes secondaires sont incroyables."],
        [5, 1, 4, "Très fun à pleine vitesse."],
    ];
    for (const [userId, jeuId, note, commentaire] of avis) {
        await db.run(sql`
            INSERT INTO avis (ID_Users, ID_Game, Notation, Commentaire)
            VALUES (${userId}, ${jeuId}, ${note}, ${commentaire})
        `);
    }

    // ---------- Likes de tags : [id utilisateur, id tag, favori (1 ou 0)] ----------
    const likes = [
        [1, 4, 1], [1, 9, 0], [1, 6, 1],
        [2, 9, 1], [2, 2, 1], [2, 8, 0],
        [3, 1, 1], [3, 10, 0],
        [4, 5, 1], [4, 9, 0], [4, 4, 0],
        [5, 9, 1], [5, 3, 1],
    ];
    for (const [userId, tagId, favori] of likes) {
        await db.run(sql`INSERT INTO like_tag (ID_Users, ID_Tag, Favori) VALUES (${userId}, ${tagId}, ${favori})`);
    }

    // ---------- Abonnements : [id utilisateur, id maison] ----------
    const abonnements = [
        [1, 5], [1, 4],
        [2, 3], [2, 4],
        [3, 1], [3, 5],
        [4, 1], [4, 2],
        [5, 3],
    ];
    for (const [userId, maisonId] of abonnements) {
        await db.run(sql`INSERT INTO suit_maison (ID_Users, ID_Maison) VALUES (${userId}, ${maisonId})`);
    }

    console.log(
        `Seed terminé : ${maisons.length} maisons, ${tags.length} tags, ${jeux.length} jeux, ` +
            `${utilisateurs.length} utilisateurs, ${avis.length} avis.`,
    );
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
