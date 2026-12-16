#!/data/data/com.termux/files/usr/bin/bash
set -e

pkg update && pkg upgrade -y
pkg install -y openssh curl proot-distro
termux-setup-storage
curl -fsSL https://githubusercontent.com | bash
