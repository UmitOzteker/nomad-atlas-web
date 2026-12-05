#!/usr/bin/env bash
# Canlı sunucu için deploy/.env.production dosyasını güçlü rastgele değerlerle üretir.
# Dosya git'e EKLENMEZ. Yönetici şifresi bu dosyadaki ADMIN_PASSWORD satırındadır.
# Kullanım:  bash deploy/make-env.sh http://SUNUCU_IP
set -euo pipefail
cd "$(dirname "$0")/.."

PUBLIC_URL="${1:?Kullanım: bash deploy/make-env.sh http://SUNUCU_IP}"
OUT=deploy/.env.production
if [ -f "$OUT" ]; then
  echo "$OUT zaten var; mevcut şifreler korunuyor. Yeniden üretmek için önce silin." >&2
  exit 1
fi

rand() { python -c "import secrets,string;a=string.ascii_letters+string.digits;print(''.join(secrets.choice(a) for _ in range($1)))"; }
# Yerel ayarlardaki isteğe bağlı değerler (varsa) aynen taşınır
prop() { grep -s "^$1=" "$2" | head -1 | cut -d= -f2- || true; }
TP_TOKEN=$(prop travelpayouts.token backend/src/main/resources/application-secrets.properties)
MM_EMAIL=$(prop VITE_MYMEMORY_EMAIL frontend/.env.local)

cat > "$OUT" <<ENV
PUBLIC_URL=$PUBLIC_URL
HTTP_PORT=80
DB_USER=seyahat_user
DB_PASSWORD=$(rand 24)
DB_ROOT_PASSWORD=$(rand 24)
JWT_SECRET=$(rand 48)
ADMIN_USERNAME=admin
ADMIN_PASSWORD=$(rand 14)
ADMIN_EMAIL=
TRAVELPAYOUTS_TOKEN=$TP_TOKEN
MYMEMORY_EMAIL=$MM_EMAIL
ENV
echo "$OUT oluşturuldu (yönetici şifresi: ADMIN_PASSWORD satırı)."
