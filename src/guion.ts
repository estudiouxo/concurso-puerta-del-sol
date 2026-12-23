export const FPS = 30;
export const DURACION = 600;
export const CAMPANADAS = 12;

const PRIMERA = 90;
const INTERVALO = 36;

export const frameDeCampanada = (n: number) => PRIMERA + INTERVALO * (n - 1);

export const campanadasSonadas = (frame: number) =>
  Math.min(CAMPANADAS, Math.max(0, Math.floor((frame - PRIMERA) / INTERVALO) + 1));
