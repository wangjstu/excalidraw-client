import { useEffect, useState } from 'react';
import type { Snapshot } from '../../types';

interface Props {
  sessionId: string | null;
  onRestore: (data: string) => void;
}

export default function VersionTimeline({ sessionId, onRestore }: Props) {
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);

  useEffect(() => {
    if (!sessionId || !window.electronAPI) {
      setSnapshots([]);
      return;
    }
    window.electronAPI.getSnapshots(sessionId).then(setSnapshots);
  }, [sessionId]);

  if (!sessionId || snapshots.length === 0) {
    return <div className="p-3 text-xs text-gray-400">No snapshots yet</div>;
  }

  const handleRestore = async (filePath: string) => {
    const data = await window.electronAPI.loadSnapshot(filePath);
    onRestore(data);
  };

  return (
    <div className="p-3">
      <div className="text-xs font-medium text-gray-500 mb-2">Versions</div>
      {snapshots.map((snap) => (
        <div key={snap.id} onClick={() => handleRestore(snap.filePath)} className="flex items-center justify-between py-1.5 px-2 text-xs rounded cursor-pointer hover:bg-gray-100">
          <span>v{snap.version}</span>
          <span className="text-gray-400">{new Date(snap.createdAt).toLocaleTimeString()}</span>
        </div>
      ))}
    </div>
  );
}
