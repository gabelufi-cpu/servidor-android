#!/data/data/com.termux/files/usr/bin/bash
set -e

echo "=== Iniciando configuracao do Servidor Android ==="

pkg update && pkg upgrade -y
pkg install openssh nano curl proot-distro -y
termux-setup-storage

curl -fsSL https://githubusercontent.com | bash

proot-distro install debian
proot-distro login debian -- bash -c "
  apt update && apt upgrade -y
  apt install curl build-essential python3 -y
  curl -fsSL https://nodesource.com | bash -
  apt install -y nodejs
  npm install -g n8n
"

mkdir -p ~/.termux/boot
cat << 'EOF' > ~/.termux/boot/start-servidor.sh
#!/data/data/com.termux/files/usr/bin/sh
termux-wake-lock
sshd
filebrowser -a 0.0.0.0 -p 8080 -r ~/storage/shared > ~/filebrowser.log 2>&1 &
proot-distro login debian -- env N8N_SECURE_COOKIE=false n8n start > ~/n8n.log 2>&1 &
EOF

chmod +x ~/.termux/boot/start-servidor.sh

echo "Defina sua senha para o acesso remoto SSH:"
passwd

~/.termux/boot/start-servidor.sh
echo "=== Instalacao concluida! Acesse nas portas 5678 (n8n) e 8080 (NAS) ==="
