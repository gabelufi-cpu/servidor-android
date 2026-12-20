'use strict';

const { askClaude } = require('./claude');
const {
  hashPassword,
  verifyPassword,
  encryptSecret,
  decryptSecret,
  newToken,
  sha256,
} = require('./crypto');
const { pickLang, t } = require('./i18n');

const COOKIE = 'amadeus_session';
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_BODY = 64 * 1024;
const MAX_AI_BODY = 8 * 1024 * 1024; // room for an attached image
const AI_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_MESSAGE = 4000;
const MAX_MEMORY = 50000;
const HISTORY_LIMIT = 20;
const AI_MAX_MESSAGES = 40;
const AI_MAX_CHARS = 40000;
const AI_WINDOW_MS = 60 * 1000;
const JSON_RULE =
  'Responda somente com um objeto JSON válido, sem texto antes ou depois e sem cercas de código.';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ANTHROPIC_KEY_RE = /^sk-ant-[A-Za-z0-9_-]{20,}$/;

// Used when the e-mail does not exist, so response time does not reveal accounts.
const DUMMY_HASH = hashPassword('timing-control-password');

// `key` is a message key (see i18n.js), translated per request language.
class HttpError extends Error {
  constructor(status, key) {
    super(key);
    this.status = status;
    this.key = key;
  }
}

function readBody(req, maxBytes = MAX_BODY) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new HttpError(413, 'err.body_too_large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function readJson(req, maxBytes = MAX_BODY) {
  const type = String(req.headers['content-type'] || '').split(';')[0].trim();
  if (type !== 'application/json') throw new HttpError(415, 'err.unsupported_media_type');
  const text = await readBody(req, maxBytes);
  let body;
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    throw new HttpError(400, 'err.invalid_json');
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'err.body_must_be_object');
  }
  return body;
}

function send(res, status, body, extraHeaders = {}) {
  const headers = {
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...extraHeaders,
  };
  if (body === undefined) {
    res.writeHead(status, headers);
    res.end();
    return;
  }
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', ...headers });
  res.end(JSON.stringify(body));
}

function readCookie(header, name) {
  for (const part of String(header || '').split(';')) {
    const index = part.indexOf('=');
    if (index > 0 && part.slice(0, index).trim() === name) {
      return decodeURIComponent(part.slice(index + 1).trim());
    }
  }
  return null;
}

function buildSystemPrompt(lang, assistantName, memory) {
  let prompt = t(lang, 'prompt.intro', { name: assistantName });
  if (memory.trim()) {
    const tag = t(lang, 'prompt.memory_tag');
    prompt +=
      `\n\n<${tag}>\n${memory}\n</${tag}>\n` +
      t(lang, 'prompt.memory_rule', { tag });
  }
  return prompt;
}

