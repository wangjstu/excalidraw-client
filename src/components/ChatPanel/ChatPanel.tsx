import { useCallback } from 'react';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import { useChatStore } from '../../stores/chatStore';
import { useCanvasStore } from '../../stores/canvasStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { parseAIResponse } from '../../services/llmParser';
import { buildSystemPrompt, buildUserMessage } from '../../services/promptBuilder';
import { applyOperationsToCanvas } from './applyOperations';

export default function ChatPanel() {
  const { messages, currentSessionId, isLoading, setLoading, addLocalMessage, persistMessage, createNewSession } = useChatStore();
  const elements = useCanvasStore((s) => s.elements);
  const provider = useSettingsStore((s) => s.provider);
  const apiKey = useSettingsStore((s) => s.apiKey);
  const model = useSettingsStore((s) => s.model);
  const baseUrl = useSettingsStore((s) => s.baseUrl);

  const handleSend = useCallback(
    async (text: string) => {
      let sessionId = currentSessionId;
      if (!sessionId) {
        sessionId = await createNewSession(text.slice(0, 40));
      }

      addLocalMessage(sessionId, 'user', text);
      await persistMessage(sessionId, 'user', text);
      setLoading(true);

      try {
        const userMsg = buildUserMessage(text, elements as Record<string, unknown>[]);
        const allMessages = [
          { role: 'system', content: buildSystemPrompt() },
          ...messages.map((m) => ({ role: m.role, content: m.content })),
          { role: 'user', content: userMsg },
        ];

        const config = { provider, apiKey, model, baseUrl: baseUrl || undefined };
        const raw = await window.electronAPI.sendMessage(config, allMessages);
        console.log('[AI raw response]', raw);
        const parsed = parseAIResponse(raw);
        console.log('[AI parsed]', parsed);

        addLocalMessage(sessionId, 'assistant', parsed.message);
        await persistMessage(sessionId, 'assistant', parsed.message);

        if (parsed.operations && parsed.operations.length > 0) {
          console.log('[applying operations]', parsed.operations);
          applyOperationsToCanvas(parsed.operations);
          const sceneData = useCanvasStore.getState().getSceneData();
          await window.electronAPI.saveSnapshot(sessionId, sceneData);
        }
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error';
        addLocalMessage(sessionId, 'assistant', `Error: ${errorMsg}`);
      } finally {
        setLoading(false);
      }
    },
    [currentSessionId, messages, elements, provider, apiKey, model, baseUrl, addLocalMessage, persistMessage, setLoading, createNewSession]
  );

  return (
    <div className="flex flex-col h-full w-80 border-r border-gray-200 bg-white">
      <div className="px-4 py-3 border-b border-gray-200 font-semibold text-sm text-gray-700">Chat</div>
      <MessageList messages={messages} isLoading={isLoading} />
      <MessageInput onSend={handleSend} disabled={isLoading} />
    </div>
  );
}
