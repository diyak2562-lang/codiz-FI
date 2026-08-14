CREATE TABLE `eventSettings` (
	`id` int NOT NULL DEFAULT 1,
	`publicLeaderboardPublished` boolean NOT NULL DEFAULT false,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `eventSettings_id` PRIMARY KEY(`id`)
);
