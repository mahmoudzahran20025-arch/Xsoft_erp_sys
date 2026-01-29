-- Migration: Add financial fields to documents table
ALTER TABLE documents ADD COLUMN payment_method TEXT;
ALTER TABLE documents ADD COLUMN external_reference TEXT;
