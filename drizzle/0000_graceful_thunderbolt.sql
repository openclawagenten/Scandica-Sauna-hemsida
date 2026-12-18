CREATE TABLE `forfragningar` (
	`referens` text PRIMARY KEY NOT NULL,
	`request_id` text NOT NULL,
	`skapad` integer NOT NULL,
	`modell` integer NOT NULL,
	`falsad_plat` integer NOT NULL,
	`vedeldad` integer NOT NULL,
	`grundpris_sek` integer NOT NULL,
	`namn` text NOT NULL,
	`telefon` text NOT NULL,
	`epost` text NOT NULL,
	`postnummer` text NOT NULL,
	`meddelande` text NOT NULL,
	`offertnyckel` text,
	`tillval_sek` integer,
	`frakt_sek` integer,
	`returfrakt_sek` integer,
	`leverans_och_villkor` text,
	`giltig_till` text,
	`offert_skapad` integer,
	`bestallning` integer,
	`leveransadress` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `forfragningar_request_id_unique` ON `forfragningar` (`request_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `forfragningar_offertnyckel_unique` ON `forfragningar` (`offertnyckel`);--> statement-breakpoint
CREATE TABLE `angermeddelanden` (
	`kvitto` text PRIMARY KEY NOT NULL,
	`orderreferens` text NOT NULL,
	`namn` text NOT NULL,
	`epost` text NOT NULL,
	`mottaget` integer NOT NULL
);
