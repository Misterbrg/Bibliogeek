# Bibliogeek

## Présentation

Bibliogeek répertorie les jeux vidéo de la bibliothèque familiale Steam. Pour chaque jeu, on retrouve son titre, sa date de parution, sa maison d'édition, ses tags et les avis (note sur 5 et commentaire) laissés par les membres.

Depuis l'interface, on peut ajouter, modifier et supprimer des jeux et des maisons d'édition, gérer les tags d'un jeu, et mettre des jeux « À la une » sur la page d'accueil. Les membres peuvent créer un compte et se connecter.

Projet réalisé par Noa MOURA DE MORAIS, Matthieu Beauregard et Maëva Pierad (groupe B2).

## Stack technique

- **Langage** : JavaScript (Node.js)
- **Serveur** : Express 5
- **Templates** : Handlebars (`hbs`)
- **Base de données** : SQLite (fichier local `db/database.db`)
- **ORM** : Drizzle ORM (`drizzle-orm`, client `@libsql/client`), migrations générées avec `drizzle-kit`
- **Autres librairies** : `express-session` (sessions), `bcryptjs` (hachage des mots de passe), `dotenv` (variables d'environnement), `nodemon` (rechargement en développement)

## Prérequis

- **Node.js 22** (ou plus récent) et **npm 10** (installé avec Node.js)
- **Git**

Aucune autre installation n'est nécessaire : la base SQLite est un simple fichier créé par la commande `npx drizzle-kit migrate`.

## Lancement

Depuis un clone vierge du dépôt :

```bash
git clone https://github.com/Misterbrg/Bibliogeek.git
cd Bibliogeek
npm install
npx drizzle-kit migrate
npm run seed
npm start
```

- `npm install` : installe les dépendances.
- `npx drizzle-kit migrate` : crée la base de données `db/database.db` en appliquant les migrations du dossier `db/migrations`.
- `npm run seed` : remplit la base avec les données de départ (`db/seed.js`). Les tables sont vidées avant d'être remplies : relancer le seed ne crée pas de doublons.
- `npm start` : démarre le serveur.

URL de l'application une fois lancée : http://localhost:8080

Le fichier `.env` est facultatif : sans lui, la base utilisée est `db/database.db` (voir `.env.example`).

## Comptes de test

| Pseudo | Mot de passe |
|---|---|
| alice | motdepasse1 |
| bob | motdepasse2 |
| chloe | motdepasse3 |
| david | motdepasse4 |
| emma | motdepasse5 |

La connexion se fait sur http://localhost:8080/connexion. Elle n'est pas nécessaire pour utiliser les fonctionnalités du sujet.

## Correspondance avec le sujet

### Modèle de données

- **Entités métier** : Jeu (`jeu`), Maison d'édition (`maison_d_edition`), Tag (`tag`), Avis (`avis`), Utilisateur (`utilisateur`). Le schéma est dans `db/schema.js`.
- **Entité A** : les jeux. **Entité B** : les maisons d'édition.
- **Relations 1-N** :
  - une maison d'édition a plusieurs jeux (`jeu.ID_Maison`) ;
  - un jeu a plusieurs avis (`avis.ID_Game`) ;
  - un utilisateur écrit plusieurs avis (`avis.ID_Users`).
- **Relation N-N** : un jeu a plusieurs tags, un tag concerne plusieurs jeux (table de liaison `jeu_tag`). Deux autres N-N existent aussi : tags favoris des membres (`like_tag`) et abonnements aux maisons (`suit_maison`).
- **Contenu du seed** (`db/seed.js`) : 5 maisons, 12 jeux, 11 tags, 5 utilisateurs, 18 avis, 27 associations jeu-tag, 13 tags favoris, 9 abonnements. 4 jeux sont mis en avant (Elden Ring, Hades, Portal 2, The Witcher 3).

| # | Où le vérifier |
|---|---|
| D1 | `db/schema.js` : `jeu`, `maison_d_edition`, `tag`, `avis` (et `utilisateur`) |
| D2 | `db/schema.js` : `jeu.maisonId`, `avis.jeuId`, `avis.userId` |
| D3 | `db/schema.js` : table `jeu_tag` |
| D4 | `db/seed.js`, exécuté par `npm run seed` avant `npm start` (voir Lancement). Les tables sont vidées avant d'être remplies, donc pas de doublons |

### Fonctionnalités

| # | Où le vérifier |
|---|---|
| F1 | http://localhost:8080/jeux/nouveau (bouton « + Ajouter un jeu » sur `/jeux`) |
| F2 | http://localhost:8080/jeux |
| F3 | http://localhost:8080/jeux/1 : maison, tags, avis |
| F4 | http://localhost:8080/jeux/1/modifier (bouton « Modifier ») : tous les champs, la maison (liste déroulante) et les tags (cases à cocher) |
| F5 | Bouton « Supprimer » sur http://localhost:8080/jeux/1 |
| F6 | http://localhost:8080/maisons/nouveau (bouton « + Ajouter une maison » sur `/maisons`) |
| F7 | http://localhost:8080/maisons |
| F8 | http://localhost:8080/maisons/1 : informations, abonnés et jeux de la maison |
| F9 | http://localhost:8080/maisons/1/modifier (bouton « Modifier »). Les jeux d'une maison se rattachent depuis le formulaire du jeu (champ « Maison d'édition ») |
| F10 | Bouton « Supprimer » sur http://localhost:8080/maisons/1 (les jeux sont gardés, sans maison) |
| F11 | Jeux d'une maison : http://localhost:8080/maisons/1. Avis d'un jeu : http://localhost:8080/jeux/9. Avis d'un utilisateur : http://localhost:8080/utilisateurs/1 |
| F12 | Ajouter ou retirer un tag : cases à cocher de http://localhost:8080/jeux/1/modifier. Visible sur la page du jeu (`/jeux/1`) et sur celle du tag (`/tags/1`) |
| F13 | Section « ★ À la une » de http://localhost:8080/ |
| F14 | Bouton « Mettre à la une / Retirer de la une » sur la page d'un jeu, ou case à cocher dans son formulaire |

### Navigation et qualité

| # | Où le vérifier |
|---|---|
| N1 | Barre de navigation `views/partials/header.hbs`, incluse dans `views/layout.hbs` |
| N2 | Jeux, maisons, tags, avis et membres mènent tous à leur page de détail (cartes : `views/partials/carteJeu.hbs`) |
| N3 | Voir les ordres de tri ci-dessous |
| N4 | Les identifiants inconnus donnent une page 404 et les champs obligatoires sont `required` dans les formulaires. Toute erreur dans une route est interceptée par le middleware d'erreur 500 de `index.js` |

**Ordres de tri (N3)** :

- Ordre alphabétique : liste des jeux, des maisons, des tags et des membres ; jeux d'une maison ; jeux d'un tag ; tags d'un jeu ; section « À la une » ; listes déroulantes et cases à cocher des formulaires.
- Avis d'un jeu : par ordre alphabétique du pseudo de l'auteur. Avis d'un membre : par ordre alphabétique du jeu.
- Page d'accueil : « Les jeux d'actualité », « Les jeux de nos tags favoris » et « Sorties des maisons d'édition » sont triés **du plus récent au plus ancien** (date de parution). Les tags favoris sont triés du plus aimé au moins aimé.

## Routes

Les routes suivent les conventions du cours (les formulaires HTML n'envoient que des requêtes POST). Même principe pour `/maisons`.

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/jeux` | Liste des jeux |
| GET | `/jeux/nouveau` | Formulaire de création |
| POST | `/jeux` | Création d'un jeu |
| GET | `/jeux/:id` | Détail d'un jeu |
| GET | `/jeux/:id/modifier` | Formulaire de modification |
| POST | `/jeux/:id` | Modification d'un jeu |
| POST | `/jeux/:id/supprimer` | Suppression d'un jeu |
| POST | `/jeux/:id/mise-en-avant` | Mettre à la une / retirer de la une |
| GET | `/tags`, `/tags/:id` | Liste des tags, jeux d'un tag |
| GET | `/utilisateurs`, `/utilisateurs/:id` | Liste des membres, avis d'un membre |

## Arborescence

```
Bibliogeek/
├── index.js              # point d'entrée : serveur Express
├── drizzle.config.js     # configuration de drizzle-kit
├── db/
│   ├── index.js          # connexion à la base
│   ├── schema.js         # tables
│   ├── migrations/       # migrations SQL générées par drizzle-kit
│   └── seed.js           # données de départ
├── routes/               # accueil, jeux, maison, tag, utilisateur, auth
├── views/                # templates Handlebars (layout, partials, jeux, maison, tags, utilisateurs, auth)
└── public/               # CSS et images
```

Si vous modifiez `db/schema.js`, générez une nouvelle migration avec `npx drizzle-kit generate`, puis appliquez-la avec `npx drizzle-kit migrate`.
