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

// Hasta DESCENSO la cámara gira alrededor de la Puerta del Sol; desde ENGANCHE es la de la calle.
// Entre los dos se empalma posición y velocidad, y así el fundido no tiene costura ni frenazo.
const DESCENSO = 320;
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

const empalme = (frame: number): Pose => {
  const largo = ENGANCHE - DESCENSO;
  const t = (frame - DESCENSO) / largo;
  const t2 = t * t;
  const t3 = t2 * t;
  const [a, a0] = [enOrbita(DESCENSO), enOrbita(DESCENSO - 1)];
  const [b, b1] = [enCalle(ENGANCHE), enCalle(ENGANCHE + 1)];
  return a.map(
    (v, i) =>
      (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * largo * (v - a0[i]) +
      (-2 * t3 + 3 * t2) * b[i] + (t3 - t2) * largo * (b1[i] - b[i]),
  ) as Pose;
};

/** Cámara del viaje aéreo en un frame, que puede ser fraccionario, en metros desde el kilómetro cero. */
export const camaraAerea = (frame: number) => {
  const [x, altura, z, inc, r, encuadre] = frame <= DESCENSO ? enOrbita(frame) : frame < ENGANCHE ? empalme(frame) : enCalle(frame);
  const y = Math.exp(altura);
  return {pos: [x, y, z] as [number, number, number], giro: [inc, r] as [number, number], subida: encuadre, distancia: y / Math.cos(inc)};
};
