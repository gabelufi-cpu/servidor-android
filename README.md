📱 Servidor Caseiro Android (n8n + NAS + SSH) — Sem Root v0.2

Guia completo e automatizado para transformar um smartphone Android (testado no ASUS ROG Phone 5s — 8GB RAM / 128GB) em um servidor doméstico 24/7 de baixo consumo energético, rodando n8n para automações e File Browser como nuvem local (NAS), sem necessidade de root.

📋 Índice

1. Por que usar um celular como servidor?
2. Requisitos e Downloads
3. Instalação Automática (1 Comando)
4. Etapa 1: Otimização de Hardware e Bateria
5. Etapa 2: Configuração de Rede e IP Fixo
6. Etapa 3: Instalação Manual — Base (Termux + SSH + File Browser)
7. Etapa 4: Instalação Manual — Ambiente Linux (Debian) e n8n
8. Etapa 5: Automação de Inicialização (Boot 24/7)
9. Etapa 6: Acesso Externo e Webhooks (Opcional)
10. Painel de Acessos e Comandos Úteis

💡 Por que usar um celular como servidor?

• Baixo consumo de energia: Gasta uma fração da energia de um PC ou mini-PC ligado 24/7.
• Nobreak nativo: A própria bateria interna segura o servidor em quedas rápidas de luz.
• Hardware dedicado: Processadores móveis modernos (como o Snapdragon 888+) sobram para rodar fluxos do n8n, scripts Python/Node.js e transferência de arquivos na rede local.

📦 Requisitos e Downloads

⚠️ Atenção: Não baixe o Termux pela Google Play Store (a versão lá está desatualizada e quebra pacotes). Utilize exclusivamente o F-Droid ou os repositórios oficiais do GitHub.

Ferramenta	Função	Link Oficial
F-Droid
	Loja de aplicativos open-source	f-droid.org
Termux
	Terminal Linux para Android	F-Droid | GitHub
Termux:Boot
	Executa scripts ao ligar o aparelho	F-Droid | GitHub
File Browser
	Interface Web para arquivos (NAS)	GitHub
n8n
	Plataforma de automação de fluxos	GitHub


🚀 Instalação Automática (1 Comando)

