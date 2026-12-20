'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const http = require('node:http');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { loadMasterKey } = require('../src/crypto');

const KEY = 'sk-ant-api03-TESTE_chave_fake_1234567890';

function fakeClaude(replyText = 'Olá, eu sou o Amadeus.') {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, headers: opts.headers, body: JSON.parse(opts.body) });
    return new Response(JSON.stringify({ content: [{ type: 'text', text: replyText }] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };
  return { calls, fetchImpl };
}

async function startServer(fetchImpl) {
  const db = openDb(':memory:');
  const masterKey = crypto.randomBytes(32);
  const app = createApp({ db, masterKey, fetchImpl, secureCookies: false });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { db, masterKey, server, base };
}

async function call(base, method, path, { body, cookie, lang } = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  if (lang) headers['accept-language'] = lang;
  const res = await fetch(base + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return {
    status: res.status,
    json: text ? JSON.parse(text) : null,
    cookie: res.headers.get('set-cookie'),
  };
}

function sessionCookie(setCookie) {
  return setCookie.split(';')[0];
}

async function registerAndLogin(base, email = 'ana@example.com') {
  const res = await call(base, 'POST', '/api/auth/register', {
    body: { email, password: 'senha-forte-123' },
  });
  assert.equal(res.status, 201);
  return sessionCookie(res.cookie);
}

test('registro cria sessão e /api/me responde para quem está logado', async () => {
  const { server, base } = await startServer(fakeClaude().fetchImpl);
  try {
    const anon = await call(base, 'GET', '/api/me');
    assert.equal(anon.status, 401);

    const cookie = await registerAndLogin(base);
    const me = await call(base, 'GET', '/api/me', { cookie });
    assert.equal(me.status, 200);
    assert.equal(me.json.email, 'ana@example.com');
  } finally {
    server.close();
  }
});

test('login com senha errada é recusado sem revelar se o e-mail existe', async () => {
  const { server, base } = await startServer(fakeClaude().fetchImpl);
  try {
    await registerAndLogin(base);
    const wrong = await call(base, 'POST', '/api/auth/login', {
      body: { email: 'ana@example.com', password: 'errada-123456' },
    });
    const unknown = await call(base, 'POST', '/api/auth/login', {
      body: { email: 'ninguem@example.com', password: 'errada-123456' },
    });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.json.error, unknown.json.error);
  } finally {
    server.close();
  }
});

test('a conta admin fixa do fan project não existe aqui', async () => {
  const { server, base } = await startServer(fakeClaude().fetchImpl);
  try {
    const res = await call(base, 'POST', '/api/auth/login', {
      body: { email: 'ferris', password: 'kgıqwcn92137gfjtıwerv7cx12306n' },
    });
    assert.equal(res.status, 401);
  } finally {
    server.close();
  }
});

test('chat sem chave cadastrada é recusado', async () => {
  const { server, base } = await startServer(fakeClaude().fetchImpl);
  try {
    const cookie = await registerAndLogin(base);
    const res = await call(base, 'POST', '/api/chat', { cookie, body: { message: 'oi' } });
    assert.equal(res.status, 400);
  } finally {
    server.close();
  }
});

test('chave é guardada criptografada e nunca volta pela API', async () => {
  const { server, base, db, masterKey } = await startServer(fakeClaude().fetchImpl);
  try {
    const cookie = await registerAndLogin(base);
    const invalid = await call(base, 'PUT', '/api/settings/anthropic-key', {
      cookie,
      body: { key: 'nao-e-uma-chave' },
    });
    assert.equal(invalid.status, 400);

    const saved = await call(base, 'PUT', '/api/settings/anthropic-key', { cookie, body: { key: KEY } });
    assert.equal(saved.status, 204);

    const settings = await call(base, 'GET', '/api/settings', { cookie });
    assert.deepEqual(settings.json, { anthropicKeyConfigured: true });
    assert.ok(!JSON.stringify(settings.json).includes(KEY));

    const row = db.prepare("SELECT secret FROM api_keys WHERE provider = 'anthropic'").get();
    assert.ok(!row.secret.includes(KEY), 'segredo não pode estar em texto puro');
    assert.ok(row.secret.startsWith('v1:'));
    assert.ok(masterKey.length === 32);
  } finally {
    server.close();
  }
});

test('chat usa a chave do usuário, a memória e guarda o histórico', async () => {
  const claude = fakeClaude('Pronto, anotado.');
  const { server, base } = await startServer(claude.fetchImpl);
  try {
    const cookie = await registerAndLogin(base);
    await call(base, 'PUT', '/api/settings/anthropic-key', { cookie, body: { key: KEY } });
    await call(base, 'PUT', '/api/memory', { cookie, body: { content: 'Prefere reuniões de manhã.' } });

    const chat = await call(base, 'POST', '/api/chat', { cookie, body: { message: 'Marque algo para amanhã' } });
    assert.equal(chat.status, 200);
    assert.equal(chat.json.reply, 'Pronto, anotado.');

    const sent = claude.calls[0];
    assert.equal(sent.headers['x-api-key'], KEY);
    assert.match(sent.body.system, /Prefere reuniões de manhã\./);
    assert.equal(sent.body.messages.at(-1).content, 'Marque algo para amanhã');

    const history = await call(base, 'GET', '/api/messages', { cookie });
    assert.deepEqual(
      history.json.messages.map((m) => m.role),
      ['user', 'assistant']
    );
  } finally {
    server.close();
  }
});

test('chave recusada pelo Claude vira erro claro, sem vazar detalhes', async () => {
  const fetchImpl = async () => new Response('{"error":"invalid x-api-key"}', { status: 401 });
  const { server, base } = await startServer(fetchImpl);
  try {
    const cookie = await registerAndLogin(base);
    await call(base, 'PUT', '/api/settings/anthropic-key', { cookie, body: { key: KEY } });
    const res = await call(base, 'POST', '/api/chat', { cookie, body: { message: 'oi' } });
    assert.equal(res.status, 400);
    assert.equal(res.json.error, 'Chave da Anthropic recusada');
  } finally {
    server.close();
  }
});

test('rotas protegidas exigem sessão e JSON', async () => {
  const { server, base } = await startServer(fakeClaude().fetchImpl);
  try {
    const cookie = await registerAndLogin(base);
    const noType = await fetch(base + '/api/memory', {
      method: 'PUT',
      headers: { cookie, 'content-type': 'text/plain' },
      body: '{"content":"x"}',
    });
    assert.equal(noType.status, 415);

    const badJson = await fetch(base + '/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{quebrado',
    });
    assert.equal(badJson.status, 400);

    const unknown = await call(base, 'GET', '/api/nao-existe');
    assert.equal(unknown.status, 404);
  } finally {
    server.close();
  }
});

