# Las doce campanadas

Pieza para el concurso Motion Claude Code: del espacio al reloj de la Puerta del Sol en Nochevieja. Claude dirige y programa la animación; se prohíben Higgsfield y cualquier generador de vídeo.

Entrega: viernes 25 de diciembre de 2026 a las 19:00 de España. Hay que subir el vídeo de referencia, el vídeo propio y el repositorio público.

## Formato

1080x1920, 30 fps, 25 s (750 frames), MP4 H.264.

## Reglas

- Todo en español.
- La imagen debe parecer filmada y la calcula el código del proyecto: nada de Blender ni de otros programas de modelado o de vídeo.
- Todo movimiento es función pura del frame. Nada de `Math.random()` sin semilla, `Date.now()`, temporizadores ni animaciones CSS.
- Los colores, medidas y tipografías salen de `src/theme.ts`; los tiempos, de `src/guion.ts`.
- La cámara no se para nunca. Solo retrocede una vez, al final, para descubrir la celebración.
- Nada importante en el 8 % de arriba, el 22 % de abajo ni el 15 % de la derecha.
- El sonido de cada golpe va un frame después de su imagen.
- Cada escena se aprueba como imagen fija antes de animarla.
- No se afirma haber revisado imágenes que no se han mirado.
- El repositorio no lleva la grabación de referencia, claves ni material sin permiso de redistribución.

## Este equipo

Mac Intel de dos núcleos con macOS 13: se renderiza con el Chrome instalado, a secuencia PNG, y se codifica con el `ffmpeg` del sistema.
