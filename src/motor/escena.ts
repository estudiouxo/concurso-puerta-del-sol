// Geometría de la plaza en metros. Y es la altura y +Z mira hacia la cámara.
export const MAT = {
  muro: 1,
  piedra: 2,
  zocalo: 3,
  hierro: 4,
  oro: 5,
  teja: 6,
  lateral: 7,
  calle: 23,
} as const;

type V = [number, number, number];
type Caja = {min: V; max: V; mat: number};
type Cilindro = {x: number; z: number; r: number; y0: number; y1: number; mat: number};
type Elipsoide = {c: V; r: V; mat: number};

const caja = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: number): Caja => ({
  min: [x0, y0, z0],
  max: [x1, y1, z1],
  mat,
});

const simetrica = (mitad: number, y0: number, y1: number, z0: number, z1: number, mat: number) =>
  caja(-mitad, mitad, y0, y1, z0, z1, mat);

export const VENTANAS_X = Array.from({length: 13}, (_, i) => -18.28 + i * 3.046);
export const FRENTE_CENTRAL = 4.7;

const pilastras = Array.from({length: 14}, (_, i) => -19.8 + i * 3.046).filter(
  (x) => Math.abs(x) > FRENTE_CENTRAL + 0.3,
);

const balcones = VENTANAS_X.map((x) => {
  const z = Math.abs(x) < FRENTE_CENTRAL ? 0.5 : 0;
  return {x, z};
});

export const GRUPOS: {cajas: Caja[]; cilindros: Cilindro[]; elipsoides: Elipsoide[]}[] = [
  {
    cajas: [
      simetrica(20, 0, 14, -8, 0, MAT.muro),
      simetrica(20.1, 0, 4.4, -0.5, 0.16, MAT.zocalo),
      simetrica(FRENTE_CENTRAL, 4.4, 14, -0.5, 0.5, MAT.piedra),
      simetrica(20.35, 4.4, 4.62, -0.5, 0.55, MAT.piedra),
      simetrica(20.5, 4.62, 4.8, -0.5, 0.72, MAT.piedra),
      simetrica(20.3, 13.9, 14.15, -0.5, 0.6, MAT.piedra),
      simetrica(20.55, 14.15, 14.38, -0.5, 0.9, MAT.piedra),
      simetrica(20.4, 14.38, 14.6, -0.5, 0.75, MAT.piedra),
      simetrica(20.1, 15.5, 15.68, 0.1, 0.55, MAT.piedra),
      simetrica(19.6, 14.6, 15.1, -8, -0.8, MAT.teja),
      ...pilastras.map((x) => caja(x - 0.27, x + 0.27, 4.8, 13.9, 0, 0.22, MAT.piedra)),
      ...[-19.9, -6.6, 6.6, 19.9].map((x) => caja(x - 0.3, x + 0.3, 14.6, 15.72, 0.1, 0.6, MAT.piedra)),
      ...[-4.5, -1.55, 1.55, 4.5].map((x) => caja(x - 0.42, x + 0.42, 13.5, 13.9, 0.5, 1.2, MAT.piedra)),
      ...balcones.map(({x, z}) => caja(x - 1.15, x + 1.15, 5.42, 5.6, z, z + 0.95, MAT.piedra)),
      ...balcones.map(({x, z}) => caja(x - 1.02, x + 1.02, 8.68, 8.86, z, z + 0.42, MAT.piedra)),
      ...balcones.map(({x, z}) => caja(x - 0.85, x + 0.85, 10.12, 10.3, z, z + 0.3, MAT.piedra)),
    ],
    cilindros: [-4.5, -1.55, 1.55, 4.5].map((x) => ({x, z: 0.86, r: 0.26, y0: 4.8, y1: 13.5, mat: MAT.piedra})),
    elipsoides: [],
  },
  {
    cajas: [
      simetrica(3.2, 14.6, 21.7, -3, 0.4, MAT.piedra),
      simetrica(3.4, 16.1, 16.35, -3.2, 0.62, MAT.piedra),
      simetrica(3.55, 16.35, 16.6, -3.3, 0.78, MAT.piedra),
      simetrica(3.4, 21.7, 21.95, -3.2, 0.66, MAT.piedra),
      simetrica(3.65, 21.95, 22.3, -3.4, 0.9, MAT.piedra),
      simetrica(2.55, 25.25, 25.55, -2.25, 0.45, MAT.piedra),
      simetrica(2.75, 25.55, 25.75, -2.4, 0.65, MAT.piedra),
      ...[-3, 3].map((x) => caja(x - 0.28, x + 0.28, 16.6, 21.7, 0.4, 0.66, MAT.piedra)),
      ...[-3.2, 3.2].map((x) => caja(x - 0.2, x + 0.2, 22.3, 23.0, -0.1, 0.3, MAT.piedra)),
    ],
    cilindros: [
      ...[-2.25, -0.95, 0.95, 2.25].flatMap((x) =>
        [0.15, -1.95].map((z) => ({x, z, r: 0.17, y0: 22.3, y1: 25.25, mat: MAT.piedra})),
      ),
      {x: 0, z: -0.9, r: 0.06, y0: 26.8, y1: 29.6, mat: MAT.hierro},
    ],
    elipsoides: [
      {c: [0, 25.75, -0.9], r: [2.0, 1.35, 1.25], mat: MAT.hierro},
      {c: [0, 23.55, -0.9], r: [0.75, 0.85, 0.75], mat: MAT.oro},
      {c: [0, 28.5, -0.9], r: [0.46, 0.46, 0.46], mat: MAT.oro},
      {c: [-3.2, 23.35, 0.1], r: [0.19, 0.42, 0.19], mat: MAT.oro},
      {c: [3.2, 23.35, 0.1], r: [0.19, 0.42, 0.19], mat: MAT.oro},
    ],
  },
  {
    cajas: [
      caja(23, 34, 0, 16.5, 1, 13, MAT.lateral),
      caja(22.6, 34, 16.5, 17, 0.7, 13.3, MAT.piedra),
      caja(24, 35, 0, 19, 13.4, 27, MAT.lateral),
      caja(23.6, 35, 19, 19.5, 13.1, 27.3, MAT.piedra),
      caja(-36, -24.5, 0, 17, -6, 12, MAT.lateral),
      caja(-36, -24.1, 17, 17.5, -6.3, 12.3, MAT.piedra),
    ],
    cilindros: [],
    elipsoides: [],
  },
];

