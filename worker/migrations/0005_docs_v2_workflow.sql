-- Migration number: 0005 	 2026-01-27T14:50:56.183Z

-- Add V2 Workflow Columns to DOCUMENTS
ALTER TABLE documents ADD COLUMN current_authority TEXT;
ALTER TABLE documents ADD COLUMN has_discrepancy INTEGER DEFAULT 0;
ALTER TABLE documents ADD COLUMN locked INTEGER DEFAULT 0;

-- Add V2 Workflow Columns to DOCUMENT_ITEMS
ALTER TABLE document_items ADD COLUMN dispatched_quantity REAL;
ALTER TABLE document_items ADD COLUMN received_quantity REAL;
ALTER TABLE document_items ADD COLUMN unit_cost_estimated REAL;
ALTER TABLE document_items ADD COLUMN unit_cost_actual REAL;
ALTER TABLE document_items ADD COLUMN line_status TEXT DEFAULT 'ok';

-- Create DOCUMENT_DISCREPANCIES table
CREATE TABLE document_discrepancies (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    document_item_id TEXT NOT NULL,
    expected_qty REAL NOT NULL,
    actual_qty REAL NOT NULL,
    difference_qty REAL NOT NULL,
    reason_code TEXT NOT NULL,
    note TEXT,
    resolution_type TEXT,
    reported_by TEXT NOT NULL,
    reported_at INTEGER NOT NULL,
    resolved INTEGER DEFAULT 0,
    resolved_by TEXT,
    resolved_at INTEGER,
    FOREIGN KEY (document_id) REFERENCES documents(id),
    FOREIGN KEY (document_item_id) REFERENCES document_items(id)
);

-- Create DOCUMENT_AUDIT_LOG table
CREATE TABLE document_audit_log (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    action TEXT NOT NULL,
    from_status TEXT,
    to_status TEXT,
    performed_by TEXT NOT NULL,
    performed_by_role TEXT,
    performed_at INTEGER NOT NULL,
    snapshot TEXT,
    FOREIGN KEY (document_id) REFERENCES documents(id)
);
