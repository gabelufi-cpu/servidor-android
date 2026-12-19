import type { UserProfile } from '../types';
import { getLang } from '../i18n';

// Client for the Amadeus central server (see ../../server).
// Sessions live in an HttpOnly cookie: this code never sees or stores the session token.
// In development, package.json sets a proxy to the local server; in production set
// REACT_APP_API_URL to the central's address, or serve the web app from the same origin.
const API_BASE = (process.env.REACT_APP_API_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(method: string, path: string, body?: unknown): Promise<T | null> {
  const headers: Record<string, string> = { 'accept-language': getLang() };
  if (body !== undefined) headers['content-type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, translateNetworkError());
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({} as { error?: string }));
  if (!res.ok) throw new ApiError(res.status, data.error || `HTTP ${res.status}`);
  return data as T;
}

function translateNetworkError(): string {
  return getLang() === 'en'
    ? 'Could not reach the Amadeus server.'
    : 'Não foi possível acessar o servidor do Amadeus.';
}

const generateAvatarSvg = (letter: string): string => {
  const charCode = letter.toUpperCase().charCodeAt(0) - 65;
  const colors = ['#06b6d4', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899'];
  const color = colors[Math.abs(charCode) % colors.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#233a38"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-family="Orbitron,sans-serif" font-size="60" fill="${color}">${letter.toUpperCase()}</text></svg>`;
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
};

interface AccountResponse {
  id: number;
  email: string;
}

function toProfile(account: AccountResponse): UserProfile {
  const name = account.email.split('@')[0];
  return {
    name,
    email: account.email,
    picture: generateAvatarSvg(name[0] || '?'),
  };
}

export const login = async (email: string, password: string): Promise<UserProfile> => {
  const account = await apiRequest<AccountResponse>('POST', '/auth/login', { email, password });
  return toProfile(account as AccountResponse);
};

export const register = async (email: string, password: string): Promise<UserProfile> => {
  const account = await apiRequest<AccountResponse>('POST', '/auth/register', { email, password });
  return toProfile(account as AccountResponse);
};

export const logout = async (): Promise<void> => {
  await apiRequest<null>('POST', '/auth/logout');
};

// Returns the signed-in profile, or null when there is no active session.
export const currentProfile = async (): Promise<UserProfile | null> => {
  try {
    const account = await apiRequest<AccountResponse>('GET', '/me');
    return account ? toProfile(account) : null;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null;
    throw err;
  }
};

export const hasAnthropicKey = async (): Promise<boolean> => {
  const settings = await apiRequest<{ anthropicKeyConfigured: boolean }>('GET', '/settings');
  return Boolean(settings?.anthropicKeyConfigured);
};

export const saveAnthropicKey = async (key: string): Promise<void> => {
  await apiRequest<null>('PUT', '/settings/anthropic-key', { key });
};

export const removeAnthropicKey = async (): Promise<void> => {
  await apiRequest<null>('DELETE', '/settings/anthropic-key');
};
