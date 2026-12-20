# Handoff do projeto Amadeus (para outra IA continuar)

Documento de passagem. Contém tudo o que foi feito, decidido, testado e o que falta, em português. Escrito para uma IA que vai assumir o trabalho sem ter visto a conversa original.

---

## 1. Resumo em uma frase

Estamos construindo o **Amadeus**, um assistente pessoal baseado no projeto de fã open-source *Amadeus AI Fan Project* (ShiningFingerx), com uma **central de servidor própria** (login, chave da Anthropic por usuário, memória), usando o **Claude** como cérebro, com a interface e os prompts em **português do Brasil** e inglês.

---

## 2. Quem é o usuário e como ele trabalha

- Nome não é relevante aqui; tratar como **Gabriel** (mencionado nas conversas). Responder sempre em **português do Brasil**.
- Usa **Windows com PowerShell**. Já teve problemas com política de execução (`npm` bloqueado: usar `npm.cmd` ou `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`).
- Pediu explicações **passo a passo, para nível iniciante** ("como se eu tivesse 11 anos"). Sempre dar comandos em blocos separados, um por bloco, sem o prompt `PS C:\...>`.
- Pediu que o projeto seja **traduzido inteiramente para pt-BR e inglês**, com prioridade para a **interface**.
- Quer que o assistente **responda sempre em português**, independente do idioma da tela.
- Pediu **pull request** para `main`, **não merge direto**.
- Preocupação explícita com segurança: "não entregar informações sensíveis como baixar malware ou phishing"; "por segurança crie uma virtual machine e rode o fan project". Chaves de API **nunca** devem aparecer no navegador, no repositório ou em mensagens.
- Pediu que, depois da tradução, fosse feita a instalação do Docker e do Amadeus em um segundo servidor (ver seção 12).

---

## 3. Histórico resumido

1. Ideia inicial: um fork do "Projeto Amadeus Assistente Android" (git-jr), depois trocado pelo fan project de ShiningFingerx como base de interface.
2. Plano de arquitetura: central web com contas por usuário, integração com Google (Drive, Docs, Sheets, Contatos, Calendário), Telegram no futuro, app móvel no futuro, Claude como cérebro.
3. Decisão de **BYOK** (cada usuário guarda a própria chave Anthropic, criptografada no servidor).
4. Servidor criado (`amadeus/server`), com login, sessões, chave criptografada, memória e rota de IA.
5. Interface integrada ao servidor (login funcionando), depois todas as chamadas de IA trocadas de Groq/Gemini para Claude via central.
6. Tradução da interface em andamento, depois dos prompts.
7. Pull request #2 aberto para `main`. Vários commits posteriores foram enviados para a mesma branch, então o PR já inclui tudo até o último commit.

---

## 4. Repositório e GitHub

- Repositório: `gabelufi-cpu/servidor-android` (GitHub).
- Branch de trabalho: **`claude/compassionate-cannon-cv908x`**. Não enviar para outras branches sem permissão.
- Branch alvo do PR: **`main`**.
- **Pull request aberto: https://github.com/gabelufi-cpu/servidor-android/pull/2** (não mesclado).
- Commits recentes da branch (do mais novo para o mais antigo):
  - `16ca717` Traduz prompts e textos da IA e remove referências antigas ao Groq
  - `6773e3f` Força resposta em português e corrige texto do Gemini no Sobre
  - `79153da` Traduz telas principais e amplia rota de IA do servidor
  - `818c9e5` feat(amadeus): todas as chamadas de IA passam pelo Claude na central
  - `35198c3` feat(amadeus): rota /api/ai/complete para o Claude na central
  - `2fa1e99`, `c41bcd4`, `ed56fa6` commits anteriores de interface, tradução do backend e backend da central.
- **Não criar PR sem pedido explícito.** O PR #2 já foi pedido e criado.
- **Não fazer merge.** Não há pedido de merge.
- Não existe template de PR no repositório.
- Atribuição obrigatória nos commits (última linha de cada commit):
  ```
  Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01Ub2xBMv29WgV9H1yQmGuua
  ```
- Atribuição obrigatória no fim do corpo do PR:
  ```
  🤖 Generated with [Claude Code](https://claude.com/claude-code)
  ```
