import {interpolate, Easing} from 'remotion';
import {campanadasSonadas, DURACION, frameDeCampanada} from '../guion';
import {CAMARA} from './escena';

export type Vista = {pos: [number, number, number]; mira: [number, number, number]; tanMedio: number; subida: number; apertura: number};

const vista = (x: number, y: number, z: number, tanMedio: number, subida: number, miraX = 0): Vista => ({
  pos: [x, y, z],
  mira: [miraX, y, 0],
  tanMedio,
  subida,
  apertura: CAMARA.apertura,
});

const CLAVES: [number, Vista][] = [
  [frameDeCampanada(8), vista(-34, 40, 72, 0.5, -0.4)],
  [frameDeCampanada(9), CAMARA],
  [frameDeCampanada(10), vista(-12.5, 4.6, 29, 0.55, 0.17)],
  [frameDeCampanada(11), vista(-8, 9.5, 24, 0.44, 0.36)],
  [frameDeCampanada(12), vista(-6, 13, 23, 0.37, 0.27)],
  [frameDeCampanada(12) + 30, vista(-5.6, 13.2, 21.5, 0.37, 0.28)],
  // El único retroceso de la pieza: descubre la plaza celebrando y deja tiempo para mirarla.
  [DURACION - 50, vista(-14.5, 6.8, 34, 0.55, 0.17)],
  [DURACION - 1, vista(-15.5, 6.6, 36, 0.56, 0.17)],
];

export const camaraPlaza = (frame: number): Vista => {
  let i = 0;
  while (i < CLAVES.length - 2 && frame >= CLAVES[i + 1][0]) i++;
  const [f0, a] = CLAVES[i];
  const [f1, b] = CLAVES[i + 1];
  const x = Math.min(1, Math.max(0, (frame - f0) / (f1 - f0)));
  // Llega a toda velocidad del cielo y luego encadena golpes sin detenerse del todo.
  const t = i === 0 ? 1 - (1 - x) ** 3 : x + (x * x * (3 - 2 * x) - x) * 0.7;
  const m = (p: number, q: number) => p + (q - p) * t;
  return {
    pos: [m(a.pos[0], b.pos[0]), m(a.pos[1], b.pos[1]), m(a.pos[2], b.pos[2])],
    mira: [m(a.mira[0], b.mira[0]), m(a.mira[1], b.mira[1]), 0],
    tanMedio: m(a.tanMedio, b.tanMedio),
    subida: m(a.subida, b.subida),
    apertura: a.apertura,
  };
};

const MEDIANOCHE = frameDeCampanada(12);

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
