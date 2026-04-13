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

export default function SettingsDialog({ open, onClose }: Props) {
  const { provider, apiKey, model, baseUrl, setProvider, setApiKey, setModel, setBaseUrl, saveSettings, loadSettings } = useSettingsStore();

  useEffect(() => {
    if (open) loadSettings();
  }, [open, loadSettings]);

  if (!open) return null;

  const handleSave = async () => {
    await saveSettings();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-[440px] p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-4">Settings</h2>
        <label className="block text-sm font-medium text-gray-700 mb-1">Provider</label>
        <select value={provider} onChange={(e) => setProvider(e.target.value as LLMProvider)} className="w-full mb-3 rounded-lg border border-gray-300 px-3 py-2 text-sm">
          {PROVIDERS.map((p) => (<option key={p.value} value={p.value}>{p.label}</option>))}
        </select>
        <label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
        <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder={provider === 'ollama' ? 'Not required' : 'sk-...'} className="w-full mb-3 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        <label className="block text-sm font-medium text-gray-700 mb-1">Model</label>
        <input value={model} onChange={(e) => setModel(e.target.value)} placeholder="gpt-4, claude-sonnet-4-20250514, llama3..." className="w-full mb-3 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        <label className="block text-sm font-medium text-gray-700 mb-1">Base URL (optional)</label>
        <input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="https://api.openai.com/v1" className="w-full mb-4 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg border border-gray-300 hover:bg-gray-50">Cancel</button>
          <button onClick={handleSave} className="px-4 py-2 text-sm rounded-lg bg-blue-500 text-white hover:bg-blue-600">Save</button>
        </div>
      </div>
    </div>
  );
}
