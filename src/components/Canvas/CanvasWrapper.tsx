import { useCallback, useRef } from 'react';
import { Excalidraw } from '@excalidraw/excalidraw';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { useCanvasStore } from '../../stores/canvasStore';

export default function CanvasWrapper() {
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const setElements = useCanvasStore((s) => s.setElements);

  const handleChange = useCallback(
    (elements: readonly Record<string, unknown>[]) => {
      setElements(elements);
    },
    [setElements]
  );

  return (
    <div style={{ flex: 1, height: '100%', position: 'relative' }}>
      <Excalidraw
        ref={(api: ExcalidrawImperativeAPI) => {
          apiRef.current = api;
          (window as unknown as Record<string, unknown>).__excalidrawAPI = api;
        }}
        onChange={handleChange}
        theme="light"
      />
    </div>
  );
}
