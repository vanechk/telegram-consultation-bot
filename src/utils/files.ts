import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

const dataDir = 'data';

export function readJsonFile<T>(filename: string): T {
  const filePath = join(dataDir, filename);
  if (!existsSync(filePath)) {
    return [] as T;
  }
  try {
    const content = readFileSync(filePath, 'utf-8');
    return JSON.parse(content) as T;
  } catch (error) {
    console.error(`Error reading ${filename}:`, error);
    return [] as T;
  }
}

export function writeJsonFile<T>(filename: string, data: T): void {
  const filePath = join(dataDir, filename);
  try {
    writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error(`Error writing ${filename}:`, error);
    throw error;
  }
}

export function ensureDataDir(): void {
  if (!existsSync(dataDir)) {
    const { mkdirSync } = require('fs');
    mkdirSync(dataDir, { recursive: true });
  }
}
