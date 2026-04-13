# Excalidraw Agent Client Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local Electron desktop client combining Excalidraw canvas with AI chat assistant, supporting multiple LLM providers, conversation history, and diagram version snapshots.

**Architecture:** Electron two-process model. Main process handles LLM API calls, SQLite persistence, and file I/O. Renderer process is a React app with Excalidraw canvas + chat sidebar, connected via IPC. Zustand for state management.

**Tech Stack:** Electron, React 18, TypeScript, Vite, @excalidraw/excalidraw, better-sqlite3, Zustand, Tailwind CSS, openai SDK

---

## File Structure

```
excalidraw-agent/
  package.json
  tsconfig.json
  tsconfig.node.json
  vite.config.ts
  electron-builder.yml
  tailwind.config.js
  postcss.config.js
  index.html
  electron/
    main.ts                    # Electron entry, window creation
    preload.ts                 # Context bridge API
    ipc/
      llm.ts                   # LLM API routing handler
      db.ts                    # SQLite CRUD operations
      files.ts                 # File system: snapshots, import/export
    db/
      schema.ts                # Database schema & init
      migrations.ts            # Schema versioning
  src/
    main.tsx                   # React entry
    App.tsx                    # Root layout: sidebar + canvas
    types/
      index.ts                 # All shared types
    stores/
      chatStore.ts             # Messages, sessions
      canvasStore.ts           # Canvas state, elements
      settingsStore.ts         # LLM config, UI prefs
    services/
      llmParser.ts             # Parse AI JSON response → canvas ops
      promptBuilder.ts         # Build system/user prompts with canvas context
    components/
      Layout/
        AppLayout.tsx          # Main layout container
        TopBar.tsx             # Toolbar: session name, model selector, settings
      ChatPanel/
        ChatPanel.tsx          # Chat sidebar container
        MessageList.tsx        # Message display
        MessageInput.tsx       # Text input + send
        MessageBubble.tsx      # Single message rendering
      Canvas/
        CanvasWrapper.tsx      # Excalidraw integration
      Settings/
        SettingsDialog.tsx     # Modal: provider, API key, model, base URL
      History/
        SessionList.tsx        # Left sidebar session list
        VersionTimeline.tsx    # Per-session snapshot list
    styles/
      globals.css              # Tailwind imports + base styles
  tests/
    services/
      llmParser.test.ts
      promptBuilder.test.ts
    stores/
      chatStore.test.ts
      settingsStore.test.ts
    electron/
      db.test.ts
```

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `index.html`, `electron-builder.yml`, `tailwind.config.js`, `postcss.config.js`, `src/styles/globals.css`, `src/main.tsx`, `.gitignore`

- [ ] **Step 1: Initialize npm and install dependencies**

```bash
cd /Users/wangjun/WorkSpace/excalidraw
npm init -y
npm install react react-dom @excalidraw/excalidraw zustand openai better-sqlite3
npm install -D typescript @types/react @types/react-dom @types/better-sqlite3 \
  vite @vitejs/plugin-react electron electron-builder \
  tailwindcss postcss autoprefixer \
  vitest @testing-library/react @testing-library/jest-dom jsdom \
  concurrently wait-on
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"],
      "@electron/*": ["electron/*"]
    }
  },
  "include": ["src", "electron", "tests"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3: Create tsconfig.node.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "moduleResolution": "node",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "dist-electron",
    "rootDir": ".",
    "baseUrl": ".",
    "paths": {
      "@electron/*": ["electron/*"]
    }
  },
  "include": ["electron"]
}
```

- [ ] **Step 4: Create vite.config.ts**

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
  },
  define: {
    'process.env.IS_PREBUILT': 'true',
  },
});
```

- [ ] **Step 5: Create tailwind.config.js and postcss.config.js**

`tailwind.config.js`:
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
};
```

`postcss.config.js`:
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

- [ ] **Step 6: Create index.html**

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Excalidraw Agent</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 7: Create src/styles/globals.css**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  margin: 0;
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

