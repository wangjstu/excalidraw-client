import { useEffect } from 'react';
import { useSettingsStore } from '../../stores/settingsStore';
import type { LLMProvider } from '../../types';

interface Props {
  open: boolean;
  onClose: () => void;
}

const PROVIDERS: { value: LLMProvider; label: string }[] = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'ollama', label: 'Ollama (Local)' },
];

const DEFAULT_DIR = '~/.excalidraw-agent';

export default function SettingsDialog({ open, onClose }: Props) {
  const {
    provider, apiKey, model, baseUrl, saveDir,
    setProvider, setApiKey, setModel, setBaseUrl, setSaveDir,
    saveSettings, loadSettings,
  } = useSettingsStore();

  useEffect(() => {
    if (open) loadSettings();
  }, [open, loadSettings]);

  if (!open) return null;

  const handleSave = async () => {
    await saveSettings();
    onClose();
  };

  const handlePickDir = async () => {
    const dir = await window.electronAPI.selectDirectory();
    if (dir) setSaveDir(dir);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-[480px] p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-5 text-gray-900">Settings</h2>

        {/* LLM Provider */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Provider</label>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as LLMProvider)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
          >
            {PROVIDERS.map((p) => (<option key={p.value} value={p.value}>{p.label}</option>))}
          </select>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={provider === 'ollama' ? 'Not required' : 'sk-...'}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Model</label>
          <input
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="gpt-4o, claude-sonnet-4-20250514, llama3..."
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
          />
        </div>

        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-700 mb-1">Base URL <span className="text-gray-400 font-normal">(optional)</span></label>
          <input
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://api.openai.com/v1"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
          />
        </div>

        {/* Divider */}
        <div className="border-t border-gray-100 my-4" />

        {/* Save Directory */}
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Save Directory
            <span className="text-gray-400 font-normal ml-1">— sessions &amp; canvas snapshots</span>
          </label>
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <input
                value={saveDir}
                onChange={(e) => setSaveDir(e.target.value)}
                placeholder={DEFAULT_DIR}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-violet-400 pr-8"
              />
              {saveDir && (
                <button
                  onClick={() => setSaveDir('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg leading-none"
                  title="Reset to default"
                >×</button>
              )}
            </div>
            <button
              onClick={handlePickDir}
              className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border border-gray-300 hover:bg-gray-50 text-gray-700 whitespace-nowrap"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
              </svg>
              Browse
            </button>
          </div>
          <p className="mt-1.5 text-xs text-gray-400">
            Default: <code className="bg-gray-100 px-1 rounded">{DEFAULT_DIR}</code>. Snapshots saved as <code className="bg-gray-100 px-1 rounded">&lt;dir&gt;/snapshots/&lt;sessionId&gt;/v*.excalidraw</code>
          </p>
        </div>

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg border border-gray-300 hover:bg-gray-50">Cancel</button>
          <button onClick={handleSave} className="px-4 py-2 text-sm rounded-lg bg-violet-600 text-white hover:bg-violet-700">Save</button>
        </div>
      </div>
    </div>
  );
}
