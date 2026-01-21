CREATE TABLE `follows` (
	`user_id` text NOT NULL,
	`org_id` text NOT NULL,
	`actions` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	PRIMARY KEY(`user_id`, `org_id`)
);
--> statement-breakpoint
CREATE INDEX `idx_follows_user_id` ON `follows` (`user_id`);