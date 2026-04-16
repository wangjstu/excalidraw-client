import { useCallback } from 'react';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import { useChatStore } from '../../stores/chatStore';
import { useCanvasStore } from '../../stores/canvasStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { parseAIResponse } from '../../services/llmParser';
import { buildSystemPrompt, buildUserMessage } from '../../services/promptBuilder';
import { applyOperationsToCanvas } from './applyOperations';

/** Generate a concise session title from the first user message (≤32 chars). */
function generateTitle(text: string): string {
  // Take the first sentence (split on common sentence-ending punctuation)
  const first = text.split(/[。！？\n.!?]/)[0].trim();
  const candidate = first || text;
  return candidate.length > 32 ? candidate.slice(0, 31) + '…' : candidate;
}

export default function ChatPanel() {
  const { messages, currentSessionId, isLoading, setLoading, addLocalMessage, persistMessage, createNewSession, updateSessionTitle } = useChatStore();
  const elements = useCanvasStore((s) => s.elements);
  const provider = useSettingsStore((s) => s.provider);
  const apiKey = useSettingsStore((s) => s.apiKey);
  const model = useSettingsStore((s) => s.model);
  const baseUrl = useSettingsStore((s) => s.baseUrl);

  const handleSend = useCallback(
    async (text: string) => {
      const isFirstMessage = messages.length === 0;
      let sessionId = currentSessionId;
      if (!sessionId) {
        // Create with placeholder; will be renamed below
        sessionId = await createNewSession('New Chat');
      }

      addLocalMessage(sessionId, 'user', text);
      await persistMessage(sessionId, 'user', text);

      // Auto-rename on first user message
      if (isFirstMessage) {
        updateSessionTitle(sessionId, generateTitle(text));
      }

      setLoading(true);

      try {
        const userMsg = buildUserMessage(text, elements as Record<string, unknown>[]);
        const allMessages = [
          { role: 'system', content: buildSystemPrompt() },
          ...messages.map((m) => ({ role: m.role, content: m.content })),
          { role: 'user', content: userMsg },
        ];

        const config = { provider, apiKey, model, baseUrl: baseUrl || undefined };

        // Derive the request URL (mirrors logic in electron/ipc/llm.ts)
        let resolvedBaseUrl: string;
        if (config.baseUrl) {
          resolvedBaseUrl = config.baseUrl;
        } else if (provider === 'anthropic') {
          resolvedBaseUrl = 'https://api.anthropic.com/v1';
        } else if (provider === 'ollama') {
          resolvedBaseUrl = 'http://localhost:11434/v1';
        } else {
          resolvedBaseUrl = 'https://api.openai.com/v1';
        }
        console.log('[LLM] Request URL:', `${resolvedBaseUrl}/chat/completions`);
        console.log('[LLM] Request body:', { model, messages: allMessages, temperature: 0.7 });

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
    [currentSessionId, messages, elements, provider, apiKey, model, baseUrl, addLocalMessage, persistMessage, setLoading, createNewSession, updateSessionTitle]
  );

  return (
    <div className="flex flex-col bg-white border-r border-gray-200" style={{ width: '360px', minWidth: '320px', maxWidth: '480px' }}>
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
        <div className="w-5 h-5 rounded-md bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        </div>
        <span className="text-sm font-semibold text-gray-800 flex-1">AI Chat</span>
        {model && (
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full truncate max-w-[120px]" title={model}>
            {model}
          </span>
        )}
      </div>

      {/* Messages */}
      <MessageList messages={messages} isLoading={isLoading} />

      {/* Input */}
      <MessageInput onSend={handleSend} disabled={isLoading} />
    </div>
  );
}
