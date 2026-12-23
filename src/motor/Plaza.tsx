import {useEffect, useRef, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig} from 'remotion';
import {esfera} from '../escenas/texturas';
import {useFuentes} from '../fuentes';
import {avance, type Vista} from './camara';
import {CAMARA} from './escena';
import {crearRevelador, programa} from './gl';
import {plaza} from './plaza.glsl';

const preparar = (gl: WebGL2RenderingContext) => {
  const revela = crearRevelador(gl);
  const escena = programa(gl, plaza());
  const reloj = gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, reloj);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, esfera().image as HTMLCanvasElement);
  gl.generateMipmap(gl.TEXTURE_2D);
  const u = (n: string) => gl.getUniformLocation(escena, n);

  return (vista: Vista, frame: number, segundos: number, muestras: number) => {
    const [px, py, pz] = vista.pos;
    const [mx, , mz] = vista.mira;
    const lejos = Math.hypot(mx - px, mz - pz);
    const frente = [(mx - px) / lejos, 0, (mz - pz) / lejos] as const;
    gl.useProgram(escena);
    gl.uniform1i(u('uEsfera'), 3);
    gl.uniform2f(u('uRes'), gl.canvas.width, gl.canvas.height);
    gl.uniform1f(u('uFrame'), frame);
    gl.uniform1f(u('uTiempo'), segundos);
    gl.uniform3f(u('uPos'), px, py, pz);
    gl.uniform3f(u('uDer'), -frente[2], 0, frente[0]);
    gl.uniform3f(u('uArr'), 0, 1, 0);
    gl.uniform3f(u('uFrente'), ...frente);
    gl.uniform1f(u('uTan'), vista.tanMedio);
    gl.uniform1f(u('uSubida'), vista.subida);
    gl.uniform1f(u('uFoco'), lejos);
    gl.uniform1f(u('uApertura'), vista.apertura);
    revela(escena, frame, muestras);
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
  const [primera] = useState(() => delayRender('Preparando la plaza', {timeoutInMilliseconds: 1_200_000}));

  useEffect(() => {
    if (!listas) return;
    const espera = delayRender('Calculando la luz', {timeoutInMilliseconds: 1_200_000});
    try {
      const canvas = lienzo.current!;
      let dibuja = preparados.get(canvas);
      if (!dibuja) {
        dibuja = preparar(canvas.getContext('webgl2', {preserveDrawingBuffer: true, antialias: false})!);
        preparados.set(canvas, dibuja);
      }
      dibuja(durationInFrames > 1 ? avance(frame, durationInFrames) : CAMARA, frame, frame / fps, muestras);
      continueRender(espera);
      continueRender(primera);
    } catch (e) {
      cancelRender(e);
    }
  }, [listas, frame, muestras, fps, durationInFrames, primera]);

  return (
    <AbsoluteFill>
      <canvas
        ref={lienzo}
        width={Math.round(width * escala)}
        height={Math.round(height * escala)}
        style={{width, height}}
      />
    </AbsoluteFill>
  );
};