- **Não colocar nome de modelo em mensagens de commit, PR, comentários de código ou qualquer artefato enviado ao repositório.** (A linha `Co-Authored-By` é a exceção permitida pelo usuário.)
- No PR, usar `gh api repos/gabelufi-cpu/servidor-android/pulls` (o comando `gh pr` é recusado nesta sessão).

### Arquivos do repositório que não são do Amadeus
- `README.md` (raiz): guia em português de um servidor ROG (celular Android com Termux). Não relacionado ao Amadeus.
- `install.sh` (raiz): contém comandos `curl ... | bash` apontando para domínios não oficiais. **Risco de segurança, ainda não corrigido.** Não reproduzir esse padrão.

---

## 5. Estrutura do código

```
servidor-android/
├── README.md                  (ROG/Termux, não é do Amadeus)
├── install.sh                 (risco: downloads de domínios não oficiais)
├── HANDOFF-AMADEUS.md         (este arquivo)
└── amadeus/
    ├── server/                (central em Node.js, sem dependências externas)
    │   ├── package.json       (scripts: test = node --test test/app.test.js; start = node src/server.js)
    │   ├── README.md / README.en.md
    │   ├── src/
    │   │   ├── app.js         (rotas HTTP, lógica de IA, quotas)
    │   │   ├── claude.js      (chamada à API de mensagens da Anthropic)
    │   │   ├── crypto.js      (scrypt para senhas, AES-256-GCM para chaves, sha256 para tokens)
    │   │   ├── db.js          (SQLite via node:sqlite, tabelas e WAL)
    │   │   ├── i18n.js        (mensagens de erro pt-BR e en; pickLang)
    │   │   └── server.js      (inicialização; variáveis de ambiente)
    │   └── test/app.test.js   (23 testes, todos passando)
    └── web/                   (interface React, base do fan project)
        ├── package.json       (react-scripts 5, React 18, TypeScript 4.9)
        └── src/
            ├── setupProxy.js  (encaminha /api para http://127.0.0.1:8787)
            ├── App.tsx        (estado principal, chat, cognição)
            ├── types.ts
            ├── components/    (telas: AuthScreen, SettingsPanel, TopBar, HistoryPanel,
            │                   IntroScreen, KurisuProfilePanel, CognitiveLogPanel, etc.)
            ├── i18n/
            │   ├── index.tsx  (Provider, useI18n, translate, getLang, detectLang)
            │   └── messages.ts (dicionário pt-BR e en; as duas tabelas devem ter as mesmas chaves)
            ├── logic/
            │   ├── authService.ts  (login, registro, chave Anthropic; API_BASE)
            │   ├── llm.ts          (adaptador: formato OpenAI -> /api/ai/complete)
            │   ├── cognitionService.ts (orquestra os módulos e o prompt principal de resposta)
            │   ├── memoryService.ts    (sintetiza memória ao final da conversa)
            │   ├── personaLayer.ts     (resume o relatório cerebral)
            │   ├── *System.ts          (um módulo cerebral por arquivo, cada um com uma chamada ao Claude)
            │   ├── biologicalMechanisms.ts, neurotransmitterEngine.ts, neuralNetwork.ts,
            │   │   neuralController.ts, offlinePresence.ts, dbService.ts, apiBridge.ts
            │   └── (ARQUIVOS MORTOS, ver seção 9): newBrainSystems.ts, groqClient.ts,
            │       cognitiveDissonance.ts, cannedResponseLogic.ts, cannedResponses.ts, lexicon.ts
            └── assets/        (imagens, sons, léxicos)
```

Observação: `limbicController.ts` existe e não foi analisado em detalhe.

---

## 6. Servidor central (`amadeus/server`)

### 6.1 Como iniciar (Windows, PowerShell, nível iniciante)
1. Gerar uma chave mestra de 32 bytes em base64 (guardar em local seguro; **nunca** commitar):
   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```
2. Definir as variáveis de ambiente antes de iniciar (exemplo em PowerShell, com valores fictícios):
   ```
   $env:AMADEUS_MASTER_KEY = "<cole_a_chave_gerada>"
   $env:INSECURE_COOKIES = "1"        # só para desenvolvimento em http local
   ```
3. Criar a pasta de dados (o SQLite **não** cria pastas): `mkdir data` dentro de `amadeus/server`.
4. Entrar em `amadeus\server` e rodar `npm.cmd start`.
5. A API escuta em `http://127.0.0.1:8787`. Abrir essa URL direto dá "Não encontrado": é normal, a interface é outra porta.

