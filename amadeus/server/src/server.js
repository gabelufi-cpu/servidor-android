'use strict';

const http = require('node:http');
const path = require('node:path');
const { openDb } = require('./db');
const { loadMasterKey } = require('./crypto');
const { createApp } = require('./app');

const port = Number(process.env.PORT || 8787);
// Escuta só na própria máquina. Para acesso externo, use um túnel (ex.: Cloudflare Tunnel).
const host = process.env.HOST || '127.0.0.1';
const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'amadeus.db');

const db = openDb(dbPath);
const app = createApp({
  db,
  masterKey: loadMasterKey(),
  model: process.env.CLAUDE_MODEL || 'claude-sonnet-5-5',
  aiModel: process.env.CLAUDE_AI_MODEL || process.env.CLAUDE_MODEL || 'claude-sonnet-5-5',
  assistantName: process.env.ASSISTANT_NAME || 'Amadeus',
  secureCookies: process.env.INSECURE_COOKIES !== '1',
});

http.createServer(app).listen(port, host, () => {
  console.log(`Amadeus API em http://${host}:${port}`);
});