#root {
  width: 100vw;
  height: 100vh;
}
```

- [ ] **Step 8: Create src/main.tsx**

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/globals.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **Step 9: Create placeholder App.tsx**

```tsx
export default function App() {
  return <div className="flex h-screen w-screen bg-gray-50">Excalidraw Agent</div>;
}
```

- [ ] **Step 10: Create .gitignore**

```
node_modules/
dist/
dist-electron/
.vite/
*.db
```

- [ ] **Step 11: Update package.json scripts**

Add to package.json:
```json
{
  "main": "dist-electron/electron/main.js",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "dev:electron": "concurrently \"vite\" \"wait-on http://localhost:5173 && electron .\"",
    "build:electron": "npm run build && electron-builder",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 12: Create electron-builder.yml**

```yaml
appId: com.excalidraw-agent.app
productName: Excalidraw Agent
directories:
  output: release
files:
  - dist/**/*
  - dist-electron/**/*
mac:
  target: dmg
win:
  target: nsis
linux:
  target: AppImage
```

- [ ] **Step 13: Verify dev server starts**

Run: `cd /Users/wangjun/WorkSpace/excalidraw && npm run dev`
Expected: Vite dev server on port 5173 showing "Excalidraw Agent"

- [ ] **Step 14: Commit**

```bash
git add -A
git commit -m "feat: project scaffolding with Electron + Vite + React + Tailwind"
```

---

### Task 2: Shared Types

**Files:**
- Create: `src/types/index.ts`

- [ ] **Step 1: Define all shared types**

```typescript
// LLM Provider types
export type LLMProvider = 'openai' | 'anthropic' | 'ollama';

export interface LLMConfig {
  provider: LLMProvider;
  apiKey: string;
  model: string;
  baseUrl?: string;
}

// Session & messages
export interface Session {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
}

export interface Message {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: number;
}

// Canvas operations from AI
export type CanvasAction = 'create' | 'update' | 'delete';

export interface CreateOperation {
  action: 'create';
  elements: ExcalidrawElementData[];
}

export interface UpdateOperation {
  action: 'update';
  elementId: string;
  props: Record<string, unknown>;
}

export interface DeleteOperation {
  action: 'delete';
  elementIds: string[];
}

export type CanvasOperation = CreateOperation | UpdateOperation | DeleteOperation;

export interface AIResponse {
  message: string;
  operations?: CanvasOperation[];
}

// Excalidraw element data (simplified for AI generation)
export interface ExcalidrawElementData {
  type: 'rectangle' | 'ellipse' | 'diamond' | 'arrow' | 'line' | 'text' | 'freedraw';
  x: number;
  y: number;
  width?: number;
  height?: number;
  text?: string;
  strokeColor?: string;
  backgroundColor?: string;
  fillStyle?: string;
  fontSize?: number;
  startBinding?: { elementId: string };
  endBinding?: { elementId: string };
}

// Snapshot metadata
export interface Snapshot {
  id: string;
  sessionId: string;
  version: number;
  createdAt: number;
  filePath: string;
}

// IPC API exposed to renderer
export interface ElectronAPI {
  // LLM
  sendMessage: (config: LLMConfig, messages: { role: string; content: string }[]) => Promise<string>;
  // DB - Sessions
  getSessions: () => Promise<Session[]>;
  createSession: (title: string) => Promise<Session>;
  deleteSession: (id: string) => Promise<void>;
  updateSessionTitle: (id: string, title: string) => Promise<void>;
  // DB - Messages
  getMessages: (sessionId: string) => Promise<Message[]>;
  addMessage: (sessionId: string, role: string, content: string) => Promise<Message>;
  // Settings
  getSettings: () => Promise<Record<string, string>>;
  setSetting: (key: string, value: string) => Promise<void>;
  // Files
  saveSnapshot: (sessionId: string, data: string) => Promise<Snapshot>;
  getSnapshots: (sessionId: string) => Promise<Snapshot[]>;
  loadSnapshot: (filePath: string) => Promise<string>;
  exportFile: (data: string) => Promise<string | null>;
  importFile: () => Promise<string | null>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/types/index.ts
git commit -m "feat: add shared TypeScript type definitions"
```

---

### Task 3: Database Layer

**Files:**
- Create: `electron/db/schema.ts`, `electron/ipc/db.ts`
- Test: `tests/electron/db.test.ts`

- [ ] **Step 1: Write failing tests for database operations**

`tests/electron/db.test.ts`:
```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { initDatabase } from '../../electron/db/schema';
import { createDbHandlers } from '../../electron/ipc/db';

describe('Database Operations', () => {
  let db: Database.Database;
  let handlers: ReturnType<typeof createDbHandlers>;

  beforeEach(() => {
    db = new Database(':memory:');
    initDatabase(db);
    handlers = createDbHandlers(db);
  });

  afterEach(() => {
    db.close();
  });

  describe('sessions', () => {
    it('creates and retrieves sessions', () => {
      const session = handlers.createSession('Test Session');
      expect(session.title).toBe('Test Session');
      expect(session.id).toBeTruthy();

      const sessions = handlers.getSessions();
      expect(sessions).toHaveLength(1);
      expect(sessions[0].title).toBe('Test Session');
    });

    it('deletes a session and its messages', () => {
      const session = handlers.createSession('To Delete');
      handlers.addMessage(session.id, 'user', 'hello');
      handlers.deleteSession(session.id);

      expect(handlers.getSessions()).toHaveLength(0);
      expect(handlers.getMessages(session.id)).toHaveLength(0);
    });

    it('updates session title', () => {
      const session = handlers.createSession('Old Title');
      handlers.updateSessionTitle(session.id, 'New Title');
      const sessions = handlers.getSessions();
      expect(sessions[0].title).toBe('New Title');
    });
  });

  describe('messages', () => {
    it('adds and retrieves messages for a session', () => {
      const session = handlers.createSession('Chat');
      handlers.addMessage(session.id, 'user', 'Hello');
      handlers.addMessage(session.id, 'assistant', 'Hi there');

      const messages = handlers.getMessages(session.id);
      expect(messages).toHaveLength(2);
      expect(messages[0].role).toBe('user');
      expect(messages[1].role).toBe('assistant');
    });
  });

  describe('settings', () => {
    it('sets and gets settings', () => {
      handlers.setSetting('provider', 'openai');
      handlers.setSetting('model', 'gpt-4');
      const settings = handlers.getSettings();
      expect(settings.provider).toBe('openai');
      expect(settings.model).toBe('gpt-4');
    });

    it('overwrites existing setting', () => {
      handlers.setSetting('model', 'gpt-3.5');
      handlers.setSetting('model', 'gpt-4');
      const settings = handlers.getSettings();
      expect(settings.model).toBe('gpt-4');
    });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/electron/db.test.ts`
Expected: FAIL — modules not found

- [ ] **Step 3: Implement database schema**

`electron/db/schema.ts`:
```typescript
import Database from 'better-sqlite3';

export function initDatabase(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS snapshots (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      version INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );
  `);

  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
}
```

- [ ] **Step 4: Implement database handlers**

`electron/ipc/db.ts`:
```typescript
import Database from 'better-sqlite3';
import crypto from 'crypto';
import type { Session, Message, Snapshot } from '../../src/types';

function uid(): string {
  return crypto.randomUUID();
}

