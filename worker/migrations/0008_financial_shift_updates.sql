-- Migration number: 0008 	 2026-01-27T18:40:00.000Z

-- Add Financial Summary Columns to CASH_SHIFTS
ALTER TABLE cash_shifts ADD COLUMN financial_summary TEXT;
ALTER TABLE cash_shifts ADD COLUMN discrepancy_reason TEXT;

-- Create USER_TRANSACTIONS table
CREATE TABLE user_transactions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    transaction_type TEXT NOT NULL,
    amount REAL NOT NULL,
    shift_id TEXT,
    reference_document_id TEXT,
    notes TEXT,
    created_by TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (shift_id) REFERENCES cash_shifts(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);
