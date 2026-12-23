import {CORTE} from '../guion';
import {curva} from './curva';

const rad = (g: number) => (g * Math.PI) / 180;

// Una sola caída: la cámara no atiende a las campanadas, que se notan en el sonido y en las uvas.
// La distancia va en logaritmo para que acercarse se sienta a velocidad pareja.
const distancia = curva([0, 105, 160, 228, 296, CORTE], [19e6, 15e6, 4.5e6, 90e3, 3400, 560].map(Math.log));
const inclinacion = curva([0, 215, 258, 298, 332, CORTE], [0, 0, 10, 30, 48, 58]);
// Gira hasta encarar la calle mirando al sur, hacia la Puerta del Sol.
const rumbo = curva([0, 105, 215, 268, 320, CORTE], [-26, -21, -10, -55, -130, -178]);
const subida = curva([0, 270, 320, CORTE], [0, 0, 0.06, 0.04]);

/** Cámara del viaje aéreo en un frame, que puede ser fraccionario. */
export const camaraAerea = (frame: number): [number, number, number, number] => [
  Math.exp(distancia(frame)),
  rad(inclinacion(frame)),
  rad(rumbo(frame)),
  subida(frame),
];
