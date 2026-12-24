import {staticFile} from 'remotion';
import {CALZADAS, FINCAS_GRAN_VIA, GRAN_VIA, PLANTAS, SOLARES} from './escena';

type Via = {tags?: Record<string, string>; geometry?: {lat: number; lon: number}[]};

export const SOL = {lat: 40.4169, lon: -3.7035};
export const MITAD_REGION = 14000;
export const MITAD_CENTRO = 2200;
const LADO = 4096;
const ALTURA_MAXIMA = 64;

const metros = ({lat, lon}: {lat: number; lon: number}) => [
  (lon - SOL.lon) * 111320 * Math.cos((SOL.lat * Math.PI) / 180),
  -(lat - SOL.lat) * 110540,
];

const ANCHO_VIA: Record<string, number> = {
  motorway: 34, trunk: 28, primary: 24, secondary: 18, tertiary: 13, pedestrian: 12, residential: 9, unclassified: 8, living_street: 7,
};

const azarDe = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

const lienzo = () => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = LADO;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, LADO, LADO);
  return {canvas, ctx};
};

// Rojo: luz de calle. Verde: altura de los edificios sobre 64 m.
const rasteriza = (vias: Via[], mitad: number) => {
  const escala = LADO / (mitad * 2);
  const traza = (ctx: CanvasRenderingContext2D, puntos: {lat: number; lon: number}[]) => {
    ctx.beginPath();
    puntos.forEach((p, i) => {
      const [x, z] = metros(p);
      ctx[i ? 'lineTo' : 'moveTo']((x + mitad) * escala, (z + mitad) * escala);
    });
  };
  const calles = lienzo();
  const casas = lienzo();
  calles.ctx.lineCap = calles.ctx.lineJoin = 'round';
  calles.ctx.globalCompositeOperation = 'lighter';
  vias.forEach((v, i) => {
    if (!v.geometry) return;
    const tipo = v.tags?.highway;
    if (tipo) {
      traza(calles.ctx, v.geometry);
      calles.ctx.lineWidth = Math.max(1.2, (ANCHO_VIA[tipo] ?? 8) * escala);
      calles.ctx.strokeStyle = 'rgb(190,0,0)';
      calles.ctx.stroke();
    } else if (v.tags?.building) {
      const plantas = Number(v.tags['building:levels']);
      const alto = Number(v.tags.height) || (plantas ? plantas * 3.2 : 13 + azarDe(i) * 9);
      traza(casas.ctx, v.geometry);
      casas.ctx.fillStyle = `rgb(0,${Math.round((Math.min(alto, ALTURA_MAXIMA - 1) / ALTURA_MAXIMA) * 255)},0)`;
      casas.ctx.fill();
    }
  });
  calles.ctx.drawImage(casas.canvas, 0, 0);
  return calles.canvas;
};

// Coloca en el mapa la calle y la plaza tal como las construye la escena de cerca (su norte es el +z).
const obra = (centro: HTMLCanvasElement) => {
  const ctx = centro.getContext('2d')!;
  const escala = LADO / (MITAD_CENTRO * 2);
  const pinta = ([x0, x1, z0, z1]: readonly number[], color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect((MITAD_CENTRO - x1) * escala, (MITAD_CENTRO - z1) * escala, (x1 - x0) * escala, (z1 - z0) * escala);
  };
  ctx.globalCompositeOperation = 'source-over';
  const {z, mitad, desde, hasta} = GRAN_VIA;
  SOLARES.forEach((s) => pinta(s, '#000'));
  pinta([desde, hasta, z - mitad - 20, z + mitad + 22], '#000');
  pinta([desde, hasta, z - mitad, z + mitad], 'rgb(100,0,0)');
  // Por debajo de 115 de rojo el mapa no pone coches: es una calle peatonal.
  CALZADAS.forEach((c) => pinta(c, 'rgb(100,0,0)'));
  [...PLANTAS, ...FINCAS_GRAN_VIA].forEach((p) => pinta(p, `rgb(0,${Math.round((p[4] / ALTURA_MAXIMA) * 255)},0)`));
  return centro;
};

const lee = (ruta: string) => fetch(staticFile(ruta)).then((r) => {
  if (!r.ok) throw new Error(`No se ha podido leer ${ruta}`);
  return r;
});

const leerMapas = async () => {
  const [vias, centro, foto] = await Promise.all([
    lee('osm/vias.json').then((r) => r.json()),
    lee('osm/centro.json').then((r) => r.json()),
    lee('nasa/BlackMarble_2016_3km.jpg').then((r) => r.blob()),
  ]);
  return {
    mundo: await createImageBitmap(foto, {resizeWidth: 8192, resizeHeight: 4096, resizeQuality: 'high', imageOrientation: 'flipY'}),
    // Recorte de 15° O a 15° E y de 30° a 55° N, a la resolución original.
    europa: await createImageBitmap(foto, 6188, 1312, 1125, 938, {imageOrientation: 'flipY'}),
    region: rasteriza(vias.elements, MITAD_REGION),
    centro: obra(rasteriza([...centro.elements, ...vias.elements], MITAD_CENTRO)),
  };
};

export type Mapas = Awaited<ReturnType<typeof leerMapas>>;

let cargando: Promise<Mapas> | null = null;
export const cargarMapas = () => (cargando ??= leerMapas());
