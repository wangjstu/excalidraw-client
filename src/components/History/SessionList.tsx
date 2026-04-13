import { useEffect } from 'react';
import { useChatStore } from '../../stores/chatStore';

interface Props {
  onNewChat: () => void;
}

export default function SessionList({ onNewChat }: Props) {
  const { sessions, currentSessionId, loadSessions, selectSession, deleteSession } = useChatStore();

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-gray-200">
        <button onClick={onNewChat} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50">+ New Chat</button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {sessions.map((session) => (
          <div key={session.id} onClick={() => selectSession(session.id)} className={`flex items-center justify-between px-3 py-2 cursor-pointer text-sm hover:bg-gray-100 ${session.id === currentSessionId ? 'bg-blue-50 text-blue-700' : 'text-gray-700'}`}>
            <span className="truncate flex-1">{session.title}</span>
            <button onClick={(e) => { e.stopPropagation(); deleteSession(session.id); }} className="ml-2 text-gray-400 hover:text-red-500 text-xs">x</button>
          </div>
        ))}
      </div>
    </div>
  );
}
