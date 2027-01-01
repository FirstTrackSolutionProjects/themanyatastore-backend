import fs from 'fs';
import path from 'path';

// Resolved from process.cwd() so it works in both `npm run dev` (src/) and `npm start` (dist/)
const DATA_DIR = path.join(process.cwd(), 'src', 'data');

export function readJson<T>(filename: string): T[] {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) {
    return [];
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw || '[]') as T[];
}

export function writeJson<T>(filename: string, data: T[]): void {
  const filePath = path.join(DATA_DIR, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf-8');
}

export function getNextId(items: Array<{ id: number }>): number {
  if (!Array.isArray(items) || items.length === 0) return 1;
  return Math.max(...items.map((item) => Number(item.id) || 0)) + 1;
}
