import fs from 'fs';
import path from 'path';
import os from 'os';
import { dialog, BrowserWindow } from 'electron';
import type Database from 'better-sqlite3';
import { createDbHandlers } from './db';

const DATA_DIR = path.join(os.homedir(), '.excalidraw-agent', 'snapshots');

export function ensureDataDir(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function createFileHandlers(db: Database.Database) {
  const dbHandlers = createDbHandlers(db);

  return {
    saveSnapshot(sessionId: string, data: string) {
      const sessionDir = path.join(DATA_DIR, sessionId);
      fs.mkdirSync(sessionDir, { recursive: true });
      const existing = dbHandlers.getSnapshots(sessionId);
      const nextVersion = existing.length > 0 ? existing[0].version + 1 : 1;
      const filePath = path.join(sessionDir, `v${nextVersion}.excalidraw`);
      fs.writeFileSync(filePath, data, 'utf-8');
      return dbHandlers.addSnapshot(sessionId, nextVersion, filePath);
    },

    getSnapshots(sessionId: string) {
      return dbHandlers.getSnapshots(sessionId);
    },

    loadSnapshot(filePath: string): string {
      return fs.readFileSync(filePath, 'utf-8');
    },

    async exportFile(data: string): Promise<string | null> {
      const win = BrowserWindow.getFocusedWindow();
      if (!win) return null;
      const result = await dialog.showSaveDialog(win, {
        filters: [{ name: 'Excalidraw', extensions: ['excalidraw'] }],
        defaultPath: 'drawing.excalidraw',
      });
      if (result.canceled || !result.filePath) return null;
      fs.writeFileSync(result.filePath, data, 'utf-8');
      return result.filePath;
    },

    async importFile(): Promise<string | null> {
      const win = BrowserWindow.getFocusedWindow();
      if (!win) return null;
      const result = await dialog.showOpenDialog(win, {
        filters: [{ name: 'Excalidraw', extensions: ['excalidraw'] }],
        properties: ['openFile'],
      });
      if (result.canceled || result.filePaths.length === 0) return null;
      return fs.readFileSync(result.filePaths[0], 'utf-8');
    },
  };
}
