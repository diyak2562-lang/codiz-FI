CREATE TABLE `competitionResults` (
	`id` int AUTO_INCREMENT NOT NULL,
	`participantId` varchar(96) NOT NULL,
	`participantName` varchar(160) NOT NULL,
	`participantEmail` varchar(320) NOT NULL,
	`participantYear` enum('1st','2nd','3rd') NOT NULL,
	`mcqScore` int NOT NULL DEFAULT 0,
	`mcqAccuracy` int NOT NULL DEFAULT 0,
	`codingScore` int NOT NULL DEFAULT 0,
	`solvedProblems` int NOT NULL DEFAULT 0,
	`submittedProblemCount` int NOT NULL DEFAULT 0,
	`totalProblems` int NOT NULL DEFAULT 6,
	`durationSeconds` int NOT NULL DEFAULT 0,
	`roundStatus` varchar(64) NOT NULL,
	`submissionSummary` json NOT NULL,
	`submittedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `competitionResults_id` PRIMARY KEY(`id`),
	CONSTRAINT `competitionResults_participantEmail_unique` UNIQUE(`participantEmail`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
