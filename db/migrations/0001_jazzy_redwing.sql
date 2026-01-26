CREATE TABLE `event_groups` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`metadata` text,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `inventory_balances` (
	`branch_id` text NOT NULL,
	`product_id` text NOT NULL,
	`quantity` real DEFAULT 0 NOT NULL,
	`last_transaction_id` text,
	`last_updated_at` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_inventory_balances_pk` ON `inventory_balances` (`branch_id`,`product_id`);--> statement-breakpoint
ALTER TABLE `inventory_daily_snapshots` ADD `actual_closing` real;--> statement-breakpoint
ALTER TABLE `inventory_daily_snapshots` ADD `date_bucket_day` text;--> statement-breakpoint
ALTER TABLE `inventory_daily_snapshots` ADD `date_bucket_month` text;--> statement-breakpoint
ALTER TABLE `inventory_movements` ADD `running_balance` real;--> statement-breakpoint
ALTER TABLE `inventory_movements` ADD `cost_impact` real;--> statement-breakpoint
ALTER TABLE `inventory_movements` ADD `date_bucket_day` text;--> statement-breakpoint
ALTER TABLE `inventory_movements` ADD `date_bucket_month` text;--> statement-breakpoint
CREATE INDEX `idx_inventory_movements_product_id` ON `inventory_movements` (`product_id`);--> statement-breakpoint
CREATE INDEX `idx_inventory_movements_branch_id` ON `inventory_movements` (`branch_id`);--> statement-breakpoint
ALTER TABLE `shifts` ADD `operational_date` text;--> statement-breakpoint
ALTER TABLE `shifts` ADD `total_sales` real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `shifts` ADD `total_expenses` real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `shifts` ADD `net_cash` real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `shifts` ADD `date_bucket_day` text;--> statement-breakpoint
ALTER TABLE `shifts` ADD `date_bucket_month` text;