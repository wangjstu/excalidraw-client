import { useState, useCallback, useEffect } from 'react';
import TopBar from './TopBar';
import ChatPanel from '../ChatPanel/ChatPanel';
import CanvasWrapper from '../Canvas/CanvasWrapper';
import SessionList from '../History/SessionList';
import VersionTimeline from '../History/VersionTimeline';
import SettingsDialog from '../Settings/SettingsDialog';
import { useChatStore } from '../../stores/chatStore';
import { useCanvasStore } from '../../stores/canvasStore';
import { useSettingsStore } from '../../stores/settingsStore';

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const currentSessionId = useChatStore((s) => s.currentSessionId);
  const createNewSession = useChatStore((s) => s.createNewSession);
  const getSceneData = useCanvasStore((s) => s.getSceneData);

  useEffect(() => {
    useSettingsStore.getState().loadSettings();
    useChatStore.getState().loadSessions();
  }, []);

  // Restore canvas when session changes
  useEffect(() => {
    const applyScene = (elements: unknown[]) => {
      const api = (window as unknown as Record<string, unknown>).__excalidrawAPI as {
        updateScene: (scene: Record<string, unknown>) => void;
      } | null;
      if (api) {
        api.updateScene({ elements });
      }
    };

    if (!currentSessionId || !window.electronAPI) {
      applyScene([]);
      return;
    }

    window.electronAPI.getSnapshots(currentSessionId).then((snapshots) => {
      if (snapshots.length === 0) {
        applyScene([]);
      } else {
        window.electronAPI.loadSnapshot(snapshots[0].filePath).then((data) => {
          try {
            const parsed = JSON.parse(data);
            applyScene(parsed.elements || []);
          } catch {
            applyScene([]);
          }
        });
      }
    });
  }, [currentSessionId]);

  const handleExport = useCallback(async () => {
    if (!window.electronAPI) return;
    await window.electronAPI.exportFile(getSceneData());
  }, [getSceneData]);

  const handleImport = useCallback(async () => {
    if (!window.electronAPI) return;
    const data = await window.electronAPI.importFile();
    if (!data) return;
    const api = (window as unknown as Record<string, unknown>).__excalidrawAPI as {
      updateScene: (scene: Record<string, unknown>) => void;
    } | null;
    if (api) {
      const parsed = JSON.parse(data);
      api.updateScene({ elements: parsed.elements || [] });
    }
  }, []);

  const handleRestore = useCallback((data: string) => {
    const api = (window as unknown as Record<string, unknown>).__excalidrawAPI as {
      updateScene: (scene: Record<string, unknown>) => void;
    } | null;
    if (api) {
      const parsed = JSON.parse(data);
      api.updateScene({ elements: parsed.elements || [] });
    }
  }, []);

  return (
    <div className="flex flex-col h-screen w-screen">
      <TopBar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} onOpenSettings={() => setSettingsOpen(true)} onExport={handleExport} onImport={handleImport} />
      <div className="flex flex-1 overflow-hidden">
        {sidebarOpen && (
          <div className="w-56 border-r border-gray-200 bg-white flex flex-col">
            <SessionList onNewChat={() => createNewSession()} />
            <div className="border-t border-gray-200">
              <VersionTimeline sessionId={currentSessionId} onRestore={handleRestore} />
            </div>
          </div>
        )}
        <ChatPanel />
        <CanvasWrapper />
      </div>
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
