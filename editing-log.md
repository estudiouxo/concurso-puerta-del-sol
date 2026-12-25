# Diario de montaje

## 23 de diciembre de 2026

- Análisis de la referencia a partir de una grabación de pantalla (`reference-analysis.md`).
- Consulta de tres cuadernos de NotebookLM del autor: concurso, animación con Claude, y color y composición (Kandinsky, Albers, Taffarel).
- Claude propone tres historias. El autor elige «Las doce campanadas».
- Guion de 600 frames y creación del repositorio.
- Primera imagen fija, el reloj a medianoche, construida con código. Correcciones tras mirarla: arco del frontón, corte de luz en la esfera, templete poco visible y rótulo encima del reloj.
- Auditoría en el cuaderno de color y composición: esfera demasiado grande, cielo más claro abajo, fuegos que competían con el reloj y tercio inferior con demasiados detalles. Corregido; segunda pasada: apto.
- El autor pide imagen real, no dibujo, calculada solo con código. Se sustituye el estilo por un sombreador propio de trazado de rayos. Primera prueba de la plaza: sobreexpuesta y con grano; ajustada y dibujada a 1080×1920.
- Auditoría de la plaza realista: el árbol competía con el reloj, reloj pequeño y descentrado, farolas y gorros distraían, cielo violáceo. Corregido; segunda pasada: apto como plano general. Unos 90 s por imagen a 1080×1920 en este equipo.
- El autor pide calidad de fotografía. Gente articulada con móviles, banderas, dentículos, piedra envejecida, un rebote de luz y revelado de cámara (profundidad de campo, halo, viñeta, grano). 72 muestras: unos 2 min 40 s por imagen de principio a fin.
- Primera prueba en movimiento (2 s de grúa hacia la torre): el sombreador se compila una vez y cada fotograma a media resolución tarda poco más de un segundo.
- El autor pide la máxima calidad: banderas de tela, gente variada y en movimiento, calle y fachada sucias. Duración ampliada a 25 s.
- Parte aérea con el mapa nocturno de la NASA y Madrid levantada desde OpenStreetMap. Fallos corregidos tras mirarla: anillo quemado sobre Madrid, edificios redondeados y vacío detrás de la Casa de Correos.
- Recorrido por la plaza, primer plano del reloj, fuegos, confeti y «Feliz 2027».
- Vista previa completa revisada: grano azulado al llegar a Madrid, manchas sin estructura a 100 km, destello del corte demasiado fuerte y final sin celebración. Corregido: carreteras y puntos en el mapa, destello atenuado y un retroceso final que descubre la plaza.
- Segunda auditoría de color y peso sobre el recorrido completo: fuegos con demasiados colores, torre que competía con la esfera, destello brusco y mapa pardo. Corregidos.
- El autor nota que el vídeo avanza a saltos: la cámara frenaba en cada campanada. Se cambia por una sola curva continua y el aire de los barridos pasa a ser uno solo.
- El autor pide meterse en una calle que lleve a la Puerta del Sol, como en la referencia. Se comprueba con OpenStreetMap que la calle de la Montera baja de la Gran Vía a Sol y se miran fotos libres de Wikimedia Commons (solo como referencia visual; no se usan ni se copian imágenes de Street View).
- Vuelo a pie de calle construido por código: fachadas con balcones de forja, comercios, farolillos, luces de Navidad y multitud. La primera versión con edificios sueltos tumbaba la gráfica; se sustituye por fórmulas para la calle y las manzanas.
- Auditoría del vuelo por la calle: los círculos rosas y blancos y los escaparates tiraban de la mirada y tapaban el reloj. Fuera el rosa, menos brillo y centro despejado.
- Medido el dibujo final: unos 120 s por fotograma de calle y plaza a 32 muestras (a 64, el doble, casi sin diferencia visible). Total estimado: 14 h.
- Dibujo final completo (750 fotogramas, 1080×1920, 32 muestras) en 11 h 14 min, sin tramos repetidos. Comprobado: 25 s, sin fotogramas negros ni vacíos, −14 LUFS, y un solo salto brusco, el fogonazo de medianoche. Revisada la hoja de un fotograma por segundo: los adornos de Navidad de la calle se leen como dianas y el paso del mapa a la calle se nota.
- El autor ve un salto entre el mapa y la calle, que en la referencia no existe. La calle pasa a construirse dentro del mapa real de Madrid: los dos sombreadores comparten el barrio, la cámara se empalma con la misma posición y velocidad, y el destello se cambia por un fundido de 18 fotogramas. Vista previa del tramo sin saltos detectados.
- El autor pide ver las calles de Madrid con vehículos, autobuses y gente, como en la referencia. Se añade al mapa una Gran Vía con coches, taxis, autobuses, estelas de faros, carteles y aceras con gente; la cámara la recorre y dobla a Montera, que es peatonal y donde la gente camina hacia Sol. Los adornos de círculos, que se leían como dianas, pasan a guirnaldas. No se usan imágenes de Street View: sus condiciones no permiten copiarlas.
- A tamaño completo la escena de cerca tumbaba la gráfica por pila: se recorta el programa (sin tráfico, que no llega a verse, y con una sola llamada a la multitud). El autor ve un momento sin volumen en los edificios: luz distinta por cara, cornisas y pretiles claros, giro más lento con el obturador más cerrado.

## 25 de diciembre de 2026

- Se redibujan los fotogramas 270–539 con la Gran Vía y el paso continuo; el resto se reutiliza del dibujo anterior. Las uniones entre tramos viejos y nuevos no dan saltos.
- Al revisar el vídeo fotograma a fotograma aparece un corte que venía de la primera versión: a 30 km de altura las luces que rodean Madrid desaparecían de golpe (segundo 8,3), al pasar del globo al mapa plano. Ahora se apagan poco a poco desde los 120 km y la bruma del mapa plano entra solo al acercarse. Se redibujan los fotogramas 210–299.
- Comprobado: 25 s, 1080×1920, sin fotogramas negros ni vacíos, −14 LUFS; el único cambio brusco que queda es el fogonazo de medianoche, que es intencionado.
- El autor no oye los fuegos: quedaban entre 11 y 28 dB por debajo de la campana y el gentío. Se suben estampido y chisporroteo y se añade un golpe medio que sí reproduce un móvil. La imagen no cambia.