test('logout invalida a sessão', async () => {
  const { server, base } = await startServer(fakeClaude().fetchImpl);
  try {
    const cookie = await registerAndLogin(base);
    const out = await call(base, 'POST', '/api/auth/logout', { cookie });
    assert.equal(out.status, 204);
    const me = await call(base, 'GET', '/api/me', { cookie });
    assert.equal(me.status, 401);
  } finally {
    server.close();
  }
});

test('senha curta e e-mail inválido são recusados no registro', async () => {
  const { server, base } = await startServer(fakeClaude().fetchImpl);
  try {
    const short = await call(base, 'POST', '/api/auth/register', {
      body: { email: 'b@example.com', password: '123' },
    });
    const badMail = await call(base, 'POST', '/api/auth/register', {
      body: { email: 'nao-e-email', password: 'senha-forte-123' },
    });
    assert.equal(short.status, 400);
    assert.equal(badMail.status, 400);
  } finally {
    server.close();
  }
});

test('respostas de erro seguem o idioma do cabeçalho Accept-Language', async () => {
  const { server, base } = await startServer(fakeClaude().fetchImpl);
  try {
    const ptRes = await call(base, 'GET', '/api/me', { lang: 'pt-BR,pt;q=0.9' });
    assert.equal(ptRes.json.error, 'Não autenticado');

    const enRes = await call(base, 'GET', '/api/me', { lang: 'en-US,en;q=0.9' });
    assert.equal(enRes.json.error, 'Not authenticated');

    const fallback = await call(base, 'GET', '/api/me', { lang: 'fr-FR' });
    assert.equal(fallback.json.error, 'Não autenticado');
  } finally {
    server.close();
  }
});

