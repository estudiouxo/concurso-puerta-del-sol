# Decisiones técnicas

## Motor

Remotion 4.0.550 con three.js dentro (`@remotion/three`). Remotion dibuja frame a frame, así que el resultado es el mismo en cada render.

## Geometría en vez de trazado de rayos

El equipo es un Mac Intel de dos núcleos con gráfica integrada. La referencia parece lanzar un rayo por píxel; aquí la escena se construye con geometría y texturas, que este equipo dibuja mucho más rápido.

## Desenfoque

Un desenfoque radial en la imagen ya dibujada, no varias muestras por frame: multiplicar las muestras multiplica el tiempo de render.

## Render

Chrome instalado, secuencia PNG y codificación con el `ffmpeg` del sistema. El Chrome y el `ffmpeg` que trae Remotion no funcionan bien en macOS 13.
