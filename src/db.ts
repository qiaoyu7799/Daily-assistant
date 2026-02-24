import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Ensure the data directory exists
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir);
}

const db = new Database(path.join(dataDir, 'worklog.db'));

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    completed_work TEXT NOT NULL,
    next_day_plan TEXT NOT NULL,
    blockers TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

export interface WorkEntry {
  id: number;
  date: string;
  completed_work: string;
  next_day_plan: string;
  blockers: string;
  created_at: string;
}

export const getEntries = (): WorkEntry[] => {
  return db.prepare('SELECT * FROM entries ORDER BY date DESC, created_at DESC').all() as WorkEntry[];
};

export const createEntry = (entry: Omit<WorkEntry, 'id' | 'created_at'>) => {
  const stmt = db.prepare(`
    INSERT INTO entries (date, completed_work, next_day_plan, blockers)
    VALUES (@date, @completed_work, @next_day_plan, @blockers)
  `);
  return stmt.run(entry);
};

export const updateEntry = (id: number, entry: Partial<WorkEntry>) => {
  const fields = Object.keys(entry).filter(k => k !== 'id' && k !== 'created_at');
  if (fields.length === 0) return;

  const setClause = fields.map(f => `${f} = @${f}`).join(', ');
  const stmt = db.prepare(`UPDATE entries SET ${setClause} WHERE id = @id`);
  return stmt.run({ ...entry, id });
};

export const deleteEntry = (id: number) => {
  return db.prepare('DELETE FROM entries WHERE id = ?').run(id);
};
