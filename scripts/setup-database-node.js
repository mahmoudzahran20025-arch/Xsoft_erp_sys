// Setup Database Using Node.js and better-sqlite3
// This script bypasses wrangler and creates the database directly

const fs = require('fs');
const path = require('path');

console.log('=== Database Setup Using Node.js ===\n');

// Database path
const dbPath = path.join('.wrangler', 'state', 'v3', 'd1', 'miniflare-D1DatabaseObject', '8e7cce4e-9b6f-4ae1-95cf-ef2f2f8aa117.sqlite');
const dbDir = path.dirname(dbPath);

// Create directory if it doesn't exist
if (!fs.existsSync(dbDir)) {
    console.log('Creating database directory...');
    fs.mkdirSync(dbDir, { recursive: true });
}

console.log(`Database path: ${dbPath}\n`);

// Check if database already exists
if (fs.existsSync(dbPath)) {
    console.log('Database file already exists');
    console.log('Deleting old database...');
    fs.unlinkSync(dbPath);
    console.log('Old database deleted\n');
}

// Try to use better-sqlite3 if available
let Database;
try {
    Database = require('better-sqlite3');
} catch (err) {
    console.error('better-sqlite3 is not installed');
    console.error('Installing better-sqlite3...\n');
    
    const { execSync } = require('child_process');
    try {
        execSync('pnpm add -D better-sqlite3', { stdio: 'inherit' });
        Database = require('better-sqlite3');
    } catch (installErr) {
        console.error('Failed to install better-sqlite3');
        console.error('Please run: pnpm add -D better-sqlite3');
        process.exit(1);
    }
}

// Create database
console.log('Creating database...');
const db = new Database(dbPath);

// Read migration file
const migrationFile = path.join('db', 'migrations', '0000_bored_strong_guy.sql');
if (!fs.existsSync(migrationFile)) {
    console.error(`Migration file not found: ${migrationFile}`);
    process.exit(1);
}

console.log('Applying migration...');
const migrationSql = fs.readFileSync(migrationFile, 'utf8');

// Split SQL by statement separator and execute each statement
const statements = migrationSql
    .split('--> statement-breakpoint')
    .map(s => s.trim())
    .filter(s => s.length > 0);

try {
    db.exec('BEGIN TRANSACTION');
    
    for (const statement of statements) {
        if (statement) {
            db.exec(statement);
        }
    }
    
    db.exec('COMMIT');
    console.log('Tables created successfully\n');
} catch (err) {
    db.exec('ROLLBACK');
    console.error('Failed to create tables:', err.message);
    process.exit(1);
}

// Create views
const viewsFile = path.join('db', 'views.sql');
if (fs.existsSync(viewsFile)) {
    console.log('Creating views...');
    const viewsSql = fs.readFileSync(viewsFile, 'utf8');
    
    try {
        db.exec(viewsSql);
        console.log('Views created successfully\n');
    } catch (err) {
        console.error('Failed to create views:', err.message);
        process.exit(1);
    }
} else {
    console.log('Views file not found, skipping...\n');
}

// Verify tables were created
console.log('Verifying database setup...');
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();

if (tables.length > 0) {
    console.log('Database setup complete!\n');
    console.log('Tables created:');
    tables.forEach(table => {
        console.log(`   - ${table.name}`);
    });
} else {
    console.error('No tables found in database');
    process.exit(1);
}

db.close();

console.log('\nDatabase is ready!');
console.log('You can now run: pnpm dev');