// Manzanas de detrás: solo asoman cuando la cámara llega desde arriba.
const manzanas = (z0: number, z1: number) =>
  Array.from({length: 9}, (_, i) => {
    const x = -74 + i * 17;
    const alto = 9 + ((i * 7 + Math.abs(z0)) % 8);
    return [
      caja(x, x + 13.5, 0, alto, z0, z1, MAT.lateral),
      caja(x - 0.3, x + 13.8, alto, alto + 0.4, z0 - 0.3, z1 + 0.3, MAT.teja),
    ];
  }).flat();

for (const [z0, z1] of [[-30, -16], [-62, -44], [-104, -80]]) {
  GRUPOS.push({cajas: manzanas(z0, z1), cilindros: [], elipsoides: []});
}

// Calle de la Montera: baja desde la Gran Vía y desemboca frente al reloj.
export const CALLE = {x: 4, mitad: 6.5, z0: 48, lote: 14, lotes: 21};
export const ALTOS = Array.from({length: CALLE.lotes * 2}, (_, i) => 16 + ((i * 5 + (i % 3) * 7) % 8));
const izquierda = CALLE.x - CALLE.mitad;
const derecha = CALLE.x + CALLE.mitad;

// Manzanas que cierran la plaza por el norte y rodean la calle al verla desde arriba.
GRUPOS.push({
  cajas: [
    caja(-58, izquierda - 13, 0, 18, 48, 62, MAT.calle),
    caja(derecha + 13, 62, 0, 19, 48, 62, MAT.calle),
  ],
  cilindros: [],
  elipsoides: [],
});
type Planta = [x0: number, x1: number, z0: number, z1: number];

// Suelo que la calle levanta con geometría propia: ahí el mapa se vacía para no dibujarlo dos veces.
export const SOLARES: Planta[] = [
  [-58, 62, -30, 62],
  [izquierda - 14, derecha + 14, 62, CALLE.z0 + CALLE.lote * CALLE.lotes],
];

export const CALZADAS: Planta[] = [
  [-36, 35, 0, CALLE.z0],
  [izquierda, derecha, CALLE.z0, CALLE.z0 + CALLE.lote * CALLE.lotes],
];

// Los mismos edificios, con su altura, para que desde el aire estén donde luego se ven de cerca.
export const PLANTAS: [...Planta, alto: number][] = [
  [-20, 20, -8, 0, 15],
  [-3.4, 3.4, -3, 0.6, 26],
  [23, 34, 1, 13, 17],
  [24, 35, 13.4, 27, 19.5],
  [-36, -24.5, -6, 12, 17.5],
  [-58, izquierda - 13, 48, 62, 18],
  [derecha + 13, 62, 48, 62, 19],
  ...ALTOS.map((alto, i): [...Planta, number] => {
    const z = CALLE.z0 + Math.floor(i / 2) * CALLE.lote;
    return i % 2 ? [derecha, derecha + 14, z, z + CALLE.lote - 0.3, alto] : [izquierda - 14, izquierda, z, z + CALLE.lote - 0.3, alto];
  }),
];

// La Gran Vía cruza por lo alto de Montera. Solo existe en el mapa: se ve desde el aire.
export const GRAN_VIA = {z: 362, mitad: 15, desde: -420, hasta: 420};

