import {interpolate, Easing} from 'remotion';
import {campanadasSonadas, DURACION, frameDeCampanada} from '../guion';
import {curva} from './curva';
import {CAMARA} from './escena';
import {CORTE_A_LA_PLAZA} from './viaje';

const MEDIANOCHE_EN = frameDeCampanada(12);

export type Vista = {pos: [number, number, number]; mira: [number, number, number]; tanMedio: number; subida: number; apertura: number};

// frame, x, y, z de la cámara, apertura del objetivo, subida del encuadre
const CLAVES = [
  [CORTE_A_LA_PLAZA, -34, 40, 72, 0.5, -0.4],
  [482, -17, 6.4, 37, 0.53, 0.13],
  [525, -12.5, 7.6, 29, 0.5, 0.25],
  [562, -8, 9.8, 24.5, 0.44, 0.33],
  [MEDIANOCHE_EN, -6, 13, 23, 0.37, 0.27],
  [MEDIANOCHE_EN + 30, -5.6, 13.2, 21.5, 0.37, 0.28],
  // El único retroceso de la pieza: descubre la plaza celebrando y deja tiempo para mirarla.
  [DURACION - 50, -14.5, 6.8, 34, 0.55, 0.17],
  [DURACION - 1, -15.5, 6.6, 36, 0.56, 0.17],
];

// Arranca a toda velocidad, como venía del cielo, y desde ahí no vuelve a frenar en seco.
const [x, y, z, tanMedio, subida] = [1, 2, 3, 4, 5].map((i) => curva(CLAVES.map((c) => c[0]), CLAVES.map((c) => c[i]), 2.4));

export const camaraPlaza = (frame: number): Vista => ({
  pos: [x(frame), y(frame), z(frame)],
  mira: [0, y(frame), 0],
  tanMedio: tanMedio(frame),
  subida: subida(frame),
  apertura: CAMARA.apertura,
});

const MEDIANOCHE = MEDIANOCHE_EN;

export const ambiente = (frame: number) => {
  const tras = frame - MEDIANOCHE;
  return {
    // La manecilla avanza un minuto en cada campanada, con un pequeño rebote.
    minutos: campanadasSonadas(frame) - 12,
    fiesta: tras >= 0 ? 1 : 0,
    cierre: interpolate(frame, [frameDeCampanada(10), MEDIANOCHE, MEDIANOCHE + 30, DURACION - 55], [0, 1, 1, 0.15], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
    fuegos: tras >= 0 ? tras / 30 : -1,
    exposicion:
      // En los primeros planos la piedra iluminada llena el cuadro: se cierra el diafragma.
      interpolate(frame, [frameDeCampanada(10), MEDIANOCHE, MEDIANOCHE + 30, DURACION - 55], [1, 0.74, 0.74, 0.98], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }) *
      (tras >= 0 ? 1 + 1.5 * Math.exp(-tras / 5) : 1),
    confeti: interpolate(tras, [0, 20], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)}),
  };
};
