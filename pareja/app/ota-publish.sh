#!/usr/bin/env bash
# Publica una actualización por aire (solo la parte web). Uso: VITE_PAIR_KEY=... ./ota-publish.sh <etiqueta> <minNative>
# Requiere CLOUDFLARE_API_TOKEN con permiso R2. La clave de emparejamiento va en el paquete, que NO es público (el servidor lo firma).
set -euo pipefail
V="${1:?etiqueta, ej: ota-1}"; MIN="${2:-0}"
cd "$(dirname "$0")"
npx vite build >/dev/null
FILE="bundle-$V.zip"; rm -f "/tmp/$FILE"
(cd dist && zip -qr "/tmp/$FILE" .)
cd ../worker
npx wrangler r2 object put "pareja-photos/ota/$FILE" --file "/tmp/$FILE" --content-type application/zip --remote
printf '{"version":"%s","file":"%s","minNative":%s}' "$V" "$FILE" "$MIN" > /tmp/latest.json
npx wrangler r2 object put "pareja-photos/ota/latest.json" --file /tmp/latest.json --content-type application/json --remote
echo "OTA publicada: $V"
