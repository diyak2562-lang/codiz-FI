CREATE TABLE `participantRegistrations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`participantId` varchar(96) NOT NULL,
	`participantName` varchar(160) NOT NULL,
	`participantEmail` varchar(320) NOT NULL,
	`participantYear` enum('1st','2nd','3rd') NOT NULL,
	`registeredAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `participantRegistrations_id` PRIMARY KEY(`id`),
	CONSTRAINT `participantRegistrations_participantId_unique` UNIQUE(`participantId`),
	CONSTRAINT `participantRegistrations_participantEmail_unique` UNIQUE(`participantEmail`)
);