Se você já concluiu as Etapas 1 e 2 (bateria e IP fixo) e abriu o Termux:Boot uma vez, pode instalar e configurar tudo automaticamente (SSH, File Browser, Debian, Node.js, n8n e script de inicialização) com um único comando no Termux:
bash
pkg update -y && pkg upgrade -y && pkg install -y curl && bash <(curl -fsSL https://raw.githubusercontent.com/SEU-USUARIO/SEU-REPOSITORIO/main/install.sh)
Use o código com cuidado.
💡 Nota: Caso queira rodar a instalação completa sem depender de um script externo no GitHub, copie e cole o bloco abaixo diretamente no Termux (ele executa todas as etapas de software de uma só vez):
bash
pkg update -y && pkg upgrade -y && \
termux-setup-storage && \
pkg install -y openssh nano curl proot-distro && \
curl -fsSL https://raw.githubusercontent.com/filebrowser/get/master/get.sh | bash && \
proot-distro install debian && \
proot-distro login debian -- bash -c "apt update && apt upgrade -y && apt install -y curl build-essential python3 && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && apt install -y nodejs && npm install -g n8n" && \
mkdir -p ~/.termux/boot && \
cat << 'EOF' > ~/.termux/boot/start-servidor.sh
#!/data/data/com.termux/files/usr/bin/sh
termux-wake-lock
sshd
filebrowser -a 0.0.0.0 -p 8080 -r ~/storage/shared > ~/filebrowser.log 2>&1 &
proot-distro login debian -- env N8N_SECURE_COOKIE=false n8n start > ~/n8n.log 2>&1 &
EOF
chmod +x ~/.termux/boot/start-servidor.sh && \
echo "✅ Instalação concluída! Defina sua senha SSH abaixo:" && \
passwd && \
~/.termux/boot/start-servidor.sh
Use o código com cuidado.

🔋 Etapa 1: Otimização de Hardware e Bateria

1. Carregamento Direto (Bypass Charging):
	• Exclusivo linha ROG Phone / aparelhos compatíveis: Ative o Carregamento Direto no Armoury Crate / Game Genie para alimentar a placa-mãe diretamente pela tomada sem estressar ou estufar a bateria.
2. Desativar otimização de bateria do Android:
	• Vá em Configurações > Aplicativos e defina a bateria como Sem restrições para:
		• Termux
		• Termux:Boot
3. Conexão via Cabo (Opcional / Recomendado):
	• Para maior estabilidade e velocidade de transferência no NAS, utilize um adaptador USB-C para Ethernet (RJ45) na porta lateral do aparelho.

🌐 Etapa 2: Configuração de Rede e IP Fixo

Para evitar que o endereço do servidor mude quando o roteador reiniciar, fixe um IP fora da faixa comum do DHCP (ex: .200 ou .250).

1. Verificar se o IP está livre

No Termux (ou terminal do PC), teste o endereço desejado (ajuste os 3 primeiros blocos conforme sua rede, ex: 192.168.0.X):
bash
ping -c 3 192.168.0.200
Use o código com cuidado.
• Se retornar 100% packet loss, o IP está livre.

2. Configurar no Android

1. Vá em Configurações > Rede e internet > Internet (Wi-Fi).
2. Toque na engrenagem da sua rede > Privacidade > selecione Usar MAC do dispositivo.
3. Toque no ícone de lápis (Editar) no topo > Opções avançadas.
4. Mude Definições de IP de DHCP para Estático e preencha:
	• Endereço IP: 192.168.0.200
	• Gateway: 192.168.0.1 (confirme o IP do seu roteador)
	• Comprimento do prefixo de rede: 24
	• DNS 1: 1.1.1.1
	• DNS 2: 8.8.8.8
5. Salve e valide no Termux rodando ifconfig (confira o bloco wlan0).
💡 Dica extra: Acesse o painel do seu roteador (http://192.168.0.1) e vincule o Endereço MAC do celular ao IP 192.168.0.200 na aba Reserva de DHCP para blindar contra conflitos.

🛠️ Etapa 3: Instalação Manual — Base (Termux + SSH + File Browser)

(Pule para a Etapa 6 caso tenha usado a Instalação Automática).
1. Abra o app Termux:Boot uma única vez e feche-o (isso registra a permissão de inicialização no sistema).
2. Abra o Termux e atualize os pacotes:bash
pkg update && pkg upgrade -y
Use o código com cuidado.
3. Libere acesso ao armazenamento interno:bash
termux-setup-storage
Use o código com cuidado.
(Confirme clicando em Permitir).
4. Instale o servidor SSH (para gerenciar o celular pelo PC):bash
pkg install openssh nano curl -y
passwd
Use o código com cuidado.
(Defina sua senha de acesso remoto).
5. Instale o File Browser (NAS Web):bash
curl -fsSL https://raw.githubusercontent.com/filebrowser/get/master/get.sh | bash
Use o código com cuidado.
(Para alterar a senha padrão admin, inicie-o uma vez ou rode filebrowser users update admin --password SUA_SENHA_FORTE após a primeira execução).

🐧 Etapa 4: Instalação Manual — Ambiente Linux (Debian) e n8n

O Android possui limitações para compilar dependências nativas do Node.js (como o sqlite3). Usar o Debian via proot-distro resolve isso de forma limpa.
1. Instale e acesse o Debian dentro do Termux:bash
pkg install proot-distro -y
proot-distro install debian
proot-distro login debian
Use o código com cuidado.
2. Dentro do Debian, instale o Node.js v20 (LTS) e o n8n:bash
apt update && apt upgrade -y
apt install curl build-essential python3 -y
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
npm install -g n8n
Use o código com cuidado.
3. Saia do Debian para voltar ao Termux principal:bash
exit
Use o código com cuidado.

⚙️ Etapa 5: Automação de Inicialização (Boot 24/7)

Vamos criar um script único que ativa o wake-lock (impede o Android de suspender a CPU e o Wi-Fi) e sobe todos os serviços automaticamente ao ligar o celular.
1. Crie a pasta e o script de boot no Termux:bash
mkdir -p ~/.termux/boot
nano ~/.termux/boot/start-servidor.sh
Use o código com cuidado.
2. Cole o código abaixo no arquivo:bash
#!/data/data/com.termux/files/usr/bin/sh

# Mantém CPU e Wi-Fi ativos com a tela desligada
termux-wake-lock

# Inicia servidor SSH (porta 8022)
sshd

# Inicia File Browser na porta 8080 apontando para a memória interna
filebrowser -a 0.0.0.0 -p 8080 -r ~/storage/shared > ~/filebrowser.log 2>&1 &

# Inicia n8n dentro do Debian na porta 5678
proot-distro login debian -- env N8N_SECURE_COOKIE=false n8n start > ~/n8n.log 2>&1 &
Use o código com cuidado.
(Nota: N8N_SECURE_COOKIE=false permite fazer login via http:// na rede local sem exigir certificado HTTPS).
3. Salve e dê permissão de execução:
	• Pressione CTRL + O, depois Enter para salvar.
	• Pressione CTRL + X para fechar o editor.
	• Torne o script executável e inicie os serviços agora:bash
chmod +x ~/.termux/boot/start-servidor.sh
~/.termux/boot/start-servidor.sh
Use o código com cuidado.

🌍 Etapa 6: Acesso Externo e Webhooks (Opcional)

Como o servidor está em uma rede doméstica, ele não recebe webhooks externos (WhatsApp, Telegram, Stripe) diretamente sem um túnel seguro.
• Opção A — Cloudflare Tunnel (Expor webhooks publicamente com HTTPS grátis):
Permite associar um domínio próprio ao http://localhost:5678 sem abrir portas no roteador.bash
pkg install cloudflared -y
Use o código com cuidado.
