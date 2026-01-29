-- Migration: Add shift_id to documents table
-- Required for Phase 2: Shift Logic Architecture
ALTER TABLE documents ADD COLUMN shift_id TEXT REFERENCES cash_shifts(id);
