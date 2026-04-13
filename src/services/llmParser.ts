import type { AIResponse } from '../types';

export function parseAIResponse(raw: string): AIResponse {
  const json = tryParseJson(raw) ?? tryExtractJsonFromMarkdown(raw);
  if (json && typeof json.message === 'string') {
    return {
      message: json.message,
      operations: Array.isArray(json.operations) ? json.operations : undefined,
    };
  }
  return { message: raw };
}

function tryParseJson(text: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(text.trim());
    return typeof parsed === 'object' && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
}

function tryExtractJsonFromMarkdown(text: string): Record<string, unknown> | null {
  const match = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (match) {
    return tryParseJson(match[1]);
  }
  return null;
}
