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

function applyScene(elements: unknown[]) {
  const api = (window as unknown as Record<string, unknown>).__excalidrawAPI as {
    updateScene: (scene: Record<string, unknown>) => void;
  } | null;
  if (api) api.updateScene({ elements });
}

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const currentSessionId = useChatStore((s) => s.currentSessionId);
  const createNewSession = useChatStore((s) => s.createNewSession);
  const getSceneData = useCanvasStore((s) => s.getSceneData);

  // On startup: load settings + sessions, then restore last session
  useEffect(() => {
    if (!window.electronAPI) return;

    Promise.all([
      useSettingsStore.getState().loadSettings(),
      useChatStore.getState().loadSessions(),
    ]).then(async () => {
      const sessions = useChatStore.getState().sessions;
      if (sessions.length === 0) return;

      const settings = await window.electronAPI.getSettings();
      const lastId = settings.lastSessionId;
      const target = lastId && sessions.find((s) => s.id === lastId) ? lastId : sessions[0].id;
      await useChatStore.getState().selectSession(target);
    });
  }, []);

  // Restore canvas when active session changes
  useEffect(() => {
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
    const parsed = JSON.parse(data);
    applyScene(parsed.elements || []);
  }, []);

  const handleRestore = useCallback((data: string) => {
    const parsed = JSON.parse(data);
    applyScene(parsed.elements || []);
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
