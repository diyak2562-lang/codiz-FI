CREATE TABLE `integrityEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`participantId` varchar(96) NOT NULL,
	`participantName` varchar(160) NOT NULL,
	`participantEmail` varchar(320) NOT NULL,
	`round` enum('MCQ','Coding') NOT NULL,
	`eventType` enum('tab_hidden','window_blur','fullscreen_exit','copy_blocked','cut_blocked','paste_blocked','selection_blocked','context_menu_blocked') NOT NULL,
	`recordedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `integrityEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `participantIntegrityStatuses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`participantId` varchar(96) NOT NULL,
	`participantName` varchar(160) NOT NULL,
	`participantEmail` varchar(320) NOT NULL,
	`isDisqualified` boolean NOT NULL DEFAULT false,
	`disqualificationReason` text,
	`disqualifiedAt` timestamp,
	`reinstatedAt` timestamp,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `participantIntegrityStatuses_id` PRIMARY KEY(`id`),
	CONSTRAINT `participantIntegrityStatuses_participantEmail_unique` UNIQUE(`participantEmail`)
);
