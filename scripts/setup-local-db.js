#!/usr/bin/env node

/**
 * Setup local SQLite database for development
 * This script creates the database and runs all migrations
 */

const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(process.cwd(), 'local.db');
const MIGRATIONS_DIR = path.join(process.cwd(), 'db', 'migrations');

console.log('🚀 Setting up local SQLite database...\n');

// Create database
console.log('📁 Creating database at:', DB_PATH);
const db = new Database(DB_PATH);

// Enable foreign keys
db.pragma('foreign_keys = ON');
console.log('✅ Foreign keys enabled\n');

// Read and execute migrations
console.log('📝 Running migrations...');

if (!fs.existsSync(MIGRATIONS_DIR)) {
  console.error('❌ Migrations directory not found:', MIGRATIONS_DIR);
  process.exit(1);
}

const migrationFiles = fs.readdirSync(MIGRATIONS_DIR)
  .filter(file => file.endsWith('.sql'))
  .sort();

if (migrationFiles.length === 0) {
  console.log('⚠️  No migration files found');
} else {
  for (const file of migrationFiles) {
    const filePath = path.join(MIGRATIONS_DIR, file);
    const sql = fs.readFileSync(filePath, 'utf8');
    
    console.log(`  → ${file}`);
    
    try {
      // Split by semicolon and execute each statement
      const statements = sql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0);
      
      for (const statement of statements) {
        db.exec(statement);
      }
      
      console.log(`    ✅ Success`);
    } catch (error) {
      console.error(`    ❌ Error:`, error.message);
      process.exit(1);
    }
  }
}

// Close database
db.close();

console.log('\n✅ Local database setup complete!');
console.log('📍 Database location:', DB_PATH);
console.log('\n🎉 You can now run: pnpm dev');