### 6.2 Variáveis de ambiente
| Variável | Padrão | Função |
|---|---|---|
| `AMADEUS_MASTER_KEY` | obrigatória | 32 bytes em base64. Criptografa as chaves Anthropic. Se tiver outro tamanho, o servidor encerra com "precisa ter 32 bytes". |
| `PORT` | 8787 | Porta da API |
| `HOST` | 127.0.0.1 | Endereço de escuta |
| `DB_PATH` | `server/data/amadeus.db` | Arquivo SQLite |
| `CLAUDE_MODEL` | `claude-sonnet-5-5` | Modelo do chat principal |
| `CLAUDE_AI_MODEL` | igual a `CLAUDE_MODEL` | Modelo das chamadas internas (módulos cerebrais) |
| `ASSISTANT_NAME` | `Amadeus` | Nome usado nos prompts |
| `INSECURE_COOKIES` | (desligado) | `1` desliga o flag Secure do cookie (só para http local) |

### 6.3 Rotas HTTP (todas em `/api`)
| Método | Caminho | Função |
|---|---|---|
| POST | `/api/auth/register` | Cria conta (e-mail + senha) |
| POST | `/api/auth/login` | Entra; devolve cookie de sessão |
| POST | `/api/auth/logout` | Sai |
| GET | `/api/me` | Dados do usuário logado |
| GET | `/api/settings` | Configurações (inclui se há chave Anthropic cadastrada, **nunca a chave**) |
| PUT | `/api/settings/anthropic-key` | Salva a chave Anthropic (criptografada) |
| DELETE | `/api/settings/anthropic-key` | Remove a chave |
| GET/PUT | `/api/memory` | Lê e grava a memória do usuário |
| GET | `/api/messages` | Histórico de mensagens |
| POST | `/api/chat` | Chat com o histórico (rota antiga; a interface atual usa `/api/ai/complete`) |
| POST | `/api/ai/complete` | **Rota principal de IA**: recebe system, messages, maxTokens, temperature, json, image e tier; chama o Claude com a chave do usuário e devolve `{ text }` |

### 6.4 Segurança já implementada
- Senhas com scrypt (N=16384).
- Chave Anthropic criptografada com AES-256-GCM (formato v1: iv:tag:dados em base64). Nunca é devolvida pela API.
- Token de sessão guardado como sha256. Cookie HttpOnly, SameSite=Strict, Secure (exceto com `INSECURE_COOKIES=1`), caminho `/api`, validade de 30 dias.
- Limite de corpo: 64 KB nas rotas comuns; 8 MB na rota de IA (por causa de imagens).
- Limite de 40 mensagens e 40.000 caracteres por pedido de IA.
- Quota por usuário: 60 pedidos por minuto (erro 429 `rate_limited`).
- Imagens aceitas só em jpeg, png, gif e webp.
- Erros de chave recusada da Anthropic viram 400 `key_rejected`; erro 429 da Anthropic vira 429; outros erros viram 502 `claude_failed`.

### 6.5 Testes
- `npm.cmd test` em `amadeus/server`: **23 testes passando** (última execução: OK).
- Os testes usam `fetchImpl` simulado, sem chamar a Anthropic de verdade.

### 6.6 Problemas conhecidos do servidor
- `db.js`: `openDb` não cria a pasta pai do arquivo SQLite. Correção planejada: `fs.mkdirSync(path.dirname(file), { recursive: true })`. **Ainda não aplicada.**
- Mensagens de erro da central são traduzidas pelo cabeçalho `Accept-Language`.
- O limite de 60 pedidos por minuto é por usuário e não por custo; uma mensagem do chat pode gerar várias chamadas internas.

---

## 7. Interface web (`amadeus/web`)

### 7.1 Como iniciar (Windows)
1. Em `amadeus\web`, rodar `npm.cmd install` (primeira vez).
2. Rodar `npm.cmd start`. Abre `http://localhost:3000`.
3. O `setupProxy.js` encaminha `/api` para o servidor em `127.0.0.1:8787`. Por isso o servidor precisa estar rodando.
4. Se a interface mostrar **HTTP 504** ao criar conta, quase sempre o servidor caiu ou não está rodando.
5. Build de produção: `CI=false npx react-scripts build`. Compila com avisos (já existiam antes; não são erros).
6. Checagem de tipos: `npx tsc --noEmit -p .` (deve sair sem linhas).

