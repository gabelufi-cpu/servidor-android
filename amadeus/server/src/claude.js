'use strict';

const API_URL = 'https://api.anthropic.com/v1/messages';
const API_VERSION = '2023-06-01';

// Chama a Messages API com a chave do próprio usuário (BYOK).
// Erros não incluem o corpo da resposta nem a chave.
async function askClaude({ apiKey, model, system, messages, fetchImpl = fetch, maxTokens = 1024, temperature }) {
  const payload = { model, max_tokens: maxTokens, system, messages };
  if (temperature !== undefined) payload.temperature = temperature;
  const res = await fetchImpl(API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': API_VERSION,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = new Error(`Claude respondeu ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  return (data.content || [])
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n');
}

module.exports = { askClaude };
