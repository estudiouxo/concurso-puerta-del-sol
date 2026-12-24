#!/bin/bash
# Render final por tramos: si se corta, al relanzarlo sigue por donde iba.
# ./scripts/render.sh
set -uo pipefail
cd "$(dirname "$0")/.."
destino=out/frames
total=$(awk '/DURACION =/ {gsub(";", ""); print $5}' src/guion.ts)
tramo=30
mkdir -p "$destino" out/tramos

for ((inicio = 0; inicio < total; inicio += tramo)); do
  fin=$((inicio + tramo - 1 < total - 1 ? inicio + tramo - 1 : total - 1))
  hecho="out/tramos/$inicio.hecho"
  [ -f "$hecho" ] && continue
  for intento in 1 2 3; do
    rm -rf out/tramos/actual
    if npx remotion render src/index.ts Pieza out/tramos/actual --sequence --image-format=png --concurrency=1 \
      --frames="$inicio-$fin" --timeout=1500000 --props='{"escala":1,"muestras":32}' --log=verbose >out/tramos/ultimo.log 2>&1 &&
      ! grep -qE 'CONTEXT_LOST|Stack Overflow' out/tramos/ultimo.log &&
      # Si la gráfica se reinicia, Remotion acaba sin error y deja fotogramas en blanco, que pesan muy poco.
      [ -z "$(find out/tramos/actual -name '*.png' -size -200k)" ]; then
      # Remotion numera cada tramo con sus propias cifras: se renombra con cuatro para que ordenen.
      for f in out/tramos/actual/*.png; do
        n=$(basename "$f" .png | grep -oE '[0-9]+$')
        mv "$f" "$destino/f_$(printf '%04d' "$((10#$n))").png"
      done
      touch "$hecho"
      echo "$(date '+%H:%M') fotogramas $inicio-$fin de $total"
      break
    fi
    echo "$(date '+%H:%M') fallo en $inicio-$fin, intento $intento"
    [ "$intento" = 3 ] && exit 1
  done
done

./scripts/montar.sh "$destino" out/las-doce-campanadas.mp4
