# Las doce campanadas

Vídeo vertical de 25 s animado por código para el concurso Motion Claude Code: una caída continua desde el espacio hasta el reloj de la Puerta del Sol, al ritmo de las campanadas de Nochevieja.

![Un fotograma por segundo del vídeo](previews/contactos.jpg)

## Instalación

Hacen falta Node 24, Python 3, `ffmpeg` y Google Chrome con aceleración gráfica.

```bash
npm install
```

`remotion.config.ts` apunta al Chrome de un Mac; en otro sistema hay que cambiar esa ruta o quitar la línea.

## Vista previa

Baja resolución, para revisar ritmo y montaje:

```bash
npm run previa
```

## Render final

1080×1920, 750 fotogramas. Deja el vídeo en `out/las-doce-campanadas.mp4`.

```bash
npm run render
```

## Cómo está hecho

- `src/motor/aerea.glsl.ts`: la Tierra, con el mapa nocturno de la NASA, y Madrid levantada desde OpenStreetMap.
- `src/motor/plaza.glsl.ts`: la plaza, el reloj, la gente, las banderas y los fuegos.
- `src/motor/barrio.glsl.ts`: el barrio que comparten las dos vistas, con la Gran Vía, el tráfico y la gente.
- `src/motor/camara.ts` y `src/motor/viaje.ts`: el recorrido de la cámara, atado a las campanadas.
- `scripts/audio.py`: toda la banda sonora, sintetizada.

La imagen la calcula el código de este repositorio; no intervienen generadores de vídeo ni programas de modelado.

## Documentos

- [Análisis de la referencia](reference-analysis.md)
- [Dirección creativa](creative-direction.md)
- [Decisiones técnicas](technical-decisions.md)
- [Diario de montaje](editing-log.md)
- [Créditos de materiales](asset-credits.md)
