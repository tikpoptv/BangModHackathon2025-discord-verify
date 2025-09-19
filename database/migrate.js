#!/usr/bin/env node


const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

require('dotenv').config();
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'bangmodhackathon',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
};

if (process.env.DATABASE_URL) {
  dbConfig.connectionString = process.env.DATABASE_URL;
}

class DatabaseMigrator {
  constructor() {
    this.client = new Client(dbConfig);
    this.migrationsPath = path.join(__dirname, 'migrations');
  }

  async connect() {
    try {
      await this.client.connect();
      console.log('Connected to database successfully');
    } catch (error) {
      console.error('Failed to connect to database:', error.message);
      process.exit(1);
    }
  }

  async disconnect() {
    await this.client.end();
    console.log('Disconnected from database');
  }

  async createMigrationsTable() {
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) UNIQUE NOT NULL,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    
    await this.client.query(createTableQuery);
    console.log('Migrations table ready');
  }

  async getExecutedMigrations() {
    const result = await this.client.query('SELECT filename FROM migrations ORDER BY id');
    return result.rows.map(row => row.filename);
  }

  async getMigrationFiles() {
    const files = fs.readdirSync(this.migrationsPath)
      .filter(file => file.endsWith('.sql'))
      .sort();
    
    return files;
  }

  async executeMigration(filename) {
    const filePath = path.join(this.migrationsPath, filename);
    const sql = fs.readFileSync(filePath, 'utf8');
    
    try {
      await this.client.query('BEGIN');
      await this.client.query(sql);
      await this.client.query('INSERT INTO migrations (filename) VALUES ($1)', [filename]);
      await this.client.query('COMMIT');
      
      console.log(`Executed: ${filename}`);
      return true;
    } catch (error) {
      await this.client.query('ROLLBACK');
      console.error(`Failed to execute ${filename}:`, error.message);
      throw error;
    }
  }

  async migrate() {
    try {
      await this.connect();
      await this.createMigrationsTable();
      
      const executedMigrations = await this.getExecutedMigrations();
      const migrationFiles = await this.getMigrationFiles();
      
      const pendingMigrations = migrationFiles.filter(file => 
        !executedMigrations.includes(file)
      );
      
      if (pendingMigrations.length === 0) {
        console.log('Database is up to date! No pending migrations.');
        return;
      }
      
      console.log(`Found ${pendingMigrations.length} pending migrations:`);
      pendingMigrations.forEach(file => console.log(`  - ${file}`));
      
      for (const filename of pendingMigrations) {
        await this.executeMigration(filename);
      }
      
      console.log('All migrations completed successfully!');
      
    } catch (error) {
      console.error('Migration failed:', error.message);
      process.exit(1);
    } finally {
      await this.disconnect();
    }
  }
}

if (require.main === module) {
  const migrator = new DatabaseMigrator();
  migrator.migrate();
}

module.exports = DatabaseMigrator;
