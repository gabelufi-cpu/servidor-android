# Amadeus — central (backend)

[🇧🇷 Português](README.md) · 🇺🇸 English

API that handles login, stores each user's Claude key encrypted (BYOK) and the assistant's memory. No external dependencies: Node 22.13 or newer.

## Run

```bash
export AMADEUS_MASTER_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")
npm start
```

Keep `AMADEUS_MASTER_KEY` somewhere safe. Without it, the stored keys cannot be read.

Optional variables: `PORT` (default 8787), `HOST` (default 127.0.0.1), `DB_PATH`, `CLAUDE_MODEL`, `ASSISTANT_NAME`, `INSECURE_COOKIES=1` (local testing without HTTPS only).

## Language

The API replies in the language from the request's `Accept-Language` header. Brazilian Portuguese (`pt-BR`) is the default; English (`en`) is also supported. Texts live in `src/i18n.js`, and both tables must have the same keys (a test checks this).

## Test

```bash
npm test
```

## Routes

| Method | Route | Description |
| :--- | :--- | :--- |
| POST | `/api/auth/register` | Creates an account (`email`, `password`) and opens a session |
| POST | `/api/auth/login` | Signs in with e-mail and password |
| POST | `/api/auth/logout` | Ends the session |
| GET | `/api/me` | Current user |
| GET | `/api/settings` | Tells whether a Claude key is saved (never returns the key) |
| PUT / DELETE | `/api/settings/anthropic-key` | Saves or removes the Claude key |
| GET / PUT | `/api/memory` | Reads or writes the assistant's memory |
| GET | `/api/messages` | Last 50 messages |
| POST | `/api/chat` | Sends a message and returns Claude's reply |

## Security

- Passwords hashed with scrypt; session in an `HttpOnly`, `SameSite=Strict`, `Secure` cookie.
- Claude keys encrypted with AES-256-GCM using `AMADEUS_MASTER_KEY`.
- Listens only on `127.0.0.1` by default. For access from other machines, use an HTTPS tunnel.
- Requests with a body must be `application/json`, which makes cross-site form attacks harder.

## Open items

- Login attempt limit (not implemented yet).
- Frontend: replace the fan project's local login with these routes, and translate the interface into pt-BR and English.
- Google tools (Drive, Docs, Sheets, Contacts) and Telegram: later phases.
