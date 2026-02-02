/**
 * Run schema.sql and seed.sql against PostgreSQL.
 * Requires DATABASE_URL in .env (same as the API server).
 * Creates the database if it doesn't exist.
 * Usage: node run-schema.js
 */

import pg from 'pg';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

let connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('Missing DATABASE_URL in server/.env');
  console.error('Example: postgresql://postgres:YOUR_PASSWORD@localhost:5432/bandz');
  process.exit(1);
}

function getDbName(url) {
  const m = url.match(/\/([^/?]+)(\?|$)/);
  return m ? m[1] : 'bandz';
}

function getBaseUrl(url) {
  return url.replace(/\/([^/?]+)(\?|$)/, '/postgres$2');
}

async function runFile(pool, filename) {
  const filepath = path.join(__dirname, filename);
  const sql = fs.readFileSync(filepath, 'utf8');
  await pool.query(sql);
  console.log('✓', filename);
}

async function main() {
  const dbName = getDbName(connectionString);
  if (dbName !== 'postgres') {
    const baseUrl = getBaseUrl(connectionString);
    const adminPool = new pg.Pool({ connectionString: baseUrl });
    try {
      const r = await adminPool.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
      if (r.rows.length === 0) {
        await adminPool.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`);
        console.log('✓ Created database', dbName);
      }
    } finally {
      await adminPool.end();
    }
  }

  const pool = new pg.Pool({ connectionString });
  try {
    console.log('Running schema and seed...');
    await runFile(pool, 'schema.sql');
    await runFile(pool, 'seed.sql');
    const migrationsDir = path.join(__dirname, 'migrations');
    if (fs.existsSync(migrationsDir)) {
      const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
      for (const f of files) {
        await runFile(pool, path.join('migrations', f));
      }
    }
    console.log('Done.');
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
