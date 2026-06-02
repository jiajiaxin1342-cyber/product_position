import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.join(process.cwd(), 'data', 'app.db');

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let _db: Database.Database | null = null;

export function getDb() {
  if (_db) return _db;
  _db = new Database(DB_PATH);
  _db.pragma('journal_mode = WAL');
  _db.pragma('foreign_keys = ON');

  // Schema
  _db.exec(`
    CREATE TABLE IF NOT EXISTS folders (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      x REAL NOT NULL,
      y REAL NOT NULL,
      author TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY,
      folder_id TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT DEFAULT '',
      author TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      category TEXT DEFAULT '',
      color TEXT DEFAULT '#888780'
    );

    CREATE TABLE IF NOT EXISTS folder_tags (
      folder_id TEXT NOT NULL,
      tag_id TEXT NOT NULL,
      PRIMARY KEY (folder_id, tag_id),
      FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE CASCADE,
      FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_files_folder ON files(folder_id);
    CREATE INDEX IF NOT EXISTS idx_folder_tags_folder ON folder_tags(folder_id);
  `);

  // Seed default tags if none exist
  const tagCount = _db.prepare('SELECT COUNT(*) as c FROM tags').get() as { c: number };
  if (tagCount.c === 0) {
    const seed = _db.prepare('INSERT INTO tags (id, name, category, color) VALUES (?, ?, ?, ?)');
    const defaults = [
      ['频率', '高频', '#185FA5'],
      ['频率', '低频', '#85B7EB'],
      ['范围', '通用', '#0F6E56'],
      ['范围', '垂直', '#5DCAA5'],
      ['需求', '刚需', '#993C1D'],
      ['需求', '软需', '#F0997B'],
      ['形态', 'AI原生', '#534AB7'],
      ['形态', 'AI增强', '#AFA9EC'],
    ];
    const tx = _db.transaction(() => {
      for (const [cat, name, color] of defaults) {
        seed.run(crypto.randomUUID(), name, cat, color);
      }
    });
    tx();
  }

  return _db;
}

export function uid() {
  return crypto.randomUUID();
}

export function now() {
  return Date.now();
}
