import {Easing, interpolate} from 'remotion';
import {CAMARA} from './escena';

export type Vista = typeof CAMARA;

const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;

/** Avance de grúa hacia la torre; t va de 0 a 1. */
export const avance = (frame: number, duracion: number): Vista => {
  const t = interpolate(frame, [0, duracion - 1], [0, 1], {
    easing: Easing.inOut(Easing.quad),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fin: Vista = {pos: [-13.2, 7.3, 31], mira: [0, 7.3, 0], tanMedio: 0.5, subida: 0.17, apertura: 0.1};
  return {
    pos: [0, 1, 2].map((i) => mezcla(CAMARA.pos[i], fin.pos[i], t)) as Vista['pos'],
    mira: [0, 1, 2].map((i) => mezcla(CAMARA.mira[i], fin.mira[i], t)) as Vista['mira'],
    tanMedio: mezcla(CAMARA.tanMedio, fin.tanMedio, t),
    subida: mezcla(CAMARA.subida, fin.subida, t),
    apertura: CAMARA.apertura,
  };
};
