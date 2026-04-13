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
