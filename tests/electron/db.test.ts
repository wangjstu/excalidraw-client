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
