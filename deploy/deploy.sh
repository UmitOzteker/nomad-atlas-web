#!/usr/bin/env bash
# Projeyi EC2 sunucusuna gönderir ve Docker Compose ile (yeniden) başlatır.
# Git'e eklenmeyen dosyalar (gizli ayarlar, node_modules vb.) gönderilmez.
# Kullanım:  bash deploy/deploy.sh ubuntu@SUNUCU_IP ~/.ssh/nomadatlas.pem
set -euo pipefail
cd "$(dirname "$0")/.."

HOST="${1:?Kullanım: bash deploy/deploy.sh ubuntu@SUNUCU_IP ANAHTAR.pem}"
KEY="${2:?SSH anahtar dosyası (.pem) gerekli}"
ENV_FILE=deploy/.env.production
[ -f "$ENV_FILE" ] || { echo "Önce: bash deploy/make-env.sh http://SUNUCU_IP" >&2; exit 1; }

SSH=(ssh -i "$KEY" -o StrictHostKeyChecking=accept-new "$HOST")

echo "==> Dosyalar gönderiliyor"
"${SSH[@]}" 'rm -rf ~/nomadatlas/app && mkdir -p ~/nomadatlas/app'
git ls-files -co --exclude-standard -z \
  | tar --null -czf - -T - \
  | "${SSH[@]}" 'tar -xzf - -C ~/nomadatlas/app'
scp -i "$KEY" -q "$ENV_FILE" "$HOST:nomadatlas/.env"
"${SSH[@]}" 'chmod 600 ~/nomadatlas/.env'

echo "==> İmajlar derleniyor ve başlatılıyor (ilk seferde birkaç dakika sürer)"
"${SSH[@]}" 'cd ~/nomadatlas/app && docker compose -p nomadatlas --env-file ~/nomadatlas/.env up -d --build && docker image prune -f > /dev/null && docker compose -p nomadatlas ps'

echo "==> Bitti: $(grep ^PUBLIC_URL= "$ENV_FILE" | cut -d= -f2-)"
