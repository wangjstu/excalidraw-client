import { useCallback } from 'react';
import { Excalidraw } from '@excalidraw/excalidraw';
import { useCanvasStore } from '../../stores/canvasStore';

export default function CanvasWrapper() {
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
        excalidrawAPI={(api) => {
          (window as unknown as Record<string, unknown>).__excalidrawAPI = api;
        }}
        onChange={handleChange}
        theme="light"
      />
    </div>
  );
}