function createApp({
  db,
  masterKey,
  fetchImpl = fetch,
  model = 'claude-sonnet-5-5',
  aiModel = model,
  aiRateLimit = 60,
  assistantName = 'Amadeus',
  secureCookies = true,
}) {
  const q = {
    userByEmail: db.prepare('SELECT id, email, password_hash FROM users WHERE email = ?'),
    insertUser: db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)'),
    insertSession: db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)'),
    sessionUser: db.prepare(
      'SELECT u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?'
    ),
    deleteSession: db.prepare('DELETE FROM sessions WHERE token_hash = ?'),
    getKey: db.prepare("SELECT secret FROM api_keys WHERE user_id = ? AND provider = 'anthropic'"),
    upsertKey: db.prepare(
      "INSERT INTO api_keys (user_id, provider, secret) VALUES (?, 'anthropic', ?) " +
        'ON CONFLICT(user_id, provider) DO UPDATE SET secret = excluded.secret'
    ),
    deleteKey: db.prepare("DELETE FROM api_keys WHERE user_id = ? AND provider = 'anthropic'"),
    getMemory: db.prepare('SELECT content FROM memory WHERE user_id = ?'),
    upsertMemory: db.prepare(
      "INSERT INTO memory (user_id, content, updated_at) VALUES (?, ?, datetime('now')) " +
        'ON CONFLICT(user_id) DO UPDATE SET content = excluded.content, updated_at = excluded.updated_at'
    ),
    insertMessage: db.prepare('INSERT INTO messages (user_id, role, content) VALUES (?, ?, ?)'),
    recentMessages: db.prepare(
      'SELECT role, content FROM (SELECT id, role, content FROM messages WHERE user_id = ? ORDER BY id DESC LIMIT ?) ORDER BY id ASC'
    ),
  };

  // Simple per-user limit on AI calls, counted in fixed one-minute windows.
  const aiWindows = new Map();
  function consumeAiQuota(userId) {
    const now = Date.now();
    const entry = aiWindows.get(userId);
    if (!entry || entry.resetAt <= now) {
      aiWindows.set(userId, { count: 1, resetAt: now + AI_WINDOW_MS });
      return true;
    }
    if (entry.count >= aiRateLimit) return false;
    entry.count += 1;
    return true;
  }

  function normEmail(value) {
    return String(value || '').trim().toLowerCase();
  }

  function currentUser(req) {
    const token = readCookie(req.headers.cookie, COOKIE);
    if (!token) return null;
    return q.sessionUser.get(sha256(token), Date.now()) || null;
  }

  function requireUser(req) {
    const user = currentUser(req);
    if (!user) throw new HttpError(401, 'err.unauthenticated');
    return user;
  }

  function startSession(res, userId) {
    const token = newToken();
    q.insertSession.run(sha256(token), userId, Date.now() + SESSION_MS);
    const parts = [
      `${COOKIE}=${token}`,
      'Path=/api',
      'HttpOnly',
      'SameSite=Strict',
      `Max-Age=${SESSION_MS / 1000}`,
    ];
    if (secureCookies) parts.push('Secure');
    res.setHeader('set-cookie', parts.join('; '));
  }

  function endSession(req, res) {
    const token = readCookie(req.headers.cookie, COOKIE);
    if (token) q.deleteSession.run(sha256(token));
    const parts = [`${COOKIE}=`, 'Path=/api', 'HttpOnly', 'SameSite=Strict', 'Max-Age=0'];
    if (secureCookies) parts.push('Secure');
    res.setHeader('set-cookie', parts.join('; '));
  }

  function register(body, res) {
    const email = normEmail(body.email);
    const password = String(body.password || '');
    if (!EMAIL_RE.test(email)) throw new HttpError(400, 'err.invalid_email');
    if (password.length < 8 || password.length > 256) {
      throw new HttpError(400, 'err.password_length');
    }
    if (q.userByEmail.get(email)) throw new HttpError(409, 'err.account_unavailable');
    const info = q.insertUser.run(email, hashPassword(password));
    const id = Number(info.lastInsertRowid);
    startSession(res, id);
    return [201, { id, email }];
  }

  function login(body, res) {
    const email = normEmail(body.email);
    const password = String(body.password || '');
    const user = q.userByEmail.get(email);
    const ok = user
      ? verifyPassword(password, user.password_hash)
      : (verifyPassword(password, DUMMY_HASH), false);
    if (!ok) throw new HttpError(401, 'err.invalid_credentials');
    startSession(res, Number(user.id));
    return [200, { id: Number(user.id), email: user.email }];
  }

  function getSettings(user) {
    return [200, { anthropicKeyConfigured: Boolean(q.getKey.get(user.id)) }];
  }

  function setAnthropicKey(user, body) {
    const key = String(body.key || '').trim();
    if (!ANTHROPIC_KEY_RE.test(key)) throw new HttpError(400, 'err.invalid_key_format');
    q.upsertKey.run(user.id, encryptSecret(key, masterKey));
    return [204];
  }

  function removeAnthropicKey(user) {
    q.deleteKey.run(user.id);
    return [204];
  }

  function getMemory(user) {
    const row = q.getMemory.get(user.id);
    return [200, { content: row ? row.content : '' }];
  }

  function putMemory(user, body) {
    if (typeof body.content !== 'string') throw new HttpError(400, 'err.content_must_be_text');
    if (body.content.length > MAX_MEMORY) throw new HttpError(400, 'err.memory_too_large');
    q.upsertMemory.run(user.id, body.content);
    return [204];
  }

  function listMessages(user) {
    return [200, { messages: q.recentMessages.all(user.id, 50) }];
  }

  async function chat(user, body, lang) {
    const message = String(body.message || '').trim();
    if (!message) throw new HttpError(400, 'err.empty_message');
    if (message.length > MAX_MESSAGE) throw new HttpError(400, 'err.message_too_long');

    const keyRow = q.getKey.get(user.id);
    if (!keyRow) throw new HttpError(400, 'err.key_required');
    const apiKey = decryptSecret(keyRow.secret, masterKey);

    const memoryRow = q.getMemory.get(user.id);
    const system = buildSystemPrompt(lang, assistantName, memoryRow ? memoryRow.content : '');

    // The Messages API requires the conversation to start with the user.
    const history = q.recentMessages.all(user.id, HISTORY_LIMIT);
    while (history.length && history[0].role !== 'user') history.shift();
    const messages = [...history, { role: 'user', content: message }];

    let reply;
    try {
      reply = await askClaude({ apiKey, model, system, messages, fetchImpl });
    } catch (err) {
      if (err.status === 401 || err.status === 403) throw new HttpError(400, 'err.key_rejected');
      throw new HttpError(502, 'err.claude_failed');
    }

    q.insertMessage.run(user.id, 'user', message);
    q.insertMessage.run(user.id, 'assistant', reply);
    return [200, { reply }];
  }

  // Generic completion used by the app's internal modules. The browser sends
  // only the prompt and messages; the key and the model stay on the server.
  async function aiComplete(user, body) {
    if (!consumeAiQuota(user.id)) throw new HttpError(429, 'err.rate_limited');

    const keyRow = q.getKey.get(user.id);
    if (!keyRow) throw new HttpError(400, 'err.key_required');

    const system = typeof body.system === 'string' ? body.system : '';
    const messages = Array.isArray(body.messages) ? body.messages : [];
    if (messages.length === 0 || messages.length > AI_MAX_MESSAGES) {
      throw new HttpError(400, 'err.invalid_messages');
    }
    if (messages[0].role !== 'user') throw new HttpError(400, 'err.invalid_messages');

    const image = body.image;
    if (image !== undefined) {
      if (!image || !AI_IMAGE_TYPES.includes(image.mimeType) || typeof image.data !== 'string') {
        throw new HttpError(400, 'err.invalid_image');
      }
    }

    let total = system.length;
    for (const m of messages) {
      if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') {
        throw new HttpError(400, 'err.invalid_messages');
      }
      total += m.content.length;
    }
    if (total > AI_MAX_CHARS) throw new HttpError(400, 'err.prompt_too_large');

    const maxTokens = Math.min(Math.max(Number(body.maxTokens) || 300, 1), 2048);
    const temperature =
      typeof body.temperature === 'number' ? Math.min(Math.max(body.temperature, 0), 1) : undefined;
    const finalSystem = body.json === true ? `${system}\n\n${JSON_RULE}` : system;
    // 'main' is the reply model; anything else uses the cheaper internal model.
    const selectedModel = body.tier === 'main' ? model : aiModel;
    const apiKey = decryptSecret(keyRow.secret, masterKey);

    const apiMessages = messages.map(({ role, content }) => ({ role, content }));
    if (image) {
      const last = apiMessages[apiMessages.length - 1];
      if (last.role !== 'user') throw new HttpError(400, 'err.invalid_messages');
      last.content = [
        { type: 'image', source: { type: 'base64', media_type: image.mimeType, data: image.data } },
        { type: 'text', text: last.content },
      ];
    }

    let text;
    try {
      text = await askClaude({
        apiKey,
        model: selectedModel,
        system: finalSystem,
        messages: apiMessages,
        maxTokens,
        temperature,
        fetchImpl,
      });
    } catch (err) {
      if (err.status === 401 || err.status === 403) throw new HttpError(400, 'err.key_rejected');
      if (err.status === 429) throw new HttpError(429, 'err.rate_limited');
      throw new HttpError(502, 'err.claude_failed');
    }
    return [200, { text }];
  }

  return async function handle(req, res) {
    const lang = pickLang(req.headers['accept-language']);
    try {
      const url = new URL(req.url, 'http://localhost');
      const { pathname } = url;
      const method = req.method;

      if (!pathname.startsWith('/api/')) throw new HttpError(404, 'err.not_found');

      if (method === 'POST' && pathname === '/api/auth/register') {
        const [status, body] = register(await readJson(req), res);
        return send(res, status, body);
      }
      if (method === 'POST' && pathname === '/api/auth/login') {
        const [status, body] = login(await readJson(req), res);
        return send(res, status, body);
      }
      if (method === 'POST' && pathname === '/api/auth/logout') {
        endSession(req, res);
        return send(res, 204);
      }
      if (method === 'GET' && pathname === '/api/me') {
        const user = requireUser(req);
        return send(res, 200, { id: user.id, email: user.email });
      }
      if (method === 'GET' && pathname === '/api/settings') {
        const [status, body] = getSettings(requireUser(req));
        return send(res, status, body);
      }
      if (method === 'PUT' && pathname === '/api/settings/anthropic-key') {
        const user = requireUser(req);
        const [status] = setAnthropicKey(user, await readJson(req));
        return send(res, status);
      }
      if (method === 'DELETE' && pathname === '/api/settings/anthropic-key') {
        const [status] = removeAnthropicKey(requireUser(req));
        return send(res, status);
      }
      if (method === 'GET' && pathname === '/api/memory') {
        const [status, body] = getMemory(requireUser(req));
        return send(res, status, body);
      }
      if (method === 'PUT' && pathname === '/api/memory') {
        const user = requireUser(req);
        const [status] = putMemory(user, await readJson(req));
        return send(res, status);
      }
      if (method === 'GET' && pathname === '/api/messages') {
        const [status, body] = listMessages(requireUser(req));
        return send(res, status, body);
      }
      if (method === 'POST' && pathname === '/api/chat') {
        const user = requireUser(req);
        const [status, body] = await chat(user, await readJson(req), lang);
        return send(res, status, body, { 'content-language': lang });
      }

      if (method === 'POST' && pathname === '/api/ai/complete') {
        const user = requireUser(req);
        const [status, body] = await aiComplete(user, await readJson(req, MAX_AI_BODY));
        return send(res, status, body);
      }

      throw new HttpError(404, 'err.not_found');
    } catch (err) {
      if (err instanceof HttpError) {
        return send(res, err.status, { error: t(lang, err.key) }, { 'content-language': lang });
      }
      // Does not log the error content: it may carry sensitive data.
      console.error('[amadeus] internal error');
      return send(res, 500, { error: t(lang, 'err.internal') }, { 'content-language': lang });
    }
  };
}

module.exports = { createApp };
