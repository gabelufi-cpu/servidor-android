# 📱 Servidor Caseiro Android (n8n + NAS + SSH) — Sem Root v0.1

Guia completo para transformar um smartphone Android (testado no **ASUS ROG Phone 5s — 8GB RAM / 128GB**) em um servidor doméstico 24/7 de baixo consumo energético, rodando **n8n** para automações e **File Browser** como nuvem local (NAS), sem necessidade de root.

---

## 📋 Índice
1. [Por que usar um celular como servidor?](#-por-que-usar-um-celular-como-servidor)
2. [Requisitos e Downloads](#-requisitos-e-downloads)
3. [Etapa 1: Otimização de Hardware e Bateria](#-etapa-1-otimização-de-hardware-e-bateria)
4. [Etapa 2: Configuração de Rede e IP Fixo](#-etapa-2-configuração-de-rede-e-ip-fixo)
5. [Etapa 3: Instalação Base (Termux + SSH + File Browser)](#-etapa-3-instalação-base-termux--ssh--file-browser)
6. [Etapa 4: Ambiente Linux (Debian) e n8n](#-etapa-4-ambiente-linux-debian-e-n8n)
7. [Etapa 5: Automação de Inicialização (Boot 24/7)](#-etapa-5-automação-de-inicialização-boot-247)
8. [Etapa 6: Acesso Externo e Webhooks (Opcional)](#-etapa-6-acesso-externo-e-webhooks-opcional)
9. [Painel de Acessos e Comandos Úteis](#-painel-de-acessos-e-comandos-úteis)
10. [Estado atual do servidor ROG](#-estado-atual-do-servidor-rog)

---

## 💡 Por que usar um celular como servidor?
* **Baixo consumo de energia:** Gasta uma fração da energia de um PC ou mini-PC ligado 24/7.
* **Nobreak nativo:** A própria bateria interna segura o servidor em quedas rápidas de luz.
* **Hardware dedicado:** Processadores móveis modernos (como o Snapdragon 888+) sobram para rodar fluxos do n8n, scripts Python/Node.js e transferência de arquivos na rede local.

---

## 📦 Requisitos e Downloads

> ⚠️ **Atenção:** Não baixe o Termux pela Google Play Store (a versão lá está desatualizada e quebra pacotes). Utilize exclusivamente o **F-Droid** ou os repositórios oficiais do GitHub.

| Ferramenta | Função | Link Oficial |
| :--- | :--- | :--- |
| **F-Droid** | Loja de aplicativos open-source | [f-droid.org](https://f-droid.org) |
| **Termux** | Terminal Linux para Android | [F-Droid](https://f-droid.org) \| [GitHub](https://github.com) |
| **Termux:Boot** | Executa scripts ao ligar o aparelho | [F-Droid](https://f-droid.org) \| [GitHub](https://github.com) |
| **File Browser** | Interface Web para arquivos (NAS) | [GitHub](https://github.com) |
| **n8n** | Plataforma de automação de fluxos | [GitHub](https://github.com) |

---

## 🔋 Etapa 1: Otimização de Hardware e Bateria

1. **Carregamento Direto (Bypass Charging):**
   * *Exclusivo linha ROG Phone / aparelhos compatíveis:* Ative o **Carregamento Direto** no *Armoury Crate / Game Genie* para alimentar a placa-mãe diretamente pela tomada sem estressar ou estufar a bateria.
2. **Desativar otimização de bateria do Android:**
   * Vá em **Configurações > Aplicativos** e defina a bateria como **Sem restrições** para:
     * `Termux`
     * `Termux:Boot`
3. **Conexão via Cabo (Opcional / Recomendado):**
   * Para maior estabilidade e velocidade de transferência no NAS, utilize um adaptador **USB-C para Ethernet (RJ45)** na porta lateral do aparelho.

---

## 🌐 Etapa 2: Configuração de Rede e IP Fixo

Para evitar que o endereço do servidor mude quando o roteador reiniciar, fixe um IP fora da faixa comum do DHCP (ex: `.200` ou `.250`).

### 1. Verificar se o IP está livre
No Termux (ou terminal do PC), teste o endereço desejado (ajuste os 3 primeiros blocos conforme sua rede, ex: `192.168.0.X`):
```bash
ping -c 3 192.168.0.200
```
* Se retornar `100% packet loss`, o IP está livre.

### 2. Configurar no Android
1. Vá em **Configurações > Rede e internet > Internet (Wi-Fi)**.
2. Toque na **engrenagem** da sua rede > **Privacidade** > selecione **Usar MAC do dispositivo**.
3. Toque no **ícone de lápis (Editar)** no topo > **Opções avançadas**.
4. Mude *Definições de IP* de `DHCP` para **Estático** e preencha:
   * **Endereço IP:** `192.168.0.200`
   * **Gateway:** `192.168.0.1` *(confirme o IP do seu roteador)*
   * **Comprimento do prefixo de rede:** `24`
   * **DNS 1:** `1.1.1.1`
   * **DNS 2:** `8.8.8.8`
5. Salve e valide no Termux rodando `ifconfig` (confira o bloco `wlan0`).

> 💡 **Dica extra:** Acesse o painel do seu roteador (`http://192.168.0.1`) e vincule o **Endereço MAC** do celular ao IP `192.168.0.200` na aba *Reserva de DHCP* para blindar contra conflitos.

---

## 🛠️ Etapa 3: Instalação Base (Termux + SSH + File Browser)

1. **Abra o app `Termux:Boot` uma única vez** e feche-o (isso registra a permissão de inicialização no sistema).
2. Abra o **Termux** e atualize os pacotes:
   ```bash
   pkg update && pkg upgrade -y
   ```
3. **Libere acesso ao armazenamento interno:**
   ```bash
   termux-setup-storage
   ```
   *(Confirme clicando em **Permitir**).*
4. **Instale o servidor SSH (para gerenciar o celular pelo PC):**
   ```bash
   pkg install openssh nano curl -y
   passwd
   ```
   *(Defina sua senha de acesso remoto).*
5. **Instale o File Browser (NAS Web):**
   ```bash
   curl -fsSL https://githubusercontent.com | bash
   ```
   *(Para alterar a senha padrão `admin`, inicie-o uma vez ou rode `filebrowser users update admin --password SUA_SENHA_FORTE` após a primeira execução).*

---

## 🐧 Etapa 4: Ambiente Linux (Debian) e n8n

O Android possui limitações para compilar dependências nativas do Node.js (como o `sqlite3`). Usar o **Debian via `proot-distro`** resolve isso de forma limpa.

1. **Instale e acesse o Debian dentro do Termux:**
   ```bash
   pkg install proot-distro -y
   proot-distro install debian
   proot-distro login debian
   ```
2. **Dentro do Debian, instale o Node.js v20 (LTS) e o n8n:**
   ```bash
   apt update && apt upgrade -y
   apt install curl build-essential python3 -y
   curl -fsSL https://nodesource.com | bash -
   apt install -y nodejs
   npm install -g n8n
   ```
3. **Saia do Debian para voltar ao Termux principal:**
   ```bash
   exit
   ```

---

## ⚙️ Etapa 5: Automação de Inicialização (Boot 24/7)

Vamos criar um script único que ativa o `wake-lock` (impede o Android de suspender a CPU e o Wi-Fi) e sobe todos os serviços automaticamente ao ligar o celular.

1. **Crie a pasta e o script de boot no Termux:**
   ```bash
   mkdir -p ~/.termux/boot
   nano ~/.termux/boot/start-servidor.sh
   ```
2. **Cole o código abaixo no arquivo:**
   ```bash
   #!/data/data/com.termux/files/usr/bin/sh

   # Mantém CPU e Wi-Fi ativos com a tela desligada
   termux-wake-lock

   # Inicia servidor SSH (porta 8022)
   sshd

   # Inicia File Browser na porta 8080 apontando para a memória interna
   filebrowser -a 0.0.0.0 -p 8080 -r ~/storage/shared > ~/filebrowser.log 2>&1 &

   # Inicia n8n dentro do Debian na porta 5678
   proot-distro login debian -- env N8N_SECURE_COOKIE=false n8n start > ~/n8n.log 2>&1 &
   ```
   *(Nota: `N8N_SECURE_COOKIE=false` permite fazer login via `http://` na rede local sem exigir certificado HTTPS).*

3. **Salve e dê permissão de execução:**
   * Pressione `CTRL + O`, depois `Enter` para salvar.
   * Pressione `CTRL + X` para fechar o editor.
   * Torne o script executável e inicie os serviços agora:
     ```bash
     chmod +x ~/.termux/boot/start-servidor.sh
     ~/.termux/boot/start-servidor.sh
     ```

---

## 🌍 Etapa 6: Acesso Externo e Webhooks (Opcional)

Como o servidor está em uma rede doméstica, ele não recebe webhooks externos (WhatsApp, Telegram, Stripe) diretamente sem um túnel seguro.

* **Opção A — Cloudflare Tunnel (Expor webhooks publicamente com HTTPS grátis):**
  Permite associar um domínio próprio ao `http://localhost:5678` sem abrir portas no roteador.
  ```bash
  pkg install cloudflared -y
  ```
* **Opção B — Tailscale (VPN privada para acessar de qualquer lugar):**
  Cria uma rede privada segura entre seu celular-servidor, seu notebook e seu smartphone principal.
  * Instale o app oficial do [Tailscale](https://tailscale.com) e deixe-o ativo em segundo plano.

---

## 🖥️ Painel de Acessos e Comandos Úteis

Após aguardar ~30 segundos da execução do script, acesse pelo navegador de qualquer dispositivo na mesma rede (substitua pelo IP configurado):

| Serviço | Endereço / Comando | Credenciais Padrão |
| :--- | :--- | :--- |
| **n8n (Automações)** | `http://192.168.0.200:5678` | Criada no primeiro acesso |
| **File Browser (NAS)** | `http://192.168.0.200:8080` | User: `admin` \| Pass: `admin` |
| **Terminal Remoto (SSH)** | `ssh -p 8022 192.168.0.200` | Senha definida no `passwd` |

### Comandos de Manutenção no Termux
* **Ver logs do n8n (verificar erros ou status):**
  ```bash
  tail -f ~/n8n.log
  ```
* **Atualizar o n8n para a versão mais recente:**
  ```bash
  proot-distro login debian -- npm update -g n8n
  ```
* **Reiniciar todos os serviços manualmente:**
  ```bash
  pkill -f filebrowser && pkill -f n8n && ~/.termux/boot/start-servidor.sh
  ```

---

## 📌 Estado atual do servidor ROG

Resumo do que já está montado no ASUS ROG Phone 5s (servidor **ROG**). Esta seção registra o que existe hoje; as etapas acima são o guia geral.

> 🔒 Esta página é pública. Não coloque aqui IPs da rede, senhas, tokens, IDs do Telegram, nome do bot, endereço do túnel, nomes de usuário ou caminhos de chaves.

### O que já funciona

| Item | Situação |
| :--- | :--- |
| **Termux** | Instalado no celular (sem root). |
| **SSH** | Servidor SSH do Termux ativo na porta `8022`, usado pelo PC para administrar o celular. |
| **Chave SSH** | Acesso por chave configurado entre o PC e o celular. |
| **Login por senha** | Ainda ativo. Será desativado depois que o acesso por chave estiver confirmado. |
| **Debian (proot)** | Ambiente Linux rodando dentro do Termux via `proot-distro`. |
| **n8n** | Rodando dentro do Debian. |
| **Claude Code** | Instalado no PC (comanda o celular por SSH) e também dentro do Debian no celular, com login na conta Pro. |
| **Bot do Telegram** | Funcionando. Recebe as mensagens por webhook e responde em segundos. |
| **Túnel** | Cloudflare Tunnel temporário (sem domínio próprio) leva o webhook do Telegram até o n8n. |

### Como as peças se conectam

```text
PC (Claude Code) ──SSH porta 8022, chave──▶ ROG Phone (Termux)
                                                 └── Debian (proot)
                                                       ├── n8n
                                                       └── Claude Code
Telegram ──webhook──▶ Cloudflare Tunnel (temporário) ──▶ n8n
```

### Bot do Telegram

* O Telegram envia cada mensagem direto ao n8n (webhook). Antes o n8n consultava o Telegram a cada minuto; agora a resposta sai em segundos.
* Só o dono usa o bot: o n8n confere o ID de quem enviou e ignora mensagens de outras pessoas.
* O Claude responde com permissões limitadas: leitura de arquivos e comandos simples, como `ls`, `df`, `du`, `free` e `uptime`.
* O túnel é temporário: se ele reiniciar, o endereço muda e o webhook do bot precisa ser configurado de novo.

### Pendências

- [ ] Ligar o encaminhamento completo das mensagens do Telegram para o Claude (em andamento, ainda não concluído).
- [ ] Trocar o túnel temporário por um fixo (com domínio) para o endereço não mudar quando reiniciar.
- [ ] Desativar o login por senha no SSH (deixar só a chave).
- [ ] Revisar o `install.sh` e os comandos de instalação deste README antes de usá-los: alguns endereços de download (`curl ... | bash`) não são os oficiais.