### 7.2 Fluxo do usuário
- Tela de entrada (intro com botão **INITIALIZE / INICIAR**) → tela de login/cadastro (e-mail e senha, seletor PT-BR/EN) → painel principal.
- Configurações → campo "Chave da Anthropic" (mostra status, salva, remove; nunca mostra a chave).
- Sem chave cadastrada, o assistente não responde pelo Claude.

### 7.3 Como a IA chega ao Claude (cadeia completa)
1. A interface monta prompts como se fosse uma chamada no formato OpenAI (`messages`, `max_tokens`, `response_format`).
2. `logic/llm.ts` converte isso para o pedido de `/api/ai/complete` (tier `main` para a resposta final; `fast` para os módulos).
3. O servidor adiciona a chave do usuário e chama `https://api.anthropic.com/v1/messages` (cabeçalhos `x-api-key` e `anthropic-version: 2023-06-01`).
4. A resposta volta como `{ text }` e o adaptador devolve no formato que a interface espera (`choices[0].message.content`).

### 7.4 Arquitetura cognitiva (o "cérebro" do Amadeus)
Cada processamento de mensagem passa por módulos inspirados em áreas do cérebro, cada um com **uma chamada ao Claude** e uma saída JSON:
- Talâmo (roteamento), Amígdala (ameaça e recompensa), OFC (valor social), ACC (conflito), Ínsula (sensação corporal), TPJ (intenção do usuário), Límbico (tom e vínculo), Hipocampo (memória episódica), PFC (decisão executiva), Gânglios basais (seleção de ação), VTA (dopamina), Locus coeruleus (excitação), Rafe (serotonina), DMN (autorreferência).
- `personaLayer.ts` resume tudo em ~150 palavras.
- `cognitionService.ts`: escolhe os módulos dominantes, filtra memórias e monta o prompt principal da resposta, que devolve texto com tags de estado (`[STATE:{...}]`, `[NEURAL:{...}]`) e tags de expressão visual (`[happy]`, `[sad]`, `[sided_angry]`, etc.). **As tags são lidas pelo código: não traduzir.**
- Ao final da conversa, `memoryService.ts` sintetiza uma memória em JSON.
- A interface exibe o chat e o "monitor neural" (`CognitiveLogPanel`).

**Custo implicado:** várias chamadas ao Claude por mensagem. Medir o gasto real antes de escalar.

### 7.5 Tradução: estado atual
- **Pronto (pt-BR e en):** barra superior, menu mobile, histórico, tela de entrada, configurações, arquivo de memória, núcleos de emoção e propósito, medidor de divergência, avatar, tela de chamada recebida, perfil Kurisu, monitor cognitivo (rótulos), mensagem de falha do chat, recusas de chamada.
- **Prompts traduzidos para português:** ACC, amígdala, gânglios basais, DMN, hipocampo, ínsula, LC, límbico, OFC, PFC, rafe, tálamo, TPJ, VTA, personaLayer, cognitionService (seletor, filtro de memória e prompt principal), memoryService.
- **Regra de idioma explícita** adicionada ao prompt principal: "responda sempre em português do Brasil".
- **Mantido propositalmente em turco/inglês (não traduzir):**
  - Chaves JSON e valores de enum que o código lê (ex.: `CONFLICTED_INTEREST`, `LOW_ROAD`, `nostalji|travma|...` em hipocampo, `saldırgan|...` em límbico, `Yabancı|...` em OFC).
  - Expressões regulares que detectam a fala do usuário (muitas em turco e inglês). Ao traduzir, **acrescentar** palavras em português, não substituir.
  - Tags técnicas do parser (`[STATE:`, `[NEURAL:`, `[TERMINATE...]`, `[happy]` etc.).
  - Comentários de código (turco e inglês). Não foram traduzidos.
- **Pendente (ver seção 10):** `neuralNetwork.ts` (cerca de 189 linhas com rótulos de conceitos, como "Zaman Yolculuğu", e palavras-chave em turco); seletor de idioma no painel principal (`TopBar`) — só existe na tela de entrada.

