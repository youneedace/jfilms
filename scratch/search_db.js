import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.resolve(__dirname, '..', 'jflix.db');
const db = new Database(dbPath);

console.log('Listing tables in database...');
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
console.log('Tables:', tables.map(t => t.name));

for (const table of tables) {
  const tableName = table.name;
  console.log(`\nScanning table: ${tableName}`);
  try {
    const columns = db.prepare(`PRAGMA table_info(${tableName})`).all();
    const colNames = columns.map(c => c.name);
    // Find rows where any text column contains "Last Act" or "1667198"
    const conditions = [];
    const params = [];
    for (const col of colNames) {
      conditions.push(`${col} LIKE ?`);
      params.push('%Last Act%');
      conditions.push(`${col} LIKE ?`);
      params.push('%1667198%');
    }
    if (conditions.length > 0) {
      const query = `SELECT * FROM ${tableName} WHERE ${conditions.join(' OR ')}`;
      const results = db.prepare(query).all(params);
      if (results.length > 0) {
        console.log(`Found ${results.length} matches in ${tableName}:`, results);
      } else {
        console.log(`No matches in ${tableName}`);
      }
    }
  } catch (err) {
    console.error(`Error scanning table ${tableName}:`, err.message);
  }
}
