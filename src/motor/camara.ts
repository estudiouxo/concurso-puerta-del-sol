import {Easing, interpolate} from 'remotion';
import {campanadasSonadas, CORTE, DURACION, frameDeCampanada} from '../guion';
import {curva} from './curva';
import {CALLE} from './escena';

const MEDIANOCHE_EN = frameDeCampanada(12);

export type Vista = {
  pos: [number, number, number];
  mira: [number, number, number];
  tanMedio: number;
  subida: number;
  apertura: number;
  picado: number;
};

// frame, x, y, z, apertura del objetivo, subida del encuadre, picado en radianes, diafragma
const CLAVES = [
  [CORTE, CALLE.x, 122, 340, 0.56, 0, -0.64, 0.01],
  [403, CALLE.x, 14, 200, 0.56, 0.05, -0.06, 0.03],
  [452, CALLE.x, 5.8, 118, 0.56, 0.1, 0, 0.03],
  [500, 3.2, 6.2, 56, 0.55, 0.13, 0, 0.05],
  [536, -6, 7.8, 35, 0.51, 0.2, 0, 0.08],
  [568, -8, 10, 24.5, 0.44, 0.32, 0, 0.1],
  [MEDIANOCHE_EN, -6, 13, 23, 0.37, 0.27, 0, 0.1],
  [MEDIANOCHE_EN + 30, -5.6, 13.2, 21.5, 0.37, 0.28, 0, 0.1],
  // El único retroceso de la pieza: descubre la plaza celebrando y deja tiempo para mirarla.
  [DURACION - 50, -14.5, 6.8, 34, 0.55, 0.17, 0, 0.1],
  [DURACION - 1, -15.5, 6.6, 36, 0.56, 0.17, 0, 0.1],
];

// Entra a la calle a toda velocidad, como venía del cielo, y desde ahí no vuelve a frenar en seco.
const [x, y, z, tanMedio, subida, picado, apertura] = [1, 2, 3, 4, 5, 6, 7].map((i) =>
  curva(CLAVES.map((c) => c[0]), CLAVES.map((c) => c[i]), 1.7),
);

export const camaraPlaza = (frame: number): Vista => ({
  pos: [x(frame), y(frame), z(frame)],
  mira: [0, y(frame), 0],
  tanMedio: tanMedio(frame),
  subida: subida(frame),
  apertura: apertura(frame),
  picado: picado(frame),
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
