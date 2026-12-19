# Amadeus — central (backend)

🇧🇷 Português · [🇺🇸 English](README.en.md)

API que faz login, guarda a chave Claude de cada usuário criptografada (BYOK) e a memória do assistente. Sem dependências externas: Node 22.13 ou superior.

## Rodar

```bash
export AMADEUS_MASTER_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")
npm start
```

Guarde a `AMADEUS_MASTER_KEY` num lugar seguro. Sem ela, as chaves salvas não podem ser lidas.

Variáveis opcionais: `PORT` (padrão 8787), `HOST` (padrão 127.0.0.1), `DB_PATH`, `CLAUDE_MODEL`, `ASSISTANT_NAME`, `INSECURE_COOKIES=1` (só para testes locais sem HTTPS).

## Idioma

A API responde no idioma do cabeçalho `Accept-Language` da requisição. Português do Brasil (`pt-BR`) é o padrão; inglês (`en`) também é suportado. Os textos ficam em `src/i18n.js`, e as duas tabelas precisam ter as mesmas chaves (há um teste para isso).

## Testar

```bash
npm test
```

## Rotas

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| POST | `/api/auth/register` | Cria conta (`email`, `password`) e abre sessão |
| POST | `/api/auth/login` | Entra com e-mail e senha |
| POST | `/api/auth/logout` | Encerra a sessão |
| GET | `/api/me` | Usuário logado |
| GET | `/api/settings` | Diz se a chave Claude está cadastrada (nunca devolve a chave) |
| PUT / DELETE | `/api/settings/anthropic-key` | Salva ou remove a chave Claude |
| GET / PUT | `/api/memory` | Lê ou grava a memória do assistente |
| GET | `/api/messages` | Últimas 50 mensagens |
| POST | `/api/chat` | Envia uma mensagem e recebe a resposta do Claude |

## Segurança

- Senhas com scrypt; sessão em cookie `HttpOnly`, `SameSite=Strict` e `Secure`.
- Chaves Claude criptografadas com AES-256-GCM usando `AMADEUS_MASTER_KEY`.
- Escuta só em `127.0.0.1` por padrão. Para acesso de outras máquinas, use um túnel HTTPS.
- Requisições com corpo exigem `application/json`, o que dificulta ataques de formulário entre sites.

## Pendências

- Limite de tentativas de login (hoje não existe).
- Frontend: trocar o login local do fan project por estas rotas, e traduzir a interface para pt-BR e inglês.
- Ferramentas Google (Drive, Docs, Planilhas, Contatos) e Telegram: próximas fases.
