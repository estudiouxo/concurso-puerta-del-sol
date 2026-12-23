# Decisiones técnicas

## Motor

Remotion 4.0.550 con three.js dentro (`@remotion/three`). Remotion dibuja frame a frame, así que el resultado es el mismo en cada render.

## Imagen calculada por un sombreador propio

La primera imagen, con geometría sencilla de three.js, parecía un dibujo. Ahora cada píxel lo calcula un sombreador WebGL2 escrito para este proyecto: lanza rayos contra la escena, calcula sombras suaves y reflejos en el suelo mojado, y promedia muchas muestras. No intervienen programas de modelado 3D ni generadores de vídeo.

El equipo es un Mac Intel de dos núcleos con gráfica integrada: como el render no es en tiempo real, se cambia velocidad por calidad. Cada dibujo se reparte en teselas para que la gráfica no se reinicie.

## Desenfoque

Profundidad de campo y movimiento salen de las propias muestras: cada una usa un punto distinto de la lente y del instante.

## Render

Chrome instalado, secuencia PNG y codificación con el `ffmpeg` del sistema. El Chrome y el `ffmpeg` que trae Remotion no funcionan bien en macOS 13.