export function createDbHandlers(db: Database.Database) {
  return {
    getSessions(): Session[] {
      return db
        .prepare('SELECT id, title, created_at as createdAt, updated_at as updatedAt FROM sessions ORDER BY updated_at DESC')
        .all() as Session[];
    },

    createSession(title: string): Session {
      const id = uid();
      const now = Date.now();
      db.prepare('INSERT INTO sessions (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)').run(id, title, now, now);
      return { id, title, createdAt: now, updatedAt: now };
    },

    deleteSession(id: string): void {
      db.prepare('DELETE FROM sessions WHERE id = ?').run(id);
    },

    updateSessionTitle(id: string, title: string): void {
      db.prepare('UPDATE sessions SET title = ?, updated_at = ? WHERE id = ?').run(title, Date.now(), id);
    },

    getMessages(sessionId: string): Message[] {
      return db
        .prepare('SELECT id, session_id as sessionId, role, content, created_at as createdAt FROM messages WHERE session_id = ? ORDER BY created_at ASC')
        .all(sessionId) as Message[];
    },

    addMessage(sessionId: string, role: string, content: string): Message {
      const id = uid();
      const now = Date.now();
      db.prepare('INSERT INTO messages (id, session_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)').run(id, sessionId, role, content, now);
      db.prepare('UPDATE sessions SET updated_at = ? WHERE id = ?').run(now, sessionId);
      return { id, sessionId, role: role as Message['role'], content, createdAt: now };
    },

    getSettings(): Record<string, string> {
      const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
      return Object.fromEntries(rows.map((r) => [r.key, r.value]));
    },

    setSetting(key: string, value: string): void {
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
    },

    getSnapshots(sessionId: string): Snapshot[] {
      return db
        .prepare('SELECT id, session_id as sessionId, version, created_at as createdAt, file_path as filePath FROM snapshots WHERE session_id = ? ORDER BY version DESC')
        .all(sessionId) as Snapshot[];
    },

    addSnapshot(sessionId: string, version: number, filePath: string): Snapshot {
      const id = uid();
      const now = Date.now();
      db.prepare('INSERT INTO snapshots (id, session_id, version, created_at, file_path) VALUES (?, ?, ?, ?, ?)').run(id, sessionId, version, now, filePath);
      return { id, sessionId, version, createdAt: now, filePath };
    },
  };
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run tests/electron/db.test.ts`
Expected: All 5 tests PASS

- [ ] **Step 6: Commit**

```bash
git add electron/db/ electron/ipc/db.ts tests/electron/
git commit -m "feat: SQLite database layer with sessions, messages, settings"
```

---

### Task 4: LLM Service & Parser

**Files:**
- Create: `electron/ipc/llm.ts`, `src/services/llmParser.ts`, `src/services/promptBuilder.ts`
- Test: `tests/services/llmParser.test.ts`, `tests/services/promptBuilder.test.ts`

- [ ] **Step 1: Write failing tests for llmParser**

`tests/services/llmParser.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { parseAIResponse } from '../../src/services/llmParser';

describe('parseAIResponse', () => {
  it('parses valid JSON response with operations', () => {
    const raw = JSON.stringify({
      message: 'Created a rectangle',
      operations: [
        { action: 'create', elements: [{ type: 'rectangle', x: 100, y: 100, width: 200, height: 100 }] },
      ],
    });
    const result = parseAIResponse(raw);
    expect(result.message).toBe('Created a rectangle');
    expect(result.operations).toHaveLength(1);
    expect(result.operations![0].action).toBe('create');
  });

  it('parses response with message only (no operations)', () => {
    const raw = JSON.stringify({ message: 'Sure, I can help with that.' });
    const result = parseAIResponse(raw);
    expect(result.message).toBe('Sure, I can help with that.');
    expect(result.operations).toBeUndefined();
  });

  it('extracts JSON from markdown code block', () => {
    const raw = 'Here is the result:\n```json\n{"message":"Done","operations":[{"action":"delete","elementIds":["abc"]}]}\n```';
    const result = parseAIResponse(raw);
    expect(result.message).toBe('Done');
    expect(result.operations).toHaveLength(1);
  });

  it('falls back to plain text when no valid JSON', () => {
    const raw = 'I drew a nice rectangle for you.';
    const result = parseAIResponse(raw);
    expect(result.message).toBe('I drew a nice rectangle for you.');
    expect(result.operations).toBeUndefined();
  });
});
```

- [ ] **Step 2: Write failing tests for promptBuilder**

`tests/services/promptBuilder.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { buildSystemPrompt, buildUserMessage } from '../../src/services/promptBuilder';

describe('promptBuilder', () => {
  it('buildSystemPrompt returns prompt with JSON format instruction', () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain('operations');
    expect(prompt).toContain('create');
    expect(prompt).toContain('update');
    expect(prompt).toContain('delete');
  });

  it('buildUserMessage includes canvas context when elements provided', () => {
    const elements = [{ id: 'el1', type: 'rectangle', x: 0, y: 0, width: 100, height: 50 }];
    const msg = buildUserMessage('Add a label', elements);
    expect(msg).toContain('Add a label');
    expect(msg).toContain('el1');
    expect(msg).toContain('rectangle');
  });

  it('buildUserMessage works without canvas context', () => {
    const msg = buildUserMessage('Draw a flowchart', []);
    expect(msg).toContain('Draw a flowchart');
    expect(msg).toContain('empty');
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run tests/services/`
Expected: FAIL — modules not found

- [ ] **Step 4: Implement llmParser**

`src/services/llmParser.ts`:
```typescript
import type { AIResponse } from '../types';

export function parseAIResponse(raw: string): AIResponse {
  // Try direct JSON parse
  const json = tryParseJson(raw) ?? tryExtractJsonFromMarkdown(raw);

  if (json && typeof json.message === 'string') {
    return {
      message: json.message,
      operations: Array.isArray(json.operations) ? json.operations : undefined,
    };
  }

  return { message: raw };
}

function tryParseJson(text: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(text.trim());
    return typeof parsed === 'object' && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
}

function tryExtractJsonFromMarkdown(text: string): Record<string, unknown> | null {
  const match = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (match) {
    return tryParseJson(match[1]);
  }
  return null;
}
```

- [ ] **Step 5: Implement promptBuilder**

`src/services/promptBuilder.ts`:
```typescript
export function buildSystemPrompt(): string {
  return `You are an Excalidraw drawing assistant. You help users create and modify diagrams on an Excalidraw canvas.

When the user asks you to draw or modify something, respond with a JSON object:

{
  "message": "Human-readable explanation of what you did",
  "operations": [
    {
      "action": "create",
      "elements": [
        {
          "type": "rectangle|ellipse|diamond|arrow|line|text|freedraw",
          "x": 100,
          "y": 100,
          "width": 200,
          "height": 100,
          "text": "optional label",
          "strokeColor": "#000000",
          "backgroundColor": "#ffffff",
          "fillStyle": "solid|hachure|cross-hatch",
          "fontSize": 20
        }
      ]
    },
    {
      "action": "update",
      "elementId": "existing-element-id",
      "props": { "strokeColor": "#ff0000" }
    },
    {
      "action": "delete",
      "elementIds": ["element-id-to-remove"]
    }
  ]
}

Rules:
- Use "operations" only when the user wants to draw or modify the canvas.
- For questions or explanations, just set "message" with no "operations".
- Coordinates: x increases right, y increases down. Start around (100, 100).
- Use reasonable sizes: rectangles ~200x100, text fontSize ~20.
- For flowcharts, space elements ~250px apart vertically.
- Use arrows with startBinding/endBinding to connect shapes.
- Always respond with valid JSON.`;
}

export function buildUserMessage(userText: string, canvasElements: Record<string, unknown>[]): string {
  if (canvasElements.length === 0) {
    return `The canvas is currently empty.\n\nUser request: ${userText}`;
  }

  const summary = canvasElements.map((el) => {
    const e = el as { id: string; type: string; x: number; y: number; width?: number; height?: number; text?: string };
    let desc = `- [${e.id}] ${e.type} at (${Math.round(e.x)}, ${Math.round(e.y)})`;
    if (e.width) desc += ` size ${Math.round(e.width)}x${Math.round(e.height ?? 0)}`;
    if (e.text) desc += ` text="${e.text}"`;
    return desc;
  }).join('\n');

  return `Current canvas elements:\n${summary}\n\nUser request: ${userText}`;
}
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx vitest run tests/services/`
Expected: All tests PASS

- [ ] **Step 7: Implement LLM IPC handler**

`electron/ipc/llm.ts`:
```typescript
import OpenAI from 'openai';

interface LLMCallParams {
  provider: string;
  apiKey: string;
  model: string;
  baseUrl?: string;
  messages: { role: string; content: string }[];
}

export async function callLLM(params: LLMCallParams): Promise<string> {
  const { provider, apiKey, model, baseUrl, messages } = params;

  let clientBaseUrl: string;
  switch (provider) {
    case 'anthropic':
      clientBaseUrl = baseUrl || 'https://api.anthropic.com/v1';
      break;
    case 'ollama':
      clientBaseUrl = baseUrl || 'http://localhost:11434/v1';
      break;
    default:
      clientBaseUrl = baseUrl || 'https://api.openai.com/v1';
  }

  const client = new OpenAI({
    apiKey: apiKey || 'ollama',
    baseURL: clientBaseUrl,
  });

  const response = await client.chat.completions.create({
    model,
    messages: messages as OpenAI.ChatCompletionMessageParam[],
    temperature: 0.7,
  });

  return response.choices[0]?.message?.content ?? '';
}
```

- [ ] **Step 8: Commit**

```bash
git add src/services/ electron/ipc/llm.ts tests/services/
git commit -m "feat: LLM service, response parser, and prompt builder"
```

---

### Task 5: Electron Main Process & IPC

**Files:**
- Create: `electron/main.ts`, `electron/preload.ts`, `electron/ipc/files.ts`

- [ ] **Step 1: Create preload.ts**

```typescript
import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  // LLM
  sendMessage: (config: unknown, messages: unknown) => ipcRenderer.invoke('llm:send', config, messages),
  // Sessions
  getSessions: () => ipcRenderer.invoke('db:getSessions'),
  createSession: (title: string) => ipcRenderer.invoke('db:createSession', title),
  deleteSession: (id: string) => ipcRenderer.invoke('db:deleteSession', id),
  updateSessionTitle: (id: string, title: string) => ipcRenderer.invoke('db:updateSessionTitle', id, title),
  // Messages
  getMessages: (sessionId: string) => ipcRenderer.invoke('db:getMessages', sessionId),
  addMessage: (sessionId: string, role: string, content: string) => ipcRenderer.invoke('db:addMessage', sessionId, role, content),
  // Settings
  getSettings: () => ipcRenderer.invoke('db:getSettings'),
  setSetting: (key: string, value: string) => ipcRenderer.invoke('db:setSetting', key, value),
  // Files
  saveSnapshot: (sessionId: string, data: string) => ipcRenderer.invoke('files:saveSnapshot', sessionId, data),
  getSnapshots: (sessionId: string) => ipcRenderer.invoke('files:getSnapshots', sessionId),
  loadSnapshot: (filePath: string) => ipcRenderer.invoke('files:loadSnapshot', filePath),
  exportFile: (data: string) => ipcRenderer.invoke('files:export', data),
  importFile: () => ipcRenderer.invoke('files:import'),
});
```

- [ ] **Step 2: Create files.ts IPC handler**

`electron/ipc/files.ts`:
```typescript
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
```

- [ ] **Step 3: Create main.ts**

`electron/main.ts`:
```typescript
import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import Database from 'better-sqlite3';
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
  ensureDataDir();
  const db = new Database(dbPath);
  initDatabase(db);

  const dbHandlers = createDbHandlers(db);
  const fileHandlers = createFileHandlers(db);

  // Register IPC handlers — DB
  ipcMain.handle('db:getSessions', () => dbHandlers.getSessions());
  ipcMain.handle('db:createSession', (_, title: string) => dbHandlers.createSession(title));
  ipcMain.handle('db:deleteSession', (_, id: string) => dbHandlers.deleteSession(id));
  ipcMain.handle('db:updateSessionTitle', (_, id: string, title: string) => dbHandlers.updateSessionTitle(id, title));
  ipcMain.handle('db:getMessages', (_, sessionId: string) => dbHandlers.getMessages(sessionId));
  ipcMain.handle('db:addMessage', (_, sessionId: string, role: string, content: string) => dbHandlers.addMessage(sessionId, role, content));
  ipcMain.handle('db:getSettings', () => dbHandlers.getSettings());
  ipcMain.handle('db:setSetting', (_, key: string, value: string) => dbHandlers.setSetting(key, value));

  // Register IPC handlers — Files
  ipcMain.handle('files:saveSnapshot', (_, sessionId: string, data: string) => fileHandlers.saveSnapshot(sessionId, data));
  ipcMain.handle('files:getSnapshots', (_, sessionId: string) => fileHandlers.getSnapshots(sessionId));
  ipcMain.handle('files:loadSnapshot', (_, filePath: string) => fileHandlers.loadSnapshot(filePath));
  ipcMain.handle('files:export', (_, data: string) => fileHandlers.exportFile(data));
  ipcMain.handle('files:import', () => fileHandlers.importFile());

  // Register IPC handlers — LLM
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
```

- [ ] **Step 4: Commit**

```bash
git add electron/
git commit -m "feat: Electron main process with IPC handlers for DB, LLM, files"
```

---

### Task 6: Zustand Stores

**Files:**
- Create: `src/stores/settingsStore.ts`, `src/stores/chatStore.ts`, `src/stores/canvasStore.ts`
- Test: `tests/stores/settingsStore.test.ts`, `tests/stores/chatStore.test.ts`

- [ ] **Step 1: Write failing tests for settingsStore**

`tests/stores/settingsStore.test.ts`:
```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { useSettingsStore } from '../../src/stores/settingsStore';

describe('settingsStore', () => {
  beforeEach(() => {
    useSettingsStore.setState({
      provider: 'openai',
      apiKey: '',
      model: 'gpt-4',
      baseUrl: '',
      loaded: false,
    });
  });

  it('has correct default state', () => {
    const state = useSettingsStore.getState();
    expect(state.provider).toBe('openai');
    expect(state.model).toBe('gpt-4');
  });

  it('updates provider', () => {
    useSettingsStore.getState().setProvider('anthropic');
    expect(useSettingsStore.getState().provider).toBe('anthropic');
  });

  it('updates apiKey', () => {
    useSettingsStore.getState().setApiKey('sk-test');
    expect(useSettingsStore.getState().apiKey).toBe('sk-test');
  });

  it('returns LLMConfig', () => {
    useSettingsStore.setState({ provider: 'ollama', model: 'llama3', apiKey: '', baseUrl: 'http://localhost:11434/v1' });
    const config = useSettingsStore.getState().getLLMConfig();
    expect(config.provider).toBe('ollama');
    expect(config.model).toBe('llama3');
  });
});
```

- [ ] **Step 2: Write failing tests for chatStore**

`tests/stores/chatStore.test.ts`:
```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { useChatStore } from '../../src/stores/chatStore';

describe('chatStore', () => {
  beforeEach(() => {
    useChatStore.setState({
      sessions: [],
      currentSessionId: null,
      messages: [],
      isLoading: false,
    });
  });

  it('has empty initial state', () => {
    const state = useChatStore.getState();
    expect(state.sessions).toHaveLength(0);
    expect(state.currentSessionId).toBeNull();
  });

  it('adds a local message', () => {
    useChatStore.getState().addLocalMessage('s1', 'user', 'hello');
    const state = useChatStore.getState();
    expect(state.messages).toHaveLength(1);
    expect(state.messages[0].content).toBe('hello');
  });

  it('sets loading state', () => {
    useChatStore.getState().setLoading(true);
    expect(useChatStore.getState().isLoading).toBe(true);
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run tests/stores/`
Expected: FAIL — modules not found

- [ ] **Step 4: Implement settingsStore**

`src/stores/settingsStore.ts`:
```typescript
import { create } from 'zustand';
import type { LLMConfig, LLMProvider } from '../types';

interface SettingsState {
  provider: LLMProvider;
  apiKey: string;
  model: string;
  baseUrl: string;
  loaded: boolean;
  setProvider: (provider: LLMProvider) => void;
  setApiKey: (key: string) => void;
  setModel: (model: string) => void;
  setBaseUrl: (url: string) => void;
  getLLMConfig: () => LLMConfig;
  loadSettings: () => Promise<void>;
  saveSettings: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  provider: 'openai',
  apiKey: '',
  model: 'gpt-4',
  baseUrl: '',
  loaded: false,

  setProvider: (provider) => set({ provider }),
  setApiKey: (apiKey) => set({ apiKey }),
  setModel: (model) => set({ model }),
  setBaseUrl: (baseUrl) => set({ baseUrl }),

  getLLMConfig: () => {
    const { provider, apiKey, model, baseUrl } = get();
    return { provider, apiKey, model, baseUrl: baseUrl || undefined };
  },

  loadSettings: async () => {
    if (typeof window === 'undefined' || !window.electronAPI) return;
    const settings = await window.electronAPI.getSettings();
    set({
      provider: (settings.provider as LLMProvider) || 'openai',
      apiKey: settings.apiKey || '',
      model: settings.model || 'gpt-4',
      baseUrl: settings.baseUrl || '',
      loaded: true,
    });
  },

  saveSettings: async () => {
    if (typeof window === 'undefined' || !window.electronAPI) return;
    const { provider, apiKey, model, baseUrl } = get();
    await Promise.all([
      window.electronAPI.setSetting('provider', provider),
      window.electronAPI.setSetting('apiKey', apiKey),
      window.electronAPI.setSetting('model', model),
      window.electronAPI.setSetting('baseUrl', baseUrl),
    ]);
  },
}));
```

- [ ] **Step 5: Implement chatStore**

`src/stores/chatStore.ts`:
```typescript
import { create } from 'zustand';
import type { Session, Message } from '../types';

interface ChatState {
  sessions: Session[];
  currentSessionId: string | null;
  messages: Message[];
  isLoading: boolean;
  setLoading: (loading: boolean) => void;
  loadSessions: () => Promise<void>;
  selectSession: (id: string) => Promise<void>;
  createNewSession: (title?: string) => Promise<string>;
  deleteSession: (id: string) => Promise<void>;
  addLocalMessage: (sessionId: string, role: 'user' | 'assistant', content: string) => void;
  persistMessage: (sessionId: string, role: string, content: string) => Promise<Message>;
}

export const useChatStore = create<ChatState>((set, get) => ({
  sessions: [],
  currentSessionId: null,
  messages: [],
  isLoading: false,

  setLoading: (isLoading) => set({ isLoading }),

  loadSessions: async () => {
    if (!window.electronAPI) return;
    const sessions = await window.electronAPI.getSessions();
    set({ sessions });
  },

  selectSession: async (id) => {
    if (!window.electronAPI) return;
    set({ currentSessionId: id });
    const messages = await window.electronAPI.getMessages(id);
    set({ messages });
  },

  createNewSession: async (title) => {
    if (!window.electronAPI) return '';
    const session = await window.electronAPI.createSession(title || 'New Chat');
    set((state) => ({
      sessions: [session, ...state.sessions],
      currentSessionId: session.id,
      messages: [],
    }));
    return session.id;
  },

  deleteSession: async (id) => {
    if (!window.electronAPI) return;
    await window.electronAPI.deleteSession(id);
    const { currentSessionId } = get();
    set((state) => ({
      sessions: state.sessions.filter((s) => s.id !== id),
      currentSessionId: currentSessionId === id ? null : currentSessionId,
      messages: currentSessionId === id ? [] : state.messages,
    }));
  },

  addLocalMessage: (sessionId, role, content) => {
    const msg: Message = {
      id: crypto.randomUUID(),
      sessionId,
      role,
      content,
      createdAt: Date.now(),
    };
    set((state) => ({ messages: [...state.messages, msg] }));
  },

  persistMessage: async (sessionId, role, content) => {
    return window.electronAPI.addMessage(sessionId, role, content);
  },
}));
```

- [ ] **Step 6: Implement canvasStore**

`src/stores/canvasStore.ts`:
```typescript
import { create } from 'zustand';

interface CanvasState {
  elements: readonly Record<string, unknown>[];
  appState: Record<string, unknown>;
  setElements: (elements: readonly Record<string, unknown>[]) => void;
  setAppState: (appState: Record<string, unknown>) => void;
  getSceneData: () => string;
}

export const useCanvasStore = create<CanvasState>((set, get) => ({
  elements: [],
  appState: {},

  setElements: (elements) => set({ elements }),
  setAppState: (appState) => set({ appState }),

  getSceneData: () => {
    const { elements } = get();
    return JSON.stringify({ type: 'excalidraw', version: 2, elements });
  },
}));
```

- [ ] **Step 7: Run tests to verify they pass**

Run: `npx vitest run tests/stores/`
Expected: All tests PASS

- [ ] **Step 8: Commit**

```bash
git add src/stores/ tests/stores/
git commit -m "feat: Zustand stores for chat, canvas, and settings"
```

---

### Task 7: Excalidraw Canvas Component

**Files:**
- Create: `src/components/Canvas/CanvasWrapper.tsx`

- [ ] **Step 1: Create CanvasWrapper**

```tsx
import { useCallback, useRef } from 'react';
import { Excalidraw } from '@excalidraw/excalidraw';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { useCanvasStore } from '../../stores/canvasStore';

export default function CanvasWrapper() {
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const setElements = useCanvasStore((s) => s.setElements);
  const setAppState = useCanvasStore((s) => s.setAppState);

  const handleChange = useCallback(
    (elements: readonly Record<string, unknown>[], appState: Record<string, unknown>) => {
      setElements(elements);
      setAppState(appState);
    },
    [setElements, setAppState]
  );

  return (
    <div className="flex-1 h-full">
      <Excalidraw
        ref={(api: ExcalidrawImperativeAPI) => {
          apiRef.current = api;
          // Expose for external use (AI operations)
          (window as unknown as Record<string, unknown>).__excalidrawAPI = api;
        }}
        onChange={handleChange}
        theme="light"
      />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Canvas/
git commit -m "feat: Excalidraw canvas wrapper component"
```

---

### Task 8: Chat Panel Components

**Files:**
- Create: `src/components/ChatPanel/ChatPanel.tsx`, `src/components/ChatPanel/MessageList.tsx`, `src/components/ChatPanel/MessageInput.tsx`, `src/components/ChatPanel/MessageBubble.tsx`

- [ ] **Step 1: Create MessageBubble**

```tsx
import type { Message } from '../../types';

interface Props {
  message: Message;
}

export default function MessageBubble({ message }: Props) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3`}>
      <div
        className={`max-w-[85%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
          isUser ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-800'
        }`}
      >
        {message.content}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create MessageList**

```tsx
import { useEffect, useRef } from 'react';
import type { Message } from '../../types';
import MessageBubble from './MessageBubble';

interface Props {
  messages: Message[];
  isLoading: boolean;
}

export default function MessageList({ messages, isLoading }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  return (
    <div className="flex-1 overflow-y-auto p-4">
      {messages.length === 0 && (
        <div className="text-center text-gray-400 mt-20 text-sm">
          Start a conversation to draw with AI
        </div>
      )}
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
      {isLoading && (
        <div className="flex justify-start mb-3">
          <div className="bg-gray-100 rounded-lg px-3 py-2 text-sm text-gray-500">
            Thinking...
          </div>
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
```

- [ ] **Step 3: Create MessageInput**

```tsx
import { useState, useCallback } from 'react';

interface Props {
  onSend: (text: string) => void;
  disabled: boolean;
}

export default function MessageInput({ onSend, disabled }: Props) {
  const [text, setText] = useState('');

  const handleSubmit = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText('');
  }, [text, disabled, onSend]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="border-t border-gray-200 p-3">
      <div className="flex gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe what to draw..."
          disabled={disabled}
          rows={2}
          className="flex-1 resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:opacity-50"
        />
        <button
          onClick={handleSubmit}
          disabled={disabled || !text.trim()}
          className="self-end rounded-lg bg-blue-500 px-4 py-2 text-sm text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Send
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create ChatPanel (container with AI interaction logic)**

```tsx
import { useCallback } from 'react';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import { useChatStore } from '../../stores/chatStore';
import { useCanvasStore } from '../../stores/canvasStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { parseAIResponse } from '../../services/llmParser';
import { buildSystemPrompt, buildUserMessage } from '../../services/promptBuilder';
import { applyOperationsToCanvas } from './applyOperations';

export default function ChatPanel() {
  const { messages, currentSessionId, isLoading, setLoading, addLocalMessage, persistMessage, createNewSession } =
    useChatStore();
  const elements = useCanvasStore((s) => s.elements);
  const config = useSettingsStore((s) => s.getLLMConfig());

  const handleSend = useCallback(
    async (text: string) => {
      let sessionId = currentSessionId;
      if (!sessionId) {
        sessionId = await createNewSession(text.slice(0, 40));
      }

      addLocalMessage(sessionId, 'user', text);
      await persistMessage(sessionId, 'user', text);
      setLoading(true);

      try {
        const userMsg = buildUserMessage(text, elements as Record<string, unknown>[]);
        const allMessages = [
          { role: 'system', content: buildSystemPrompt() },
          ...messages.map((m) => ({ role: m.role, content: m.content })),
          { role: 'user', content: userMsg },
        ];

        const raw = await window.electronAPI.sendMessage(config, allMessages);
        const parsed = parseAIResponse(raw);

        addLocalMessage(sessionId, 'assistant', parsed.message);
        await persistMessage(sessionId, 'assistant', parsed.message);

        if (parsed.operations && parsed.operations.length > 0) {
          applyOperationsToCanvas(parsed.operations);
          // Auto-save snapshot
          const sceneData = useCanvasStore.getState().getSceneData();
          await window.electronAPI.saveSnapshot(sessionId, sceneData);
        }
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error';
        addLocalMessage(sessionId, 'assistant', `Error: ${errorMsg}`);
      } finally {
        setLoading(false);
      }
    },
    [currentSessionId, messages, elements, config, addLocalMessage, persistMessage, setLoading, createNewSession]
  );

  return (
    <div className="flex flex-col h-full w-80 border-r border-gray-200 bg-white">
      <div className="px-4 py-3 border-b border-gray-200 font-semibold text-sm text-gray-700">
        Chat
      </div>
      <MessageList messages={messages} isLoading={isLoading} />
      <MessageInput onSend={handleSend} disabled={isLoading} />
    </div>
  );
}
```

- [ ] **Step 5: Create applyOperations helper**

`src/components/ChatPanel/applyOperations.ts`:
```typescript
import type { CanvasOperation, ExcalidrawElementData } from '../../types';

export function applyOperationsToCanvas(operations: CanvasOperation[]): void {
  const api = (window as unknown as Record<string, unknown>).__excalidrawAPI as {
    getSceneElements: () => Record<string, unknown>[];
    updateScene: (scene: Record<string, unknown>) => void;
  } | null;

  if (!api) return;

  const currentElements = [...api.getSceneElements()];

  for (const op of operations) {
    switch (op.action) {
      case 'create': {
        for (const elData of op.elements) {
          currentElements.push(createExcalidrawElement(elData));
        }
        break;
      }
      case 'update': {
        const idx = currentElements.findIndex((e) => e.id === op.elementId);
        if (idx !== -1) {
          currentElements[idx] = { ...currentElements[idx], ...op.props, version: ((currentElements[idx].version as number) || 1) + 1 };
        }
        break;
      }
      case 'delete': {
        for (const id of op.elementIds) {
          const idx = currentElements.findIndex((e) => e.id === id);
          if (idx !== -1) {
            currentElements[idx] = { ...currentElements[idx], isDeleted: true };
          }
        }
        break;
      }
    }
  }

  api.updateScene({ elements: currentElements });
}

function createExcalidrawElement(data: ExcalidrawElementData): Record<string, unknown> {
  const id = crypto.randomUUID();
  return {
    id,
    type: data.type,
    x: data.x,
    y: data.y,
    width: data.width ?? (data.type === 'text' ? undefined : 200),
    height: data.height ?? (data.type === 'text' ? undefined : 100),
    strokeColor: data.strokeColor ?? '#1e1e1e',
    backgroundColor: data.backgroundColor ?? 'transparent',
    fillStyle: data.fillStyle ?? 'solid',
    strokeWidth: 2,
    roughness: 1,
    opacity: 100,
    angle: 0,
    seed: Math.floor(Math.random() * 100000),
    version: 1,
    isDeleted: false,
    boundElements: null,
    link: null,
    locked: false,
    ...(data.type === 'text'
      ? { text: data.text ?? '', fontSize: data.fontSize ?? 20, fontFamily: 1, textAlign: 'left', verticalAlign: 'top' }
      : {}),
    ...(data.startBinding ? { startBinding: data.startBinding } : {}),
    ...(data.endBinding ? { endBinding: data.endBinding } : {}),
  };
}
```

- [ ] **Step 6: Commit**

```bash
git add src/components/ChatPanel/
git commit -m "feat: chat panel with AI interaction and canvas operation support"
```

---

### Task 9: Settings Dialog

**Files:**
- Create: `src/components/Settings/SettingsDialog.tsx`

- [ ] **Step 1: Create SettingsDialog**

```tsx
import { useEffect } from 'react';
import { useSettingsStore } from '../../stores/settingsStore';
import type { LLMProvider } from '../../types';

interface Props {
  open: boolean;
  onClose: () => void;
}

const PROVIDERS: { value: LLMProvider; label: string }[] = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'ollama', label: 'Ollama (Local)' },
];

export default function SettingsDialog({ open, onClose }: Props) {
  const { provider, apiKey, model, baseUrl, setProvider, setApiKey, setModel, setBaseUrl, saveSettings, loadSettings } =
    useSettingsStore();

  useEffect(() => {
    if (open) loadSettings();
  }, [open, loadSettings]);

  if (!open) return null;

  const handleSave = async () => {
    await saveSettings();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-[440px] p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-4">Settings</h2>

        <label className="block text-sm font-medium text-gray-700 mb-1">Provider</label>
        <select
          value={provider}
          onChange={(e) => setProvider(e.target.value as LLMProvider)}
          className="w-full mb-3 rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          {PROVIDERS.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>

        <label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder={provider === 'ollama' ? 'Not required' : 'sk-...'}
          className="w-full mb-3 rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />

        <label className="block text-sm font-medium text-gray-700 mb-1">Model</label>
        <input
          value={model}
          onChange={(e) => setModel(e.target.value)}
          placeholder="gpt-4, claude-sonnet-4-20250514, llama3..."
          className="w-full mb-3 rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />

        <label className="block text-sm font-medium text-gray-700 mb-1">Base URL (optional)</label>
        <input
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          placeholder="https://api.openai.com/v1"
          className="w-full mb-4 rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg border border-gray-300 hover:bg-gray-50">
            Cancel
          </button>
          <button onClick={handleSave} className="px-4 py-2 text-sm rounded-lg bg-blue-500 text-white hover:bg-blue-600">
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Settings/
git commit -m "feat: settings dialog for LLM provider configuration"
```

---

### Task 10: Session List & Version Timeline

**Files:**
- Create: `src/components/History/SessionList.tsx`, `src/components/History/VersionTimeline.tsx`

- [ ] **Step 1: Create SessionList**

```tsx
import { useEffect } from 'react';
import { useChatStore } from '../../stores/chatStore';

interface Props {
  onNewChat: () => void;
}

export default function SessionList({ onNewChat }: Props) {
  const { sessions, currentSessionId, loadSessions, selectSession, deleteSession } = useChatStore();

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-gray-200">
        <button
          onClick={onNewChat}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50"
        >
          + New Chat
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {sessions.map((session) => (
          <div
            key={session.id}
            onClick={() => selectSession(session.id)}
            className={`flex items-center justify-between px-3 py-2 cursor-pointer text-sm hover:bg-gray-100 ${
              session.id === currentSessionId ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
            }`}
          >
            <span className="truncate flex-1">{session.title}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                deleteSession(session.id);
              }}
              className="ml-2 text-gray-400 hover:text-red-500 text-xs"
            >
              x
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create VersionTimeline**

```tsx
import { useEffect, useState } from 'react';
import type { Snapshot } from '../../types';

interface Props {
  sessionId: string | null;
  onRestore: (data: string) => void;
}

export default function VersionTimeline({ sessionId, onRestore }: Props) {
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);

  useEffect(() => {
    if (!sessionId || !window.electronAPI) {
      setSnapshots([]);
      return;
    }
    window.electronAPI.getSnapshots(sessionId).then(setSnapshots);
  }, [sessionId]);

  if (!sessionId || snapshots.length === 0) {
    return <div className="p-3 text-xs text-gray-400">No snapshots yet</div>;
  }

  const handleRestore = async (filePath: string) => {
    const data = await window.electronAPI.loadSnapshot(filePath);
    onRestore(data);
  };

  return (
    <div className="p-3">
      <div className="text-xs font-medium text-gray-500 mb-2">Versions</div>
      {snapshots.map((snap) => (
        <div
          key={snap.id}
          onClick={() => handleRestore(snap.filePath)}
          className="flex items-center justify-between py-1.5 px-2 text-xs rounded cursor-pointer hover:bg-gray-100"
        >
          <span>v{snap.version}</span>
          <span className="text-gray-400">{new Date(snap.createdAt).toLocaleTimeString()}</span>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/History/
git commit -m "feat: session list and version timeline components"
```

---

### Task 11: Top Bar & App Layout

**Files:**
- Create: `src/components/Layout/TopBar.tsx`, `src/components/Layout/AppLayout.tsx`
- Modify: `src/App.tsx`

- [ ] **Step 1: Create TopBar**

```tsx
import { useSettingsStore } from '../../stores/settingsStore';

interface Props {
  onToggleSidebar: () => void;
  onOpenSettings: () => void;
  onExport: () => void;
  onImport: () => void;
}

export default function TopBar({ onToggleSidebar, onOpenSettings, onExport, onImport }: Props) {
  const { provider, model } = useSettingsStore();

  return (
    <div className="flex items-center justify-between h-10 px-4 border-b border-gray-200 bg-white draggable">
      <div className="flex items-center gap-3 no-drag">
        <button onClick={onToggleSidebar} className="text-gray-500 hover:text-gray-700 text-sm">
          &#9776;
        </button>
        <span className="text-xs text-gray-400">
          {provider} / {model}
        </span>
      </div>
      <div className="flex items-center gap-2 no-drag">
        <button onClick={onImport} className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100">
          Import
        </button>
        <button onClick={onExport} className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100">
          Export
        </button>
        <button onClick={onOpenSettings} className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100">
          Settings
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create AppLayout**

```tsx
import { useState, useCallback, useEffect } from 'react';
import TopBar from './TopBar';
import ChatPanel from '../ChatPanel/ChatPanel';
import CanvasWrapper from '../Canvas/CanvasWrapper';
import SessionList from '../History/SessionList';
import VersionTimeline from '../History/VersionTimeline';
import SettingsDialog from '../Settings/SettingsDialog';
import { useChatStore } from '../../stores/chatStore';
import { useCanvasStore } from '../../stores/canvasStore';
import { useSettingsStore } from '../../stores/settingsStore';

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const currentSessionId = useChatStore((s) => s.currentSessionId);
  const createNewSession = useChatStore((s) => s.createNewSession);
  const getSceneData = useCanvasStore((s) => s.getSceneData);

  useEffect(() => {
    useSettingsStore.getState().loadSettings();
    useChatStore.getState().loadSessions();
  }, []);

  const handleExport = useCallback(async () => {
    if (!window.electronAPI) return;
    await window.electronAPI.exportFile(getSceneData());
  }, [getSceneData]);

  const handleImport = useCallback(async () => {
    if (!window.electronAPI) return;
    const data = await window.electronAPI.importFile();
    if (!data) return;
    const api = (window as unknown as Record<string, unknown>).__excalidrawAPI as {
      updateScene: (scene: Record<string, unknown>) => void;
    } | null;
    if (api) {
      const parsed = JSON.parse(data);
      api.updateScene({ elements: parsed.elements || [] });
    }
  }, []);

  const handleRestore = useCallback((data: string) => {
    const api = (window as unknown as Record<string, unknown>).__excalidrawAPI as {
      updateScene: (scene: Record<string, unknown>) => void;
    } | null;
    if (api) {
      const parsed = JSON.parse(data);
      api.updateScene({ elements: parsed.elements || [] });
    }
  }, []);

  return (
    <div className="flex flex-col h-screen w-screen">
      <TopBar
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        onOpenSettings={() => setSettingsOpen(true)}
        onExport={handleExport}
        onImport={handleImport}
      />
      <div className="flex flex-1 overflow-hidden">
        {sidebarOpen && (
          <div className="w-56 border-r border-gray-200 bg-white flex flex-col">
            <SessionList onNewChat={() => createNewSession()} />
            <div className="border-t border-gray-200">
              <VersionTimeline sessionId={currentSessionId} onRestore={handleRestore} />
            </div>
          </div>
        )}
        <ChatPanel />
        <CanvasWrapper />
      </div>
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
```

- [ ] **Step 3: Update App.tsx**

```tsx
import AppLayout from './components/Layout/AppLayout';

export default function App() {
  return <AppLayout />;
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/Layout/ src/App.tsx
git commit -m "feat: app layout with top bar, sidebar, chat, and canvas"
```

---

### Task 12: Electron Dev Integration & Build Verification

**Files:**
- Modify: `package.json`, `vite.config.ts`

- [ ] **Step 1: Add vite-plugin-electron for dev integration**

```bash
npm install -D vite-plugin-electron vite-plugin-electron-renderer
```

- [ ] **Step 2: Update vite.config.ts for Electron**

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import electron from 'vite-plugin-electron';
import renderer from 'vite-plugin-electron-renderer';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    electron([
      {
        entry: 'electron/main.ts',
        vite: {
          build: {
            outDir: 'dist-electron',
            rollupOptions: {
              external: ['better-sqlite3'],
            },
          },
        },
      },
      {
        entry: 'electron/preload.ts',
        onstart(args) {
          args.reload();
        },
        vite: {
          build: {
            outDir: 'dist-electron',
          },
        },
      },
    ]),
    renderer(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  define: {
    'process.env.IS_PREBUILT': 'true',
  },
});
```

- [ ] **Step 3: Update package.json scripts**

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "build:electron": "npm run build && electron-builder",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 4: Run `npm run dev` and verify Electron window opens**

Run: `npm run dev`
Expected: Electron window opens with Excalidraw canvas, chat sidebar, and session list

- [ ] **Step 5: Run all tests**

Run: `npm test`
Expected: All tests pass

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: Electron dev integration with vite-plugin-electron"
```

---

## Self-Review Checklist

- [x] Spec coverage: all features covered (model selection → Task 9, history → Task 10, versioning → Task 10, canvas-AI sync → Task 8)
- [x] No placeholders: all steps have concrete code
- [x] Type consistency: `LLMConfig`, `Session`, `Message`, `Snapshot`, `CanvasOperation`, `AIResponse` used consistently across tasks
- [x] File paths consistent with file structure
- [x] Build and test verification in Task 12
