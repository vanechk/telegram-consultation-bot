import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
const dataDir = 'data';
export function readJsonFile(filename) {
    const filePath = join(dataDir, filename);
    if (!existsSync(filePath)) {
        return [];
    }
    try {
        const content = readFileSync(filePath, 'utf-8');
        return JSON.parse(content);
    }
    catch (error) {
        console.error(`Error reading ${filename}:`, error);
        return [];
    }
}
export function writeJsonFile(filename, data) {
    const filePath = join(dataDir, filename);
    try {
        writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    }
    catch (error) {
        console.error(`Error writing ${filename}:`, error);
        throw error;
    }
}
export function ensureDataDir() {
    if (!existsSync(dataDir)) {
        const { mkdirSync } = require('fs');
        mkdirSync(dataDir, { recursive: true });
    }
}
//# sourceMappingURL=files.js.map