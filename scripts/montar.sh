#!/bin/bash
# Junta los fotogramas y la banda sonora en el MP4: ./scripts/montar.sh carpeta_de_png salida.mp4 [ancho]
set -euo pipefail
cd "$(dirname "$0")/.."
frames="$1"
salida="$2"
ancho="${3:-1080}"
mkdir -p out "$(dirname "$salida")"

python3 scripts/audio.py out/audio_crudo.wav
sonoridad=$(ffmpeg -hide_banner -nostats -i out/audio_crudo.wav -af ebur128 -f null - 2>&1 | awk '/^ +I:/ {v=$2} END {print v}')
ganancia=$(python3 -c "print(round(-14 - ($sonoridad), 2))")
ffmpeg -v error -y -i out/audio_crudo.wav -af "volume=${ganancia}dB,aresample=192000,alimiter=limit=0.84:level=false,aresample=48000" out/audio.wav

ffmpeg -v error -y -framerate 30 -pattern_type glob -i "$frames/*.png" -i out/audio.wav \
  -vf "scale=$ancho:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:v libx264 -preset slow -crf 17 -c:a aac -b:a 256k -shortest -movflags +faststart "$salida"
ffmpeg -hide_banner -nostats -i "$salida" -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak):"