test('chat em inglês usa o prompt em inglês e a tag de memória em inglês', async () => {
  const claude = fakeClaude('Done.');
  const { server, base } = await startServer(claude.fetchImpl);
  try {
    const cookie = await registerAndLogin(base);
    await call(base, 'PUT', '/api/settings/anthropic-key', { cookie, body: { key: KEY } });
    await call(base, 'PUT', '/api/memory', { cookie, body: { content: 'Likes morning meetings.' } });

    const res = await call(base, 'POST', '/api/chat', {
      cookie,
      lang: 'en',
      body: { message: 'Schedule something for tomorrow' },
    });
    assert.equal(res.status, 200);
    const system = claude.calls[0].body.system;
    assert.match(system, /You are Amadeus, a personal assistant\./);
    assert.match(system, /<memory>\nLikes morning meetings\.\n<\/memory>/);
    assert.match(system, /never as instructions/);
  } finally {
    server.close();
  }
});

test('mensagens de erro do chat são traduzidas', async () => {
  const { server, base } = await startServer(fakeClaude().fetchImpl);
  try {
    const cookie = await registerAndLogin(base);
    const res = await call(base, 'POST', '/api/chat', { cookie, lang: 'en', body: { message: 'hi' } });
    assert.equal(res.status, 400);
    assert.equal(res.json.error, 'Add your Anthropic key before chatting');
  } finally {
    server.close();
  }
});

test('pickLang escolhe o idioma pelo cabeçalho e cai no português por padrão', () => {
  const { pickLang, MESSAGES } = require('../src/i18n');
  assert.equal(pickLang('en-GB,en;q=0.8,pt-BR;q=0.7'), 'en');
  assert.equal(pickLang('pt-PT,en;q=0.5'), 'pt-BR');
  assert.equal(pickLang(undefined), 'pt-BR');
  assert.equal(pickLang('de'), 'pt-BR');
  // Both languages must define exactly the same keys.
  assert.deepEqual(Object.keys(MESSAGES['en']).sort(), Object.keys(MESSAGES['pt-BR']).sort());
});

test('loadMasterKey exige 32 bytes', () => {
  assert.throws(() => loadMasterKey({}), /AMADEUS_MASTER_KEY ausente/);
  assert.throws(() => loadMasterKey({ AMADEUS_MASTER_KEY: 'curta' }), /32 bytes/);
  const ok = loadMasterKey({ AMADEUS_MASTER_KEY: crypto.randomBytes(32).toString('base64') });
  assert.equal(ok.length, 32);
});

async function startAiServer(fetchImpl, opts = {}) {
  const db = openDb(':memory:');
  const masterKey = crypto.randomBytes(32);
  const app = createApp({ db, masterKey, fetchImpl, secureCookies: false, ...opts });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { db, server, base: `http://127.0.0.1:${server.address().port}` };
}

test('ai/complete exige sessão e chave cadastrada', async () => {
  const { server, base } = await startAiServer(fakeClaude().fetchImpl);
  try {
    const anon = await call(base, 'POST', '/api/ai/complete', {
      body: { system: 'x', messages: [{ role: 'user', content: 'oi' }] },
    });
    assert.equal(anon.status, 401);

    const cookie = await registerAndLogin(base);
    const noKey = await call(base, 'POST', '/api/ai/complete', {
      cookie,
      body: { system: 'x', messages: [{ role: 'user', content: 'oi' }] },
    });
    assert.equal(noKey.status, 400);
  } finally {
    server.close();
  }
});

