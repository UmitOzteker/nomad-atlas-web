#!/usr/bin/env bash
# Yeni Ubuntu (24.04) EC2 sunucusunda BİR KEZ çalıştırılır: swap + Docker kurulumu.
# Kullanım (sunucuda):  bash server-setup.sh
set -euo pipefail

# 1 GB RAM'li küçük sunucuda derleme sırasında bellek yetmezse diye 2 GB swap
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab > /dev/null
fi

# Docker ve Compose (Ubuntu'nun kendi paket deposundan)
sudo apt-get update -y
sudo apt-get install -y docker.io docker-compose-v2
sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"

echo "Kurulum tamam. Docker grubunun geçerli olması için oturumu kapatıp yeniden bağlanın."
