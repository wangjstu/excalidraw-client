import { useSettingsStore } from '../../stores/settingsStore';

interface Props {
  onToggleSidebar: () => void;
  onOpenSettings: () => void;
  onExport: () => void;
  onImport: () => void;
}

export default function TopBar({ onToggleSidebar, onOpenSettings, onExport, onImport }: Props) {
  const { provider, model } = useSettingsStore();

  return (
    <div className="flex items-center justify-between h-10 px-4 border-b border-gray-200 bg-white" style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}>
      <div className="flex items-center gap-3" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
        <button onClick={onToggleSidebar} className="text-gray-500 hover:text-gray-700 text-sm">&#9776;</button>
        <span className="text-xs text-gray-400">{provider} / {model}</span>
      </div>
      <div className="flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
        <button onClick={onImport} className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100">Import</button>
        <button onClick={onExport} className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100">Export</button>
        <button onClick={onOpenSettings} className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100">Settings</button>
      </div>
    </div>
  );
}
