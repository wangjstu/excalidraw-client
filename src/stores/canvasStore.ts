import { create } from 'zustand';

interface CanvasState {
  elements: readonly Record<string, unknown>[];
  setElements: (elements: readonly Record<string, unknown>[]) => void;
  getSceneData: () => string;
}

export const useCanvasStore = create<CanvasState>((set, get) => ({
  elements: [],
  setElements: (elements) => set({ elements }),
  getSceneData: () => {
    const { elements } = get();
    return JSON.stringify({ type: 'excalidraw', version: 2, elements });
  },
}));