### 7.6 Como verificar a tradução
- Busca por letras exclusivas do turco fora de comentários (Python, Unicode): `[ğışİĞŞöüÖÜ]`. O `grep` sem locale UTF-8 dá falsos positivos com acentos do português; usar Python.
- Ignorar `lexicon.ts`, `cannedResponses.ts`, `cannedResponseLogic.ts`, `newBrainSystems.ts`, `groqClient.ts`, `cognitiveDissonance.ts` (arquivos mortos).

---

## 8. Decisões tomadas (não rediscutir sem motivo)

| Decisão | Motivo / detalhe |
|---|---|
| Claude como único provedor de IA | Usuário escolheu "Trocar tudo pelo Claude (Recomendado)". Groq e Gemini foram removidos. |
| BYOK (cada usuário traz a própria chave) | Chaves ficam criptografadas no servidor; nunca vão ao navegador. |
| Assistente sempre responde em português do Brasil | Usuário escolheu "Sempre português". |
| Interface em pt-BR e inglês | Usuário pediu tradução completa; a tela de entrada tem seletor. |
| Pull request para `main`, sem merge | Usuário escolheu "Abrir pull request (Recomendado)". |
| Modelo padrão do chat: `claude-sonnet-5-5` | Padrão do servidor (`CLAUDE_MODEL`). Pode trocar por variável de ambiente. |
| Modelo barato para chamadas internas | Previsto via `CLAUDE_AI_MODEL`; ainda não configurado para um modelo mais barato. Avaliar custo. |

**Atenção sobre o modelo:** no skill de API consultado nesta sessão, a orientação é usar `claude-opus-5-5` por padrão e só usar Sonnet/Haiku quando o usuário pedir. Hoje o código usa `claude-sonnet-5-5`. A decisão de modelo é do usuário; confirmar antes de mudar.

---

## 9. Arquivos mortos (não importados por nenhum outro arquivo)

Confirmado por busca de `import`:
- `logic/newBrainSystems.ts` (400 linhas, duplicata de módulos, com turco)
- `logic/groqClient.ts` (antigo cliente Groq)
- `logic/cognitiveDissonance.ts` (comentários mencionam Groq e Gemini)
- `logic/cannedResponseLogic.ts` (respostas prontas; `findCannedResponse` não é chamada)
- `assets/cannedResponses.ts` (usado só pelo arquivo acima)
- `assets/lexicon.ts` (usado só pelo arquivo acima)

**Pergunta pendente ao usuário:** apagar esses arquivos? Recomendação: sim, depois de confirmação. Não foi feito.

---

## 10. O que ainda falta (ordem sugerida)

1. **Confirmar com o usuário** se pode apagar os arquivos mortos (seção 9).
2. **`neuralNetwork.ts`:** traduzir rótulos de conceitos e **acrescentar** palavras-chave em português às listas em turco (são usadas para casar com a fala do usuário).
3. **Padrões de detecção (regex):** em `biologicalMechanisms.ts` (`sad`, `excited`, `angry`, etc.), `amygdalaSystem.ts` (padrões de ameaça) e `neurotransmitter`, acrescentar equivalentes em português.
4. **Seletor de idioma no painel principal** (`TopBar`): hoje só existe na tela de entrada.
5. **Corrigir `db.js`** para criar a pasta do banco automaticamente.
6. **Traduzir comentários de código** (opcional; o usuário não pediu explicitamente).
7. **Testar o fluxo ponta a ponta** com uma chave real (ou com `fetchImpl` simulado), e checar que a resposta sai em português.
8. **Medir custo por mensagem** no painel de faturamento do Console da Anthropic.
9. **Servidor `192.168.0.149:7681`:** instalar Docker e subir o Amadeus (seção 12). **Não concluído.**
10. **Licença do projeto base** antes de mesclar (seção 11).
11. Funcionalidades futuras já planejadas, ainda não iniciadas: integração Google (Drive, Docs, Sheets, Contatos, Calendário), bot do Telegram, comandos de voz, app móvel, memória no Google Drive.

---

## 11. Riscos e pendências importantes

