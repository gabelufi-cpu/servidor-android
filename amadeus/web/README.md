# Amadeus — interface web

🇧🇷 Português · [🇺🇸 English](README.en.md)

Interface web do Amadeus. Conversa com a central (`../server`), que faz o login e fala com o Claude.

## Rodar em desenvolvimento

1. Suba a central (veja `../server/README.md`).
2. Na pasta `web/`:

```bash
npm install
npm start
```

O `src/setupProxy.js` encaminha `/api` para `http://127.0.0.1:8787`. Para usar outro endereço, defina `AMADEUS_API_URL`.

## Idioma

A interface tem português (BR) e inglês. A escolha fica salva no navegador e também vale para as mensagens do servidor. Os textos ficam em `src/i18n/messages.ts`. Qualquer chave nova precisa existir nos dois idiomas: o TypeScript avisa se faltar uma.

## Estado atual

- Entrada (login e cadastro) já usa a central e está traduzida.
- Ainda falta traduzir o restante da interface e trocar as chamadas diretas à Groq e ao Gemini pela central.
