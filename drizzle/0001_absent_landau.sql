CREATE TABLE `catalog` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`kind` text NOT NULL,
	`items` text NOT NULL,
	`updated` integer NOT NULL,
	`visible` integer NOT NULL
);
