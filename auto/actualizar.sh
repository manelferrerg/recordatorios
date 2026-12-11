#!/bin/bash
# Lo ejecuta GitHub cada mañana. Baja de Dropbox el paquete protegido que deja el Mac,
# lo abre con CLAVE_DATOS, rehace la web y cifra las fichas privadas con CLAVE_WEB.
# Nada privado se escribe en el repositorio ni en el registro.
set -euo pipefail
if [ -z "${CLAVE_WEB:-}" ] || [ -z "${CLAVE_DATOS:-}" ]; then echo "Faltan las claves CLAVE_WEB y CLAVE_DATOS en Settings > Secrets."; exit 1; fi
ENLACE=$(tr -d ' \r\n' < auto/enlace.txt)
if [ -z "$ENLACE" ]; then echo "Falta el enlace de Dropbox en auto/enlace.txt"; exit 1; fi
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
curl -fsSL --retry 3 "$ENLACE" -o "$W/paquete.enc"
IV=$(head -n 1 "$W/paquete.enc" | tr -d '\r\n')
tail -n +2 "$W/paquete.enc" | openssl enc -d -aes-256-cbc -K "$CLAVE_DATOS" -iv "$IV" > "$W/p.tgz"
mkdir "$W/p"; tar -xzf "$W/p.tgz" -C "$W/p"
J="$W/p/recordatorios-todo.json"
N=$(python3 -c "import json,sys;print(len(json.load(open(sys.argv[1]))['items']))" "$J")
if [ "$N" -lt 1000 ]; then echo "Solo $N tareas: parece una exportación incompleta. No toco la web."; exit 1; fi
node "$W/p/reglas/preparar.js" "$J" "$W/prep.json" > /dev/null
python3 -I "$W/p/reglas/filtro.py" "$W/prep.json" "$W/pub.json" > /dev/null
HUELLA=$(cat "$W/prep.json" bake.json template17.html auto/montar.mjs | sha256sum | cut -c1-16)
if [ "$(cat auto/huella.txt 2>/dev/null)" = "$HUELLA" ]; then echo "Sin cambios desde ayer. No hace falta publicar."; exit 0; fi
node auto/montar.mjs "$W/prep.json" "$W/pub.json" template17.html bake.json index.html
echo "$HUELLA" > auto/huella.txt
git config user.name "Recordatorios (automático)"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add index.html auto/huella.txt
git commit -q -m "Web actualizada sola ($(TZ=Europe/Madrid date +%F))"
git push -q
echo "Web publicada: $N tareas leídas."
