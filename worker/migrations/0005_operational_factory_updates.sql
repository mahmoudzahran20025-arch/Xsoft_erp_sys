-- Migration: Add operational_date to shifts and factory order columns to document_items
-- Sequence: 0005

ALTER TABLE shifts ADD COLUMN operational_date text;

-- document_items columns (Already applied)
-- ALTER TABLE document_items ADD COLUMN requested_quantity real;
-- ALTER TABLE document_items ADD COLUMN accepted_quantity real;
-- ALTER TABLE document_items ADD COLUMN rejection_reason text;

-- documents fulfillment_status (Already applied)
-- ALTER TABLE documents ADD COLUMN fulfillment_status text DEFAULT 'pending';
