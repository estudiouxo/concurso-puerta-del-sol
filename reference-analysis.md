# Análisis de la referencia: del espacio a la Puerta del Sol

## Qué se ha analizado

- Grabación de pantalla de un reel de Instagram (de otro creador), 54,4 s, 1206×2622, unos 48 fotogramas por segundo de media.
- El tramo que interesa va del segundo 37,6 al 45,9. Antes, del 34,3 al 37,6, se ve código superpuesto sobre la Tierra.
- Método: 1 imagen por segundo de todo el vídeo, 6 por segundo entre el 33 y el 47, fotogramas sueltos en grande y medición del sonido.

Límites: los tiempos tienen un margen de unos 0,2 s. El sonido se ha medido (volumen y espectro), no escuchado.

## Guía original (PDF del autor de la referencia)

El autor de la referencia publicó una guía; aquí se resume un extracto. Su prompt base pide 20 s, 9:16, un solo zoom sin cortes: Tierra de noche, península, Madrid, Gran Vía con coches y letreros, Puerta del Sol con el reloj y el oso y el madroño, y placa del kilómetro cero, con la escala en una esquina. Aconseja usar calles y edificios reales de OpenStreetMap, revisar un fotograma por segundo y corregir de uno en uno.

El reel enseña unos 8 s de ese viaje; la guía lo plantea de 20 s. Quien siga la guía tal cual obtendrá una pieza muy parecida: la historia propia es lo que nos distingue.

## El viaje en una línea

Unos 8 segundos, sin cortes aparentes: planeta entero, caída vertical, ciudad, vuelo rasante por una calle, giro, plaza, suelo y placa del Km 0.

## Cronología

| Segundo | Escala en pantalla | Qué se ve | Cámara |
|---|---|---|---|
| 37,7 | 10.000 km | Tierra entera de noche, borde azul | Empieza a caer |
| 37,8–38,5 | 1.000 km | Europa y la península iluminada | Caída vertical |
| 38,7–39,2 | 100 km | Madrid como un punto que estalla | Vertical, muy rápida |
| 39,3–39,7 | 10 km | Manchas y avenidas ámbar | Vertical |
| 39,8–40,2 | 1 km | Red de calles | Vertical |
| 40,3–41,0 | 100 m | Manzanas con volumen | Se levanta hacia el horizonte |
| 41,2–42,4 | 10 m | Vuelo por una calle con tráfico | Horizontal, con giro a partir del 41,8 |
| 42,4–43,3 | 10 m | Tejados y aparece la plaza con el reloj | Llega y frena |
| 43,5–44,3 | 1 m | Suelo mojado, placa pequeña | Baja y mira al suelo |
| 44,5–45,8 | 10 cm | Placa «Km. 0» | Se asienta y se queda quieta cerca de 1 s |
| 45,9 | | Corte a otra cosa | |

## Ritmo y aceleración

- La caída recorre unos 0,5 s por cada cambio de escala (10 veces más cerca).
- El tramo de calle y plaza dura unos 2 s en la misma escala: es el respiro donde el espectador reconoce el sitio.
- Vuelve a acelerar para bajar al suelo y frena en seco sobre la placa.
- Forma general: rápido, despacio, rápido, quieto.

## Escala

- Ocho órdenes de magnitud, de 10.000 km a 10 cm.
- La regla de abajo a la izquierda es el único grafismo. Crece, se reinicia y cambia de cifra: convierte el zoom en un dato que se entiende.
- El salto entre niveles se disimula con un desenfoque radial muy fuerte.

## Luz y color

| Momento | Dominante |
|---|---|
| Espacio | Negro y azul marino, halo azul |
| Ciudad desde arriba | Ámbar de farola sobre fondo oscuro |
| Plaza | Fachadas crema iluminadas, cielo casi negro, reflejos en el suelo |
| Placa | Granito gris, rojo y oro |

Va de frío a cálido: cuanto más cerca, más cálido.

## Composición y jerarquía

- El destino está siempre cerca del centro, un poco por encima.
- Un solo protagonista en cada momento: planeta, mancha de ciudad, calle, reloj, placa.
- El reloj de la Casa de Correos es la señal que dice «has llegado».
- El rótulo final ocupa el tercio superior y el dibujo el centro.

## Sonido

- Narración hasta el segundo 42,3 («Y mira»).
- Después, unos 3,5 s sin voz: un soplido entre el 42,6 y el 43,9 y un tono grave hasta el 45,8.
- La llegada se deja respirar. La voz vuelve con el corte.

## Cómo parece estar hecho (deducido del código visible)

No es seguro que ese código sea el del resultado, pero muestra:

- Un solo sombreador WebGL2 que lanza un rayo por píxel contra una esfera del tamaño de la Tierra.
- Capas de textura anidadas, cada una cuatro veces más pequeña, que se relevan al bajar.
- Un sombreador aparte para la parte cercana (ciudad y plaza).
- Granito, estrellas y brillos generados por código.
- Pequeños desplazamientos por fotograma para suavizar bordes y desenfoque.

## Qué conviene replicar y qué no

Replicar el lenguaje: caída continua, regla de escala, ritmo rápido-despacio-quieto, paso de frío a cálido, final detenido y silencio de voz al llegar.

No copiar: sus texturas, su código, sus rótulos ni el vídeo. La grabación no debe entrar en el repositorio público: es de otra persona y muestra datos del teléfono.

Nuestra pieza dura 20 s, más del doble que este viaje. Sobra tiempo para un arranque y un cierre ligados a la historia nueva.
