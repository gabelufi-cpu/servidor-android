# Amadeus — web interface

[🇧🇷 Português](README.md) · 🇺🇸 English

The Amadeus web interface. It talks to the central server (`../server`), which handles login and calls Claude.

## Run in development

1. Start the central server (see `../server/README.en.md`).
2. In the `web/` folder:

```bash
npm install
npm start
```

`src/setupProxy.js` forwards `/api` to `http://127.0.0.1:8787`. To use another address, set `AMADEUS_API_URL`.

## Language

The interface supports Brazilian Portuguese and English. The choice is saved in the browser and also applies to the server's messages. Texts live in `src/i18n/messages.ts`. Any new key must exist in both languages: TypeScript flags a missing one.

## Current status

- The entry screens (sign in and register) use the central server and are translated.
- The rest of the interface is not translated yet, and the direct Groq and Gemini calls still need to move to the central server.
