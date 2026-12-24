export const FPS = 30;
export const DURACION = 750;
export const CAMPANADAS = 12;
// El mapa se funde con la calle entre estos dos frames; los dos dibujan lo mismo desde la misma cámara.
export const CORTE = 386;
export const FIN_FUNDIDO = CORTE + 18;

const PRIMERA = 105;
const INTERVALO = 45;

export const frameDeCampanada = (n: number) => PRIMERA + INTERVALO * (n - 1);

export const campanadasSonadas = (frame: number) =>
  Math.min(CAMPANADAS, Math.max(0, Math.floor((frame - PRIMERA) / INTERVALO) + 1));
