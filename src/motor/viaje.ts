import {frameDeCampanada} from '../guion';

// [frame, distancia al objetivo en metros, inclinación en grados, rumbo en grados, subida del encuadre]
const CLAVES: [number, number, number, number, number][] = [
  [0, 19e6, 0, -26, 0],
  [frameDeCampanada(1), 13.5e6, 0, -20, 0],
  [frameDeCampanada(2), 3.8e6, 0, -12, 0],
  [frameDeCampanada(3), 1.15e6, 0, -5, 0],
  [frameDeCampanada(4), 120e3, 0, 2, 0],
  [frameDeCampanada(5), 15e3, 12, 10, 0],
  [frameDeCampanada(6), 3000, 38, 20, 0.04],
  [frameDeCampanada(7), 800, 60, 36, 0.09],
  [frameDeCampanada(8), 330, 70, 52, 0.12],
];

export const CORTE_A_LA_PLAZA = frameDeCampanada(8);

const rad = (g: number) => (g * Math.PI) / 180;

/** Cámara del viaje aéreo en un frame, que puede ser fraccionario. */
export const camaraAerea = (frame: number): [number, number, number, number] => {
  let i = 0;
  while (i < CLAVES.length - 2 && frame >= CLAVES[i + 1][0]) i++;
  const [f0, d0, i0, r0, s0] = CLAVES[i];
  const [f1, d1, i1, r1, s1] = CLAVES[i + 1];
  const x = Math.max(0, (frame - f0) / (f1 - f0));
  // Arranca y frena en cada campanada sin llegar a pararse.
  const t = x > 1 ? x : x + (x * x * (3 - 2 * x) - x) * 0.75;
  const m = (a: number, b: number) => a + (b - a) * t;
  return [Math.exp(m(Math.log(d0), Math.log(d1))), rad(m(i0, i1)), rad(m(r0, r1)), m(s0, s1)];
};
