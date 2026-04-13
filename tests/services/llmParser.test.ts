import { describe, it, expect } from 'vitest';
import { parseAIResponse } from '../../src/services/llmParser';

describe('parseAIResponse', () => {
  it('parses valid JSON response with operations', () => {
    const raw = JSON.stringify({
      message: 'Created a rectangle',
      operations: [
        { action: 'create', elements: [{ type: 'rectangle', x: 100, y: 100, width: 200, height: 100 }] },
      ],
    });
    const result = parseAIResponse(raw);
    expect(result.message).toBe('Created a rectangle');
    expect(result.operations).toHaveLength(1);
    expect(result.operations![0].action).toBe('create');
  });

  it('parses response with message only (no operations)', () => {
    const raw = JSON.stringify({ message: 'Sure, I can help with that.' });
    const result = parseAIResponse(raw);
    expect(result.message).toBe('Sure, I can help with that.');
    expect(result.operations).toBeUndefined();
  });

  it('extracts JSON from markdown code block', () => {
    const raw = 'Here is the result:\n```json\n{"message":"Done","operations":[{"action":"delete","elementIds":["abc"]}]}\n```';
    const result = parseAIResponse(raw);
    expect(result.message).toBe('Done');
    expect(result.operations).toHaveLength(1);
  });

  it('falls back to plain text when no valid JSON', () => {
    const raw = 'I drew a nice rectangle for you.';
    const result = parseAIResponse(raw);
    expect(result.message).toBe('I drew a nice rectangle for you.');
    expect(result.operations).toBeUndefined();
  });
});
