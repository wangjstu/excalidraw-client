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
  selectDirectory: () => Promise<string | null>;
  exportFile: (data: string) => Promise<string | null>;
  importFile: () => Promise<string | null>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
