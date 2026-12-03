ALTER TABLE `jeu` ADD `Mis_En_Avant` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
DROP TABLE `note_jeu`;
--> statement-breakpoint
CREATE TABLE `avis` (
	`ID_Avis` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`Notation` integer NOT NULL,
	`Commentaire` text,
	`ID_Game` integer NOT NULL,
	`ID_Users` integer NOT NULL,
	FOREIGN KEY (`ID_Game`) REFERENCES `jeu`(`ID_Game`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`ID_Users`) REFERENCES `utilisateur`(`ID_Users`) ON UPDATE no action ON DELETE no action
);
