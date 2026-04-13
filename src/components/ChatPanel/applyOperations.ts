import type { CanvasOperation, ExcalidrawElementData } from '../../types';

export function applyOperationsToCanvas(operations: CanvasOperation[]): void {
  const api = (window as unknown as Record<string, unknown>).__excalidrawAPI as {
    getSceneElements: () => Record<string, unknown>[];
    updateScene: (scene: Record<string, unknown>) => void;
  } | null;

  if (!api) {
    console.warn('[applyOperations] __excalidrawAPI not available');
    return;
  }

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
          currentElements[idx] = {
            ...currentElements[idx],
            ...op.props,
            version: ((currentElements[idx].version as number) || 1) + 1,
            versionNonce: Math.floor(Math.random() * 1000000000),
            updated: Date.now(),
          };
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
  const now = Date.now();

  // Base fields required by all Excalidraw element types
  const base: Record<string, unknown> = {
    id,
    type: data.type,
    x: data.x,
    y: data.y,
    angle: 0,
    strokeColor: data.strokeColor ?? '#1e1e1e',
    backgroundColor: data.backgroundColor ?? 'transparent',
    fillStyle: data.fillStyle ?? 'hachure',
    strokeWidth: 2,
    strokeStyle: 'solid',
    roughness: 1,
    opacity: 100,
    groupIds: [],
    frameId: null,
    roundness: null,
    seed: Math.floor(Math.random() * 100000),
    version: 1,
    versionNonce: Math.floor(Math.random() * 1000000000),
    isDeleted: false,
    boundElements: [],
    updated: now,
    link: null,
    locked: false,
  };

  // Arrow and line: use points instead of width/height
  if (data.type === 'arrow' || data.type === 'line') {
    const w = data.width ?? 200;
    const h = data.height ?? 0;
    return {
      ...base,
      width: w,
      height: h,
      points: [[0, 0], [w, h]],
      lastCommittedPoint: null,
      startBinding: data.startBinding ?? null,
      endBinding: data.endBinding ?? null,
      startArrowhead: null,
      endArrowhead: data.type === 'arrow' ? 'arrow' : null,
    };
  }

  // Text element
  if (data.type === 'text') {
    const text = data.text ?? '';
    return {
      ...base,
      width: data.width ?? 200,
      height: data.height ?? 30,
      text,
      originalText: text,
      fontSize: data.fontSize ?? 20,
      fontFamily: 1,
      textAlign: 'left',
      verticalAlign: 'top',
      containerId: null,
      lineHeight: 1.25,
      autoResize: true,
    };
  }

  // Rectangle, ellipse, diamond — may have a label
  const shape: Record<string, unknown> = {
    ...base,
    width: data.width ?? 200,
    height: data.height ?? 100,
  };

  // If the AI provides text for a shape, add it as a label (Excalidraw 0.17+)
  if (data.text) {
    shape.label = {
      text: data.text,
      fontSize: data.fontSize ?? 20,
      fontFamily: 1,
      textAlign: 'center',
      verticalAlign: 'middle',
    };
  }

  return shape;
}
