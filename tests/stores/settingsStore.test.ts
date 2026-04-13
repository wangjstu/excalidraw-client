import { describe, it, expect, beforeEach } from 'vitest';
import { useSettingsStore } from '../../src/stores/settingsStore';

describe('settingsStore', () => {
  beforeEach(() => {
    useSettingsStore.setState({
      provider: 'openai',
      apiKey: '',
      model: 'gpt-4',
      baseUrl: '',
      loaded: false,
    });
  });

  it('has correct default state', () => {
    const state = useSettingsStore.getState();
    expect(state.provider).toBe('openai');
    expect(state.model).toBe('gpt-4');
  });

  it('updates provider', () => {
    useSettingsStore.getState().setProvider('anthropic');
    expect(useSettingsStore.getState().provider).toBe('anthropic');
  });

  it('updates apiKey', () => {
    useSettingsStore.getState().setApiKey('sk-test');
    expect(useSettingsStore.getState().apiKey).toBe('sk-test');
  });

  it('returns LLMConfig', () => {
    useSettingsStore.setState({ provider: 'ollama', model: 'llama3', apiKey: '', baseUrl: 'http://localhost:11434/v1' });
    const config = useSettingsStore.getState().getLLMConfig();
    expect(config.provider).toBe('ollama');
    expect(config.model).toBe('llama3');
  });
});
