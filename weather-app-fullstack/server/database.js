import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '..', 'weather.db');

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

// Create the weather_records table
db.exec(`
  CREATE TABLE IF NOT EXISTS weather_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    location TEXT NOT NULL,
    latitude REAL,
    longitude REAL,
    temperature REAL,
    feels_like REAL,
    temp_min REAL,
    temp_max REAL,
    humidity INTEGER,
    pressure INTEGER,
    wind_speed REAL,
    description TEXT,
    icon TEXT,
    clouds INTEGER,
    visibility INTEGER,
    country TEXT,
    date_start TEXT,
    date_end TEXT,
    queried_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

export default db;
