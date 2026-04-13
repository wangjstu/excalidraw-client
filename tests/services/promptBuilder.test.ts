import { describe, it, expect } from 'vitest';
import { buildSystemPrompt, buildUserMessage } from '../../src/services/promptBuilder';

describe('promptBuilder', () => {
  it('buildSystemPrompt always requires operations in every response', () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain('operations');
    expect(prompt).toContain('create');
    expect(prompt).toContain('update');
    expect(prompt).toContain('delete');
    expect(prompt).toContain('ALWAYS');
  });

  it('buildUserMessage includes canvas context when elements provided', () => {
    const elements = [{ id: 'el1', type: 'rectangle', x: 0, y: 0, width: 100, height: 50 }];
    const msg = buildUserMessage('Add a label', elements);
    expect(msg).toContain('Add a label');
    expect(msg).toContain('el1');
    expect(msg).toContain('rectangle');
  });

  it('buildUserMessage works without canvas context', () => {
    const msg = buildUserMessage('Draw a flowchart', []);
    expect(msg).toContain('Draw a flowchart');
    expect(msg).toContain('empty');
  });
});
