-- Migration: Add suppliers table and supplier_id to documents
CREATE TABLE `suppliers` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`contact_person` text,
	`phone` text,
	`email` text,
	`tax_id` text,
	`address` text,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);

ALTER TABLE documents ADD COLUMN supplier_id TEXT REFERENCES suppliers(id);
