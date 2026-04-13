import OpenAI from 'openai';

interface LLMCallParams {
  provider: string;
  apiKey: string;
  model: string;
  baseUrl?: string;
  messages: { role: string; content: string }[];
}

export async function callLLM(params: LLMCallParams): Promise<string> {
  const { provider, apiKey, model, baseUrl, messages } = params;
  let clientBaseUrl: string;
  switch (provider) {
    case 'anthropic':
      clientBaseUrl = baseUrl || 'https://api.anthropic.com/v1';
      break;
    case 'ollama':
      clientBaseUrl = baseUrl || 'http://localhost:11434/v1';
      break;
    default:
      clientBaseUrl = baseUrl || 'https://api.openai.com/v1';
  }
  const client = new OpenAI({
    apiKey: apiKey || 'ollama',
    baseURL: clientBaseUrl,
  });
  const response = await client.chat.completions.create({
    model,
    messages: messages as OpenAI.ChatCompletionMessageParam[],
    temperature: 0.7,
  });
  return response.choices[0]?.message?.content ?? '';
}
