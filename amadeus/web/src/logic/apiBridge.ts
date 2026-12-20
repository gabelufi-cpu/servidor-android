/**
 * API BRIDGE v1.0
 * ================
 * Electron renderer process'te fetch çağrıları CORS kısıtına takılır.
 * Bu modül:


 *
 * Kullanım: apiBridge yerine fetch() gibi kullanılır.
 * Groq ve Gemini SDK'ların dışında kalan tüm fetch çağrıları buradan geçer.
 */

// The Electron build was removed: every request now goes through the browser's fetch.
export interface BridgeResponse {
  ok: boolean;
  status: number;
  statusText: string;
  json: () => Promise<any>;
  text: () => Promise<string>;
}

export const apiFetch = async (
  url: string,
  options: RequestInit = {}
): Promise<BridgeResponse> => fetch(url, options);
