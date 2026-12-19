# 📱 Servidor Caseiro Android (n8n + NAS + SSH + Agente PC) — Sem Root v0.2

Guia prático para transformar um smartphone Android (validado no **ASUS ROG Phone 5s — Android 13, 8GB RAM**) em um hub doméstico 24/7 de baixo consumo, executando **n8n** como orquestrador de automações, **File Browser** como nuvem local (NAS) e **SSH** para controlar um computador Windows na rede local — tudo sem acesso root.

---

## 📋 Índice
1. [Arquitetura e Benefícios](#-arquitetura-e-benefícios)
2. [Requisitos e Downloads](#-requisitos-e-downloads)
3. [Etapa 1: Energia, Bateria e Rede Cabeada](#-etapa-1-energia-bateria-e-rede-cabeada)
4. [Etapa 2: IP Fixo e Descoberta de Interface](#-etapa-2-ip-fixo-e-descoberta-de-interface)
5. [Etapa 3: Termux, SSH, tmux e File Browser](#-etapa-3-termux-ssh-tmux-e-file-browser)
6. [Etapa 4: Ambiente Debian e n8n Estável](#-etapa-4-ambiente-debian-e-n8n-estável)
7. [Etapa 5: Inicialização Blindada 24/7](#-etapa-5-inicialização-blindada-247)
8. [Etapa 6: Integração com PC Windows 11 via SSH](#-etapa-6-integração-com-pc-windows-11-via-ssh)
9. [Etapa 7: Acesso Externo e Webhooks (Opcional)](#-etapa-7-acesso-externo-e-webhooks-opcional)
10. [Painel de Acessos e Manutenção](#-painel-de-acessos-e-manutenção)

---

## 💡 Arquitetura e Benefícios
* **Cérebro Orquestrador (Android):** Consome pouquíssima energia, conta com bateria interna como nobreak natural e coordena fluxos, memória e integrações 24/7.
* **Braço Executor (PC Windows):** Assume tarefas pesadas (manipulação de discos, scripts locais, softwares desktop e dispositivos da rede) acionado sob demanda pelo n8n via SSH.
* **Isolamento Seguro:** Opera sem root, mantendo serviços encapsulados via `proot-distro` e sessões persistentes no `tmux`.

---

## 📦 Requisitos e Downloads

> ⚠️ **Importante:** Instale o Termux e seus complementos exclusivamente pelo [F-Droid](https://f-droid.org) ou pelas releases oficiais no GitHub. A versão da Google Play Store é obsoleta e apresenta falhas de repositório.

* **F-Droid:** Loja de aplicativos open-source ([f-droid.org](https://f-droid.org)).
* **Termux:** Emulador de terminal Linux para Android (via F-Droid).
* **Termux:Boot:** Dispara scripts automaticamente ao ligar o aparelho (via F-Droid).
* **File Browser:** Gerenciador de arquivos via navegador para criar seu NAS local.
* **n8n:** Plataforma de automação de fluxos e agentes de IA.

---

## 🔋 Etapa 1: Energia, Bateria e Rede Cabeada

1. **Carregamento Direto (Bypass Charging):**
   * Em aparelhos compatíveis (como a linha ROG Phone), ative o **Carregamento Direto** no *Armoury Crate / Game Genie* para alimentar o aparelho direto pela fonte sem desgastar a bateria.
2. **Remover Restrições de Segundo Plano:**
   * Acesse **Configurações > Aplicativos**, selecione `Termux` e `Termux:Boot` e marque a bateria como **Sem restrições**.
3. **Adaptador Ethernet USB-C (Recomendado):**
   * Conectar um adaptador RJ45 na porta lateral reduz latência, evita quedas de Wi-Fi e acelera transferências de arquivos no NAS.

---

## 🌐 Etapa 2: IP Fixo e Descoberta de Interface

Fixe um endereço fora da faixa automática do seu roteador (exemplo: `192.168.0.200`) para que os links locais nunca mudem.

1. **Verifique se o IP está livre** rodando `ping -c 3 192.168.0.200` (se houver 100% de perda, está disponível).
2. **Configure no Android:** Em **Configurações > Rede e internet**, mude o IP de `DHCP` para **Estático** (`192.168.0.200`, Gateway `192.168.0.1`, Prefixo `24`, DNS `1.1.1.1` e `8.8.8.8`) e use o MAC real do dispositivo.
3. **Descubra o IP e o usuário no Termux:** Como o Android bloqueia `ip route get` sem root, instale o `net-tools` e consulte a interface ativa (`wlan0` para Wi-Fi ou `eth0` para cabo):
   ```bash
   pkg install net-tools -y
   ifconfig
   whoami
   ```

---

## 🛠️ Etapa 3: Termux, SSH, tmux e File Browser

1. **Abra o app `Termux:Boot` uma vez** e feche-o para registrar a permissão de boot.
2. **Atualize os pacotes e libere o armazenamento interno:**
   ```bash
   pkg update && pkg upgrade -y
   termux-setup-storage
   ```
3. **Instale SSH, tmux, curl e nano:**
   ```bash
   pkg install openssh tmux nano curl -y
   passwd
   sshd
   ```
   *(A porta padrão do SSH no Termux é `8022`. Conecte-se pelo PC usando `ssh -p 8022 SEU_USUARIO@192.168.0.200`).*
4. **Instale o File Browser (NAS Web):**
   ```bash
   curl -fsSL https://githubusercontent.com | bash
   ```
   *(Altere a senha padrão `admin` no primeiro acesso pelo navegador).*

---

## 🐧 Etapa 4: Ambiente Debian e n8n Estável

Para evitar erros de compilação de módulos nativos (como `sqlite3`) no Android, instale o **Debian** via `proot-distro`:

1. **Instale e entre no container Debian:**
   ```bash
   pkg install proot-distro -y
   proot-distro install debian
   proot-distro login debian
   ```
2. **Instale Node.js LTS e o n8n dentro do Debian:**
   ```bash
   apt update && apt upgrade -y
   apt install curl build-essential python3 -y
   curl -fsSL https://nodesource.com | bash -
   apt install -y nodejs
   npm install -g n8n
   exit
   ```

---

## ⚙️ Etapa 5: Inicialização Blindada 24/7

Rodar o `n8n` apenas com `&` no Termux pode encerrar o processo quando o terminal fecha. Além disso, oscilações de rede podem derrubar o serviço se a telemetria externa estiver ativa. O script abaixo usa **`tmux`** e desativa diagnósticos externos para garantir operação contínua:

1. **Crie o script principal (`~/iniciar-jarvis.sh`):**
   ```bash
   cat << 'EOF' > ~/iniciar-jarvis.sh
   #!/data/data/com.termux/files/usr/bin/bash

   # Impede suspensão da CPU e da rede
   termux-wake-lock

   # Inicia SSH (porta 8022)
   sshd 2>/dev/null

   # Inicia File Browser (porta 8080) se não estiver ativo
   if ! pgrep -f "filebrowser" > /dev/null; then
       nohup filebrowser -a 0.0.0.0 -p 8080 -r ~/storage/shared > ~/filebrowser.log 2>&1 &
   fi

   # Inicia n8n (porta 5678) blindado no tmux e sem telemetria
   if ! tmux has-session -t jarvis 2>/dev/null; then
       tmux new-session -d -s jarvis 'proot-distro login debian -- bash -c "export N8N_DIAGNOSTICS_ENABLED=false N8N_VERSION_NOTIFICATIONS_ENABLED=false N8N_SECURE_COOKIE=false && n8n start"'
   fi
   EOF
   chmod +x ~/iniciar-jarvis.sh
   ```

2. **Vincule ao `Termux:Boot` para subir ao ligar o celular:**
   ```bash
   mkdir -p ~/.termux/boot
   ln -sf ~/iniciar-jarvis.sh ~/.termux/boot/start-servidor.sh
   ~/iniciar-jarvis.sh
   ```

---

## 💻 Etapa 6: Integração com PC Windows 11 via SSH

Para permitir que os fluxos do n8n executem tarefas no seu computador Windows 11 (organizar arquivos, gerenciar discos ou rodar scripts locais):

1. **No Windows 11**, abra o **Terminal / PowerShell como Administrador** (`PS C:\Windows\System32>`) e ative o servidor SSH nativo:
   ```powershell
   Add-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0
   Start-Service sshd
   Set-Service -Name sshd -StartupType 'Automatic'
   New-NetFirewallRule -Name 'OpenSSH-Server-In-TCP' -DisplayName 'OpenSSH Server (sshd)' -Enabled True -Direction Inbound -Protocol TCP -Action Allow -LocalPort 22 -Profile Private
   ```
2. **Descubra o IPv4 e o usuário do PC** no mesmo terminal usando `ipconfig` e `whoami` (use apenas o nome após a barra `\`).
3. **No painel do n8n (`http://192.168.0.200:5678`)**, crie uma credencial **SSH Password** apontando para o IPv4 do PC, porta `22`, usuário do Windows e senha da conta (não o PIN).

---

## 🌍 Etapa 7: Acesso Externo e Webhooks (Opcional)

* **Cloudflare Tunnel (`cloudflared`):** Expõe webhooks do n8n com HTTPS gratuito sem abrir portas no roteador (`pkg install cloudflared -y`).
* **Tailscale:** Cria uma rede VPN privada malha entre o celular-servidor e seus dispositivos remotos ([tailscale.com](https://tailscale.com)).

---

## 🖥️ Painel de Acessos e Manutenção

* **n8n (Orquestrador):** `http://192.168.0.200:5678`
* **File Browser (NAS):** `http://192.168.0.200:8080`
* **SSH no Celular:** `ssh -p 8022 SEU_USUARIO@192.168.0.200`

### Comandos Rápidos no Termux
* **Iniciar todos os serviços:** `~/iniciar-jarvis.sh`
* **Acompanhar o console do n8n ao vivo:** `tmux attach -t jarvis` *(para sair sem fechar, pressione `Ctrl + B`, solte e aperte `D`)*
* **Atualizar o n8n:** `tmux kill-session -t jarvis && proot-distro login debian -- npm update -g n8n && ~/iniciar-jarvis.sh`
