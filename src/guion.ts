export const FPS = 30;
export const DURACION = 750;
export const CAMPANADAS = 12;
// Frame en que el mapa deja paso a la calle.
export const CORTE = 362;

const PRIMERA = 105;
const INTERVALO = 45;

export const frameDeCampanada = (n: number) => PRIMERA + INTERVALO * (n - 1);

export const campanadasSonadas = (frame: number) =>
  Math.min(CAMPANADAS, Math.max(0, Math.floor((frame - PRIMERA) / INTERVALO) + 1));
