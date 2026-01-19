#!/usr/bin/env node

/**
 * Setup Local SQLite Database for Development
 * This script creates and migrates a local SQLite database
 */

const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(process.cwd(), 'local.db');
const MIGRATIONS_DIR = path.join(process.cwd(), 'db', 'migrations');

console.log('🚀 Setting up local SQLite database...\n');

// Remove existing database if exists
if (fs.existsSync(DB_PATH)) {
  console.log('🗑️  Removing existing database...');
  fs.unlinkSync(DB_PATH);
}

// Create new database
console.log('📦 Creating new database...');
const db = new Database(DB_PATH);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Read and execute migration
const migrationFile = path.join(MIGRATIONS_DIR, '0000_bored_strong_guy.sql');

if (!fs.existsSync(migrationFile)) {
  console.error('❌ Migration file not found:', migrationFile);
  process.exit(1);
}

console.log('📝 Running migrations...');
const migration = fs.readFileSync(migrationFile, 'utf8');

// Split by semicolon and execute each statement
const statements = migration
  .split(';')
  .map(s => s.trim())
  .filter(s => s.length > 0);

let successCount = 0;
let errorCount = 0;

for (const statement of statements) {
  try {
    db.exec(statement);
    successCount++;
  } catch (error) {
    console.error('❌ Error executing statement:', error.message);
    console.error('Statement:', statement.substring(0, 100) + '...');
    errorCount++;
  }
}

console.log(`\n✅ Executed ${successCount} statements successfully`);
if (errorCount > 0) {
  console.log(`⚠️  ${errorCount} statements failed`);
}

// Verify tables
console.log('\n📊 Verifying tables...');
const tables = db.prepare(`
  SELECT name FROM sqlite_master 
  WHERE type='table' 
  ORDER BY name
`).all();

console.log(`Found ${tables.length} tables:`);
tables.forEach(table => {
  const count = db.prepare(`SELECT COUNT(*) as count FROM ${table.name}`).get();
  console.log(`  - ${table.name} (${count.count} rows)`);
});

db.close();

console.log('\n✅ Local SQLite database setup complete!');
console.log(`📁 Database location: ${DB_PATH}`);
console.log('\n🎯 Next steps:');
console.log('  1. Run: pnpm dev');
console.log('  2. Open: http://localhost:3000');
console.log('  3. All pages should work without errors!\n');
