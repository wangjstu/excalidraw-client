import { create } from 'zustand';
import type { LLMConfig, LLMProvider } from '../types';

interface SettingsState {
  provider: LLMProvider;
  apiKey: string;
  model: string;
  baseUrl: string;
  saveDir: string;
  loaded: boolean;
  setProvider: (provider: LLMProvider) => void;
  setApiKey: (key: string) => void;
  setModel: (model: string) => void;
  setBaseUrl: (url: string) => void;
  setSaveDir: (dir: string) => void;
  getLLMConfig: () => LLMConfig;
  loadSettings: () => Promise<void>;
  saveSettings: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  provider: 'openai',
  apiKey: '',
  model: 'gpt-4',
  baseUrl: '',
  saveDir: '',
  loaded: false,
  setProvider: (provider) => set({ provider }),
  setApiKey: (apiKey) => set({ apiKey }),
  setModel: (model) => set({ model }),
  setBaseUrl: (baseUrl) => set({ baseUrl }),
  setSaveDir: (saveDir) => set({ saveDir }),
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
      saveDir: settings.saveDir || '',
      loaded: true,
    });
  },
  saveSettings: async () => {
    if (typeof window === 'undefined' || !window.electronAPI) return;
    const { provider, apiKey, model, baseUrl, saveDir } = get();
    await Promise.all([
      window.electronAPI.setSetting('provider', provider),
      window.electronAPI.setSetting('apiKey', apiKey),
      window.electronAPI.setSetting('model', model),
      window.electronAPI.setSetting('baseUrl', baseUrl),
      window.electronAPI.setSetting('saveDir', saveDir),
    ]);
  },
}));
