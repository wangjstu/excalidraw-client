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
