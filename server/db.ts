import fs from 'node:fs';
import path from 'node:path';
import { createSeedDatabase, type DatabaseState } from './seed.ts';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'agrisaathi-db.json');

let memoryDb: DatabaseState | null = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getDb(): DatabaseState {
  if (memoryDb) return memoryDb;

  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed && Array.isArray(parsed.farmers) && Array.isArray(parsed.products)) {
        memoryDb = parsed;
        return memoryDb;
      }
    }
  } catch {
    // Fall back to clean seed if corrupted
  }

  memoryDb = createSeedDatabase();
  saveDb(memoryDb);
  return memoryDb;
}

export function saveDb(next: DatabaseState): void {
  memoryDb = next;
  try {
    ensureDir();
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('Failed to persist database snapshot:', err);
  }
}

export function resetDb(): DatabaseState {
  const fresh = createSeedDatabase();
  saveDb(fresh);
  return fresh;
}
