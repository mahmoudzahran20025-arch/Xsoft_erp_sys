-- Phase 2 Schema Updates
-- Application of "SQL-First" approach for Schema Management

-- 1. Update Tasks Table
-- Add group_id to link tasks across branches
ALTER TABLE tasks ADD COLUMN group_id TEXT;

-- 2. Update Documents Table
-- Add request/fulfillment columns for Factory flow
ALTER TABLE documents ADD COLUMN fulfillment_status TEXT DEFAULT 'pending';

-- 3. Update Document Items Table
-- Add requested/accepted quantities for validation
ALTER TABLE document_items ADD COLUMN requested_quantity REAL;
ALTER TABLE document_items ADD COLUMN accepted_quantity REAL;
ALTER TABLE document_items ADD COLUMN rejection_reason TEXT;

-- 4. Create Attendance Requests Table
DROP TABLE IF EXISTS attendance_requests;
CREATE TABLE attendance_requests (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  type TEXT NOT NULL, -- 'late_entry', 'early_exit', 'leave', 'remote_work', 'other'
  request_date TEXT NOT NULL, -- Operational Date
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  manager_notes TEXT,
  reviewed_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Index for fast lookup during Check-In
CREATE INDEX idx_att_req_user_date ON attendance_requests(user_id, request_date);
