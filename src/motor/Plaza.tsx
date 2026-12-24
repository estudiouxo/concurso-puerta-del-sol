import {useEffect, useRef, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig} from 'remotion';
import {esfera} from '../escenas/texturas';
import {useFuentes} from '../fuentes';
import {frameDeCampanada} from '../guion';
import {ambiente, camaraPlaza} from './camara';
import {CAMARA} from './escena';
import {crearRevelador, programa, subirMapa} from './gl';
import {cargarMapas, type Mapas} from './mapas';
import {plaza} from './plaza.glsl';

const OBTURADOR = 0.55;

const preparar = (gl: WebGL2RenderingContext, mapas: Mapas) => {
  const revela = crearRevelador(gl);
  const escena = programa(gl, plaza());
  const reloj = gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, reloj);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, esfera().image as HTMLCanvasElement);
  gl.generateMipmap(gl.TEXTURE_2D);
  const u = (n: string) => gl.getUniformLocation(escena, n);
  gl.useProgram(escena);
  subirMapa(gl, 6, mapas.region);
  gl.uniform1i(u('uRegion'), 6);
  subirMapa(gl, 7, mapas.centro);
  gl.uniform1i(u('uCentro'), 7);

  // fija: la imagen aprobada, sin movimiento de cámara y con el reloj en las doce.
  return (frame: number, segundos: number, muestras: number, fija: boolean) => {
    const quieta = {...CAMARA, picado: 0};
    const vista = fija ? quieta : camaraPlaza(frame - OBTURADOR / 2);
    const despues = fija ? quieta : camaraPlaza(frame + OBTURADOR / 2);
    const {minutos, fiesta, fuegos, exposicion, cierre} = fija ? {minutos: 0, fiesta: 0, fuegos: -1, exposicion: 1, cierre: 0} : ambiente(frame);
    const [px, py, pz] = vista.pos;
    const [mx, , mz] = vista.mira;
    const lejos = Math.hypot(mx - px, mz - pz);
    const frente = [(mx - px) / lejos, 0, (mz - pz) / lejos] as const;
    gl.useProgram(escena);
    gl.uniform1i(u('uEsfera'), 3);
    gl.uniform2f(u('uRes'), gl.canvas.width, gl.canvas.height);
    gl.uniform1f(u('uFrame'), frame);
    gl.uniform1f(u('uTiempo'), segundos);
    gl.uniform1f(u('uFiesta'), fiesta);
    gl.uniform1f(u('uFuegos'), fuegos);
    gl.uniform1f(u('uMinutos'), minutos);
    gl.uniform1f(u('uCierre'), cierre);
    gl.uniform3f(u('uPos'), px, py, pz);
    gl.uniform3f(u('uPos2'), ...despues.pos);
    const [c, s] = [Math.cos(vista.picado), Math.sin(vista.picado)];
    gl.uniform3f(u('uDer'), -frente[2], 0, frente[0]);
    gl.uniform3f(u('uArr'), -s * frente[0], c, -s * frente[2]);
    gl.uniform3f(u('uFrente'), c * frente[0], s, c * frente[2]);
    gl.uniform1f(u('uTan'), vista.tanMedio);
    gl.uniform1f(u('uSubida'), vista.subida);
    gl.uniform1f(u('uFoco'), lejos);
    // Mientras vuela por encima de los tejados, alrededor de la calle se ve el mismo mapa que en el viaje.
    const vuelo = Math.min(1, Math.max(0, (py - 15) / 17));
    gl.uniform1f(u('uVuelo'), vuelo * vuelo * (3 - 2 * vuelo));
    gl.uniform1f(u('uDist'), vuelo > 0 ? py / Math.sin(Math.max(0.05, -vista.picado)) : 0);
    gl.uniform1f(u('uApertura'), vista.apertura);
    revela(escena, frame, muestras, exposicion);
    if (gl.isContextLost()) throw new Error('La gráfica se ha reiniciado a mitad del dibujo');
  };
};

// Compilar el sombreador tarda segundos: se hace una vez por canvas y sirve para todos los frames.
const preparados = new WeakMap<HTMLCanvasElement, ReturnType<typeof preparar>>();

export const Plaza = ({escala = 1, muestras = 48}: {escala?: number; muestras?: number}) => {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const {width, height, fps, durationInFrames} = useVideoConfig();
  const listas = useFuentes();
  const [mapas, setMapas] = useState<Mapas | null>(null);
  const [primera] = useState(() => delayRender('Preparando la plaza', {timeoutInMilliseconds: 1_200_000}));

  useEffect(() => {
    cargarMapas().then(setMapas).catch(cancelRender);
  }, []);

  useEffect(() => {
    if (!listas || !mapas) return;
    const espera = delayRender('Calculando la luz', {timeoutInMilliseconds: 1_200_000});
    try {
      const canvas = lienzo.current!;
      let dibuja = preparados.get(canvas);
      if (!dibuja) {
        dibuja = preparar(canvas.getContext('webgl2', {preserveDrawingBuffer: true, antialias: false})!, mapas);
        preparados.set(canvas, dibuja);
      }
      const fija = durationInFrames === 1;
      dibuja(fija ? frameDeCampanada(12) : frame, fija ? 0 : frame / fps, muestras, fija);
      continueRender(espera);
      continueRender(primera);
    } catch (e) {
      cancelRender(e);
    }
  }, [listas, mapas, frame, muestras, fps, durationInFrames, primera]);

  return (
    <AbsoluteFill>
      <canvas ref={lienzo} width={Math.round(width * escala)} height={Math.round(height * escala)} style={{width, height}} />
    </AbsoluteFill>
  );
};
