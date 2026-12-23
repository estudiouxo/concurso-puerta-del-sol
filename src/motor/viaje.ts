import {frameDeCampanada} from '../guion';
import {curva} from './curva';

export const CORTE_A_LA_PLAZA = frameDeCampanada(8);

const rad = (g: number) => (g * Math.PI) / 180;

// Una sola caída: la cámara no atiende a las campanadas, que se notan en el sonido y en las uvas.
// La distancia va en logaritmo para que acercarse se sienta a velocidad pareja.
const distancia = curva(
  [0, 105, 165, 250, 330, CORTE_A_LA_PLAZA],
  [19e6, 15e6, 5.5e6, 140e3, 5200, 330].map(Math.log),
);
const inclinacion = curva([0, 240, 290, 335, 380, CORTE_A_LA_PLAZA], [0, 0, 10, 34, 56, 70]);
const rumbo = curva([0, 105, 240, 330, CORTE_A_LA_PLAZA], [-26, -21, 0, 22, 52]);
const subida = curva([0, 300, 360, CORTE_A_LA_PLAZA], [0, 0, 0.07, 0.12]);

/** Cámara del viaje aéreo en un frame, que puede ser fraccionario. */
export const camaraAerea = (frame: number): [number, number, number, number] => [
  Math.exp(distancia(frame)),
  rad(inclinacion(frame)),
  rad(rumbo(frame)),
  subida(frame),
];