- **Licença:** o repositório do fan project (ShiningFingerx/Amadeus-AI-Fan-Project) **não tem arquivo LICENSE confirmado**. Não mesclar `main` antes de resolver. O PR #2 já registra isso como pendência.
- **Nome do personagem:** Makise Kurisu (Steins;Gate) tem risco de direitos autorais se o projeto for publicado.
- **Custo:** várias chamadas ao Claude por mensagem. Preços (consultados em dezembro de 2026, página oficial de preços): Opus 5.5 US$ 4/US$ 20 por milhão de tokens (entrada/saída); Sonnet 5.5 US$ 2/US$ 10; Haiku 5.5 US$ 0,10/US$ 0,50 (até 100 mil tokens de prompt; acima disso, US$ 0,50/US$ 2,50). Cache de leitura e Batch API têm descontos. Não há plano gratuito; compra mínima de US$ 5.
- **Dados de usuários:** hoje o `dbService` ainda guarda dados no `localStorage` do navegador (não no servidor).
- **Segurança do `install.sh` (raiz):** baixa scripts de domínios não oficiais. Não usar nem copiar esse padrão.
- **Chaves:** nunca commitar `AMADEUS_MASTER_KEY` nem chaves Anthropic. O `.gitignore` do servidor cobre `node_modules`, `data/`, `*.db*` e `.env`.

---

## 12. Servidor de destino para deploy (pedido do usuário)

- Endereço: `http://192.168.0.149:7681/` (porta 7681 costuma ser um terminal web tipo ttyd).
- Pedido: instalar **Docker** nesse servidor e colocar o Amadeus nele, **depois** de terminar a tradução.
- **Status:** não foi possível alcançar esse endereço a partir do ambiente de desenvolvimento (erro "Couldn't connect"). É um endereço de rede local. Nada foi feito nesse servidor.
- Antes de executar qualquer comando lá: confirmar com o usuário, pedir credenciais por canal seguro (nunca no chat), e perguntar como acessar (o usuário roda os comandos, ou fornece um caminho de acesso).
- Plano sugerido para o deploy:
  1. Instalar Docker (Linux) e Docker Compose.
  2. Clonar `gabelufi-cpu/servidor-android` na branch de trabalho (ou de `main` depois do merge).
  3. Criar `.env` **no servidor** com `AMADEUS_MASTER_KEY` gerada no próprio servidor. Não copiar a chave de outro lugar.
  4. Subir o servidor da central atrás de HTTPS (ex.: proxy reverso), **sem** `INSECURE_COOKIES`.
  5. Servir a interface (build de produção) pelo mesmo domínio, ou separar.
  6. Confirmar que a porta do servidor não fica exposta sem TLS.

---

## 13. Como rodar testes e checagens (resumo)

| O que | Comando (PowerShell, dentro da pasta) |
|---|---|
| Testes do servidor | `npm.cmd test` (em `amadeus\server`) — esperado: 23 passando |
| Checagem de tipos da interface | `npx tsc --noEmit -p .` (em `amadeus\web`) — esperado: sem saída |
| Build da interface | `$env:CI="false"; npx react-scripts build` (em `amadeus\web`) — compila com avisos |
| Iniciar servidor | `npm.cmd start` (em `amadeus\server`, com variáveis definidas) |
| Iniciar interface | `npm.cmd start` (em `amadeus\web`) |

---

## 14. Como o trabalho deve ser feito daqui para frente

- Antes de mudar: ler o arquivo original (não supor conteúdo).
- Mudanças em prompts: manter chaves JSON, enums, tags e variáveis `${...}` **idênticas**. Verificar com `tsc` depois.
- Depois de cada lote: rodar `npx tsc --noEmit -p .`, e o build quando mexer em componentes.
- Commitar com as linhas de atribuição indicadas na seção 4, e fazer push para `claude/compassionate-cannon-cv908x`.
- Não criar outro PR (o #2 já existe e cobre a branch). Não fazer merge.
- Não gastar tokens do Claude em testes reais sem autorização do usuário (cada teste ponta a ponta custa dinheiro).

---

## 15. Glossário rápido

- **BYOK:** "bring your own key" — o usuário traz a própria chave da API.
- **Central:** o servidor `amadeus/server`, que guarda contas, chaves e memória.
- **Fan project:** o projeto open-source de base (ShiningFingerx) de onde veio a interface e a lógica cerebral.
- **tier `main` / `fast`:** indica se a chamada é a resposta final (`main`) ou um módulo interno (`fast`).
- **Tags `[STATE]`, `[NEURAL]`, `[happy]` etc.:** marcadores que o código lê na resposta; não traduzir.
- **D-Mail, Okabe, SERN, Dr. Pepper:** termos do universo Steins;Gate usados nos prompts.
