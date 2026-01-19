#!/bin/bash

# Database Setup Script for Inventory ERP System
# This script helps set up the database for local development

set -e

echo "🚀 Inventory ERP System - Database Setup"
echo "========================================"
echo ""

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo "❌ Error: wrangler CLI is not installed"
    echo "Install it with: npm install -g wrangler"
    exit 1
fi

# Database name
DB_NAME="inventory-erp-db"

echo "📋 Step 1: Applying migrations to local database..."
wrangler d1 migrations apply $DB_NAME --local

echo ""
echo "📋 Step 2: Creating database views..."
wrangler d1 execute $DB_NAME --local --file=db/views.sql

echo ""
echo "✅ Database setup complete!"
echo ""
echo "Next steps:"
echo "1. Run 'pnpm db:studio' to open Drizzle Studio"
echo "2. Integrate the seed script in your application to add test data"
echo "3. Start your development server with 'pnpm dev'"
echo ""
