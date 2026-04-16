import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { initDatabase } from './db/schema';
import { createDbHandlers } from './ipc/db';
import { createFileHandlers, ensureDataDir } from './ipc/files';
import { callLLM } from './ipc/llm';

let mainWindow: BrowserWindow | null = null;

const dbPath = path.join(app.getPath('userData'), 'excalidraw-agent.db');

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    titleBarStyle: 'hiddenInset',
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  const db = new Database(dbPath);
  initDatabase(db);
  ensureDataDir(db);

  const dbHandlers = createDbHandlers(db);
  const fileHandlers = createFileHandlers(db);

  // DB handlers
  ipcMain.handle('db:getSessions', () => dbHandlers.getSessions());
  ipcMain.handle('db:createSession', (_, title: string) => dbHandlers.createSession(title));
  ipcMain.handle('db:deleteSession', (_, id: string) => dbHandlers.deleteSession(id));
  ipcMain.handle('db:updateSessionTitle', (_, id: string, title: string) => dbHandlers.updateSessionTitle(id, title));
  ipcMain.handle('db:getMessages', (_, sessionId: string) => dbHandlers.getMessages(sessionId));
  ipcMain.handle('db:addMessage', (_, sessionId: string, role: string, content: string) => dbHandlers.addMessage(sessionId, role, content));
  ipcMain.handle('db:getSettings', () => dbHandlers.getSettings());
  ipcMain.handle('db:setSetting', (_, key: string, value: string) => dbHandlers.setSetting(key, value));

  // File handlers
  ipcMain.handle('files:saveSnapshot', (_, sessionId: string, data: string) => fileHandlers.saveSnapshot(sessionId, data));
  ipcMain.handle('files:getSnapshots', (_, sessionId: string) => fileHandlers.getSnapshots(sessionId));
  ipcMain.handle('files:loadSnapshot', (_, filePath: string) => fileHandlers.loadSnapshot(filePath));
  ipcMain.handle('files:selectDir', () => fileHandlers.selectDirectory());
  ipcMain.handle('files:export', (_, data: string) => fileHandlers.exportFile(data));
  ipcMain.handle('files:import', () => fileHandlers.importFile());

  // LLM handler
  ipcMain.handle('llm:send', async (_, config, messages) => {
    return callLLM({ ...config, messages });
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
