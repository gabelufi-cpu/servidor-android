import { apiRequest, ApiError } from './authService';

// All AI calls go to the Amadeus central, which talks to Claude with the user's own key.
// The modules keep sending the chat-completion shape they always used; this adapter turns
// it into one call to /api/ai/complete and returns the same response shape back.
export const LLM_CHAT = 'central://chat';
// Reply model for the assistant's visible answer (higher quality, used rarely).
export const LLM_CHAT_MAIN = 'central://chat/main';

interface ChatMessage {
  role: string;
  content: string;
}

interface ChatBody {
  messages?: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
  response_format?: { type?: string };
  image?: { mimeType: string; data: string };
}

export interface LlmResponse {
  ok: boolean;
  status: number;
  json: () => Promise<any>;
  text: () => Promise<string>;
}

interface AiCompleteResponse {
  text: string;
}

export const llmFetch = async (target: string, init: RequestInit = {}): Promise<LlmResponse> => {
  const parsed: ChatBody = typeof init.body === 'string' ? JSON.parse(init.body) : {};
  const messages = parsed.messages ?? [];

  const body = {
    system: messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n'),
    messages: messages
      .filter((m) => m.role !== 'system')
      .map(({ role, content }) => ({ role, content })),
    maxTokens: parsed.max_tokens,
    temperature: parsed.temperature,
    json: parsed.response_format?.type === 'json_object',
    tier: target === LLM_CHAT_MAIN ? 'main' : 'fast',
    image: parsed.image,
  };

  try {
    const data = await apiRequest<AiCompleteResponse>('POST', '/ai/complete', body);
    const content = data?.text ?? '';
    return {
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content } }] }),
      text: async () => content,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI request failed';
    const status = err instanceof ApiError ? err.status : 0;
    return {
      ok: false,
      status,
      json: async () => ({ error: message }),
      text: async () => message,
    };
  }
};
