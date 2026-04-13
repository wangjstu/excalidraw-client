import { create } from 'zustand';
import type { Session, Message } from '../types';
import { useCanvasStore } from './canvasStore';

function saveCurrentCanvasSnapshot(sessionId: string | null) {
  if (!sessionId || !window.electronAPI) return;
  const sceneData = useCanvasStore.getState().getSceneData();
  const elements = JSON.parse(sceneData).elements as unknown[];
  if (elements.length === 0) return;
  window.electronAPI.saveSnapshot(sessionId, sceneData).catch(() => {});
}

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
    saveCurrentCanvasSnapshot(get().currentSessionId);
    set({ currentSessionId: id });
    const messages = await window.electronAPI.getMessages(id);
    set({ messages });
  },
  createNewSession: async (title) => {
    if (!window.electronAPI) return '';
    saveCurrentCanvasSnapshot(get().currentSessionId);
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
