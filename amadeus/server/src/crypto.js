'use strict';

const crypto = require('node:crypto');

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, SCRYPT.keylen, SCRYPT);
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}

function verifyPassword(password, stored) {
  const [scheme, saltB64, hashB64] = String(stored || '').split('$');
  if (scheme !== 'scrypt' || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = crypto.scryptSync(password, Buffer.from(saltB64, 'base64'), expected.length, SCRYPT);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

// Chave mestra (32 bytes em base64), vinda do ambiente. Nunca fica no repositório.
function loadMasterKey(env = process.env) {
  const raw = env.AMADEUS_MASTER_KEY;
  if (!raw) throw new Error('AMADEUS_MASTER_KEY ausente (32 bytes em base64)');
  const key = Buffer.from(raw, 'base64');
  if (key.length !== 32) throw new Error('AMADEUS_MASTER_KEY precisa ter 32 bytes em base64');
  return key;
}

function encryptSecret(plain, key) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), data.toString('base64')].join(':');
}

function decryptSecret(token, key) {
  const [version, ivB64, tagB64, dataB64] = String(token).split(':');
  if (version !== 'v1' || !ivB64 || !tagB64 || !dataB64) throw new Error('segredo em formato inválido');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]).toString('utf8');
}

function newToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

module.exports = {
  hashPassword,
  verifyPassword,
  loadMasterKey,
  encryptSecret,
  decryptSecret,
  newToken,
  sha256,
};