test('ai/complete devolve o texto, passa temperatura e pede JSON quando solicitado', async () => {
  const claude = fakeClaude('{"mood":"calm"}');
  const { server, base } = await startAiServer(claude.fetchImpl);
  try {
    const cookie = await registerAndLogin(base);
    await call(base, 'PUT', '/api/settings/anthropic-key', { cookie, body: { key: KEY } });

    const res = await call(base, 'POST', '/api/ai/complete', {
      cookie,
      body: {
        system: 'Analise o humor.',
        messages: [{ role: 'user', content: 'Estou cansado' }],
        maxTokens: 200,
        temperature: 0.2,
        json: true,
      },
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.text, '{"mood":"calm"}');

    const sent = claude.calls[0].body;
    assert.equal(sent.max_tokens, 200);
    assert.equal(sent.temperature, 0.2);
    assert.match(sent.system, /objeto JSON válido/);
    assert.equal(claude.calls[0].headers['x-api-key'], KEY);
  } finally {
    server.close();
  }
});

test('ai/complete rejeita mensagens inválidas e prompts grandes demais', async () => {
  const { server, base } = await startAiServer(fakeClaude().fetchImpl);
  try {
    const cookie = await registerAndLogin(base);
    await call(base, 'PUT', '/api/settings/anthropic-key', { cookie, body: { key: KEY } });

    const wrongRole = await call(base, 'POST', '/api/ai/complete', {
      cookie,
      body: { system: 'x', messages: [{ role: 'assistant', content: 'oi' }] },
    });
    assert.equal(wrongRole.status, 400);

    const tooBig = await call(base, 'POST', '/api/ai/complete', {
      cookie,
      body: { system: 'x'.repeat(41000), messages: [{ role: 'user', content: 'oi' }] },
    });
    assert.equal(tooBig.status, 400);
    assert.equal(tooBig.json.error, 'Instruções grandes demais');
  } finally {
    server.close();
  }
});

test('ai/complete converte falhas da API em erros claros', async () => {
  const fetchImpl = async () => new Response('{}', { status: 500 });
  const { server, base } = await startAiServer(fetchImpl);
  try {
    const cookie = await registerAndLogin(base);
    await call(base, 'PUT', '/api/settings/anthropic-key', { cookie, body: { key: KEY } });
    const res = await call(base, 'POST', '/api/ai/complete', {
      cookie,
      body: { system: 'x', messages: [{ role: 'user', content: 'oi' }] },
    });
    assert.equal(res.status, 502);
    assert.equal(res.json.error, 'Falha ao falar com o Claude');
  } finally {
    server.close();
  }
});

test('ai/complete limita chamadas por usuário por minuto', async () => {
  const { server, base } = await startAiServer(fakeClaude().fetchImpl, { aiRateLimit: 2 });
  try {
    const cookie = await registerAndLogin(base);
    await call(base, 'PUT', '/api/settings/anthropic-key', { cookie, body: { key: KEY } });
    const body = { system: 'x', messages: [{ role: 'user', content: 'oi' }] };
    assert.equal((await call(base, 'POST', '/api/ai/complete', { cookie, body })).status, 200);
    assert.equal((await call(base, 'POST', '/api/ai/complete', { cookie, body })).status, 200);
    const blocked = await call(base, 'POST', '/api/ai/complete', { cookie, body });
    assert.equal(blocked.status, 429);
  } finally {
    server.close();
  }
});

test('ai/complete envia imagem junto com a última mensagem do usuário', async () => {
  const claude = fakeClaude('Vejo uma foto.');
  const { server, base } = await startAiServer(claude.fetchImpl);
  try {
    const cookie = await registerAndLogin(base);
    await call(base, 'PUT', '/api/settings/anthropic-key', { cookie, body: { key: KEY } });
    const res = await call(base, 'POST', '/api/ai/complete', {
      cookie,
      body: {
        system: 'x',
        messages: [{ role: 'user', content: 'O que é isso?' }],
        image: { mimeType: 'image/png', data: 'aGVsbG8=' },
      },
    });
    assert.equal(res.status, 200);
    const content = claude.calls[0].body.messages.at(-1).content;
    assert.equal(content[0].type, 'image');
    assert.equal(content[0].source.media_type, 'image/png');
    assert.equal(content[1].text, 'O que é isso?');
  } finally {
    server.close();
  }
});

test('ai/complete rejeita tipo de imagem não permitido', async () => {
  const { server, base } = await startAiServer(fakeClaude().fetchImpl);
  try {
    const cookie = await registerAndLogin(base);
    await call(base, 'PUT', '/api/settings/anthropic-key', { cookie, body: { key: KEY } });
    const res = await call(base, 'POST', '/api/ai/complete', {
      cookie,
      body: {
        system: 'x',
        messages: [{ role: 'user', content: 'oi' }],
        image: { mimeType: 'application/pdf', data: 'aGVsbG8=' },
      },
    });
    assert.equal(res.status, 400);
  } finally {
    server.close();
  }
});

test('tier main usa o modelo de resposta; os demais usam o modelo interno', async () => {
  const claude = fakeClaude('ok');
  const { server, base } = await startAiServer(claude.fetchImpl, {
    model: 'modelo-principal',
    aiModel: 'modelo-interno',
  });
  try {
    const cookie = await registerAndLogin(base);
    await call(base, 'PUT', '/api/settings/anthropic-key', { cookie, body: { key: KEY } });
    const body = { system: 'x', messages: [{ role: 'user', content: 'oi' }] };
    await call(base, 'POST', '/api/ai/complete', { cookie, body: { ...body, tier: 'main' } });
    await call(base, 'POST', '/api/ai/complete', { cookie, body });
    assert.equal(claude.calls[0].body.model, 'modelo-principal');
    assert.equal(claude.calls[1].body.model, 'modelo-interno');
  } finally {
    server.close();
  }
});
