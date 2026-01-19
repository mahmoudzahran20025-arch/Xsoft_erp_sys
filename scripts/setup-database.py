#!/usr/bin/env python3
"""
Setup Database Using Python and sqlite3
This script bypasses wrangler and creates the database directly
"""

import sqlite3
import os
import sys

print("=== Database Setup Using Python ===\n")

# Database path
db_path = os.path.join('.wrangler', 'state', 'v3', 'd1', 'miniflare-D1DatabaseObject', '8e7cce4e-9b6f-4ae1-95cf-ef2f2f8aa117.sqlite')
db_dir = os.path.dirname(db_path)

# Create directory if it doesn't exist
if not os.path.exists(db_dir):
    print(f"Creating database directory...")
    os.makedirs(db_dir, exist_ok=True)

print(f"Database path: {db_path}\n")

# Check if database already exists
if os.path.exists(db_path):
    print("Database file already exists")
    response = input("Do you want to recreate it? This will delete all data. (y/N): ")
    if response.lower() != 'y':
        print("Setup cancelled")
        sys.exit(0)
    os.remove(db_path)
    print("Old database deleted\n")

# Create database
print("Creating database...")
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Read migration file
migration_file = os.path.join('db', 'migrations', '0000_bored_strong_guy.sql')
if not os.path.exists(migration_file):
    print(f"Migration file not found: {migration_file}")
    sys.exit(1)

print("Applying migration...")
with open(migration_file, 'r', encoding='utf-8') as f:
    migration_sql = f.read()

# Split SQL by statement separator and execute each statement
statements = [s.strip() for s in migration_sql.split('--> statement-breakpoint') if s.strip()]

try:
    cursor.execute('BEGIN TRANSACTION')
    
    for statement in statements:
        if statement:
            cursor.execute(statement)
    
    cursor.execute('COMMIT')
    print("Tables created successfully\n")
except Exception as err:
    cursor.execute('ROLLBACK')
    print(f"Failed to create tables: {err}")
    sys.exit(1)

# Create views
views_file = os.path.join('db', 'views.sql')
if os.path.exists(views_file):
    print("Creating views...")
    with open(views_file, 'r', encoding='utf-8') as f:
        views_sql = f.read()
    
    try:
        cursor.executescript(views_sql)
        print("Views created successfully\n")
    except Exception as err:
        print(f"Failed to create views: {err}")
        sys.exit(1)
else:
    print("Views file not found, skipping...\n")

# Verify tables were created
print("Verifying database setup...")
cursor.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
tables = cursor.fetchall()

if tables:
    print("Database setup complete!\n")
    print("Tables created:")
    for table in tables:
        print(f"   - {table[0]}")
else:
    print("No tables found in database")
    sys.exit(1)

conn.close()

print("\nDatabase is ready!")
print("You can now run: pnpm dev")