export const FINCAS_GRAN_VIA: [...Planta, alto: number][] = Array.from({length: 38}, (_, i) => i).flatMap((i) => {
  const x = GRAN_VIA.desde + i * 22;
  const norte = GRAN_VIA.z + GRAN_VIA.mitad;
  const sur = GRAN_VIA.z - GRAN_VIA.mitad;
  const fincas: [...Planta, alto: number][] = [[x, x + 21.2, norte, norte + 22, 26 + ((i * 7) % 5) * 3.5]];
  // El hueco de la acera sur es la boca de Montera. Junto a ella las fincas son bajas para que
  // al doblar la cámara vea la calle y el reloj por encima, no una pared.
  const alto = Math.abs(x + 11 - CALLE.x) < 75 ? 11 + (i % 3) * 1.5 : 24 + ((i * 11) % 6) * 3;
  if (x + 21.2 < izquierda - 1 || x > derecha + 1) fincas.push([x, x + 21.2, sur - 20, sur, alto]);
  else fincas.push([x, izquierda - 1, sur - 20, sur, alto], [derecha + 1, x + 21.2, sur - 20, sur, alto]);
  return fincas.filter(([a, b]) => b - a > 2);
});

// Bandas de manzanas [desde x, hasta x] que rodean la calle vista desde arriba.
export const BANDAS: [number, number][] = [
  [-230, -196], [-184, -150], [-138, -110], [-98, -72], [-60, -32], [38, 64], [76, 102], [114, 148], [160, 205],
];

export const FAROLILLOS: [number, number][] = Array.from({length: CALLE.lotes}, (_, l) => [
  l % 2 ? derecha - 0.55 : izquierda + 0.55,
  CALLE.z0 + l * CALLE.lote + CALLE.lote / 2,
]);

export const FAROLAS: [number, number][] = [
  [-7, 7],
  [7.5, 6],
  [-12, 18],
  [3, 26],
];

export const ARBOL = {x: -0.5, z: 15, radio: 2.0, alto: 7};

type Luz = {p: V; color: V; dir: V; cono: number; radio: number};

const calida: V = [1, 0.58, 0.26];
const luz = (p: V, color: V, potencia: number, dir: V = [0, 0, 0], cono = -1, radio = 0.25): Luz => ({
  p,
  color: [color[0] * potencia, color[1] * potencia, color[2] * potencia],
  dir,
  cono,
  radio,
});

export const LUCES: Luz[] = [
  ...[-18, -12, -6, 0, 6, 12, 18].map((x) => luz([x, 0.4, 2.6], calida, 17, [0, 0.93, -0.37], 0.3)),
  ...[-12, 0, 12].map((x) => luz([x, 5.0, 1.7], calida, 6, [0, 0.95, -0.32], 0.2)),
  ...[-4.4, 4.4].map((x) => luz([x, 16.9, 2.4], calida, 23, [-x * 0.09, 0.82, -0.56], 0.45)),
  luz([0, 22.7, -0.9], [1, 0.52, 0.2], 7),
  ...FAROLAS.map(([x, z]) => luz([x, 4.6, z], [1, 0.55, 0.2], 17)),
  luz([ARBOL.x, 4.5, ARBOL.z + 2.8], [1, 0.66, 0.36], 14, [0, 0, 0], -1, 1.5),
  luz([21, 5, 9], [1, 0.45, 0.3], 30),
  ...FAROLILLOS.filter((_, i) => i < 10).map(([x, z]) => luz([x, 4.9, z], [1, 0.64, 0.32], 30)),
  ...[72, 100, 130, 165].map((z) => luz([CALLE.x, 6.5, z], [1, 0.72, 0.46], 34, [0, 0, 0], -1, 3)),
  luz([CALLE.x, 10.5, 66], [0.35, 0.5, 1], 26, [0, 0, 0], -1, 2),
  luz([CALLE.x, 10.5, 104], [1, 0.75, 0.45], 24, [0, 0, 0], -1, 2),
  luz([CALLE.x, 10.5, 150], [0.8, 0.85, 1], 30, [0, 0, 0], -1, 2),
  luz([-30, 45, 40], [0.42, 0.55, 1], 620, [0, 0, 0], -1, 3),
  // Farolas fuera de cuadro que sacan a la gente de la sombra.
  luz([-19, 8, 24], [1, 0.68, 0.4], 75, [0, 0, 0], -1, 1),
  luz([8, 7, 20], [1, 0.62, 0.32], 60, [0, 0, 0], -1, 1),
  luz([-6, 7.5, 12], [1, 0.7, 0.42], 45, [0, 0, 0], -1, 1),
];

export const CAMARA = {
  pos: [-17, 6.4, 37] as V,
  mira: [0, 6.4, 0] as V,
  tanMedio: 0.53,
  subida: 0.13,
  apertura: 0.1,
};
