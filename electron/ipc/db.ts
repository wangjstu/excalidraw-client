import Database from 'better-sqlite3';
import crypto from 'crypto';
import type { Session, Message, Snapshot } from '../../src/types';

function uid(): string {
  return crypto.randomUUID();
}

export function createDbHandlers(db: Database.Database) {
  return {
    getSessions(): Session[] {
      return db.prepare('SELECT id, title, created_at as createdAt, updated_at as updatedAt FROM sessions ORDER BY updated_at DESC').all() as Session[];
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
      return db.prepare('SELECT id, session_id as sessionId, role, content, created_at as createdAt FROM messages WHERE session_id = ? ORDER BY created_at ASC').all(sessionId) as Message[];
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
      return db.prepare('SELECT id, session_id as sessionId, version, created_at as createdAt, file_path as filePath FROM snapshots WHERE session_id = ? ORDER BY version DESC').all(sessionId) as Snapshot[];
    },
    addSnapshot(sessionId: string, version: number, filePath: string): Snapshot {
      const id = uid();
      const now = Date.now();
      db.prepare('INSERT INTO snapshots (id, session_id, version, created_at, file_path) VALUES (?, ?, ?, ?, ?)').run(id, sessionId, version, now, filePath);
      return { id, sessionId, version, createdAt: now, filePath };
    },
  };
}
