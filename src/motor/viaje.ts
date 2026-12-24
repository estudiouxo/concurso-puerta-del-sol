import {CORTE} from '../guion';
import {camaraPlaza} from './camara';
import {curva} from './curva';

const rad = (g: number) => (g * Math.PI) / 180;

// Una sola caída: la cámara no atiende a las campanadas, que se notan en el sonido y en las uvas.
// La distancia va en logaritmo para que acercarse se sienta a velocidad pareja.
const distancia = curva([0, 105, 160, 228, 296, CORTE], [19e6, 15e6, 4.5e6, 90e3, 3400, 560].map(Math.log));
const inclinacion = curva([0, 215, 258, 298, 332, CORTE], [0, 0, 10, 30, 48, 58]);
// Gira hasta encarar la calle mirando al sur, hacia la Puerta del Sol.
const rumbo = curva([0, 105, 215, 268, 320, CORTE], [-26, -21, -10, -55, -130, -180]);
const subida = curva([0, 270, 320, CORTE], [0, 0, 0.06, 0.04]);

// Hasta DESCENSO la cámara gira alrededor de la Puerta del Sol; después baja a la Gran Vía, la recorre
// hacia el oeste y dobla a Montera. Desde ENGANCHE es la cámara de la calle.
const DESCENSO = 290;
const ENGANCHE = CORTE - 6;

// En coordenadas de mapa (sur en +z): x, logaritmo de la altura, z, inclinación, rumbo y subida del encuadre.
type Pose = [number, number, number, number, number, number];

const enOrbita = (frame: number): Pose => {
  const d = Math.exp(distancia(frame));
  const inc = rad(inclinacion(frame));
  const r = rad(rumbo(frame));
  return [d * Math.sin(inc) * -Math.sin(r), Math.log(d * Math.cos(inc)), d * Math.sin(inc) * Math.cos(r), inc, r, subida(frame)];
};

// La calle tiene el norte en +z: es el mapa girado media vuelta.
const enCalle = (frame: number): Pose => {
  const {pos: [x, y, z], picado, subida} = camaraPlaza(frame);
  return [-x, Math.log(y), -z, Math.PI / 2 + picado, -Math.PI, subida];
};

const punto = (x: number, y: number, z: number, inclinacion: number, giro: number, encuadre: number): Pose =>
  [x, Math.log(y), z, rad(inclinacion), rad(giro), encuadre];

const PASOS: [number, Pose][] = [
  [312, punto(620, 520, -392, 54, -84, 0.05)],
  [330, punto(235, 80, -362, 72, -90, 0.03)],
  [342, punto(130, 27, -362, 82, -90, 0.02)],
  [354, punto(78, 20, -362, 85, -90, 0.02)],
  // En el giro sube por encima de las cornisas y mira hacia abajo: así ve la calle que va a tomar.
  [364, punto(32, 30, -362, 77, -102, 0.02)],
  [371, punto(5, 39, -354, 66, -145, 0.02)],
];

// Hermite por los pasos, con la velocidad de la órbita al entrar y la de la calle al salir.
const nodos: [number, Pose][] = [[DESCENSO, enOrbita(DESCENSO)], ...PASOS, [ENGANCHE, enCalle(ENGANCHE)]];
const pendientes = nodos.map(([f, v], i): number[] => {
  if (i === 0) return v.map((n, k) => n - enOrbita(f - 1)[k]);
  if (i === nodos.length - 1) return v.map((n, k) => enCalle(f + 1)[k] - n);
  const [[fa, a], [fb, b]] = [nodos[i - 1], nodos[i + 1]];
  return v.map((_, k) => (b[k] - a[k]) / (fb - fa));
});

const empalme = (frame: number): Pose => {
  let i = 0;
  while (frame > nodos[i + 1][0]) i++;
  const [[fa, a], [fb, b]] = [nodos[i], nodos[i + 1]];
  const largo = fb - fa;
  const t = (frame - fa) / largo;
  const t2 = t * t;
  const t3 = t2 * t;
  return a.map(
    (v, k) =>
      (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * largo * pendientes[i][k] +
      (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * largo * pendientes[i + 1][k],
  ) as Pose;
};

/** Cámara del viaje aéreo en un frame, que puede ser fraccionario, en metros desde el kilómetro cero. */
export const camaraAerea = (frame: number) => {
  const [x, altura, z, inc, r, encuadre] = frame <= DESCENSO ? enOrbita(frame) : frame < ENGANCHE ? empalme(frame) : enCalle(frame);
  const y = Math.exp(altura);
  return {pos: [x, y, z] as [number, number, number], giro: [inc, r] as [number, number], subida: encuadre, distancia: y / Math.cos(inc)};
};
