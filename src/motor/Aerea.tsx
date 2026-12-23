import {useEffect, useRef, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig} from 'remotion';
import {aerea} from './aerea.glsl';
import {crearRevelador, programa} from './gl';
import {cargarMapas, type Mapas} from './mapas';
import {camaraAerea} from './viaje';

const OBTURADOR = 0.6;

const preparar = (gl: WebGL2RenderingContext, mapas: Mapas) => {
  const revela = crearRevelador(gl);
  const escena = programa(gl, aerea());
  const u = (n: string) => gl.getUniformLocation(escena, n);
  gl.useProgram(escena);
  [
    ['uMundo', mapas.mundo, false],
    ['uEuropa', mapas.europa, false],
    ['uRegion', mapas.region, true],
    ['uCentro', mapas.centro, true],
  ].forEach(([nombre, imagen], i) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE4 + i);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagen as TexImageSource);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, i === 0 ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(u(nombre as string), 4 + i);
  });

  return (frame: number, segundos: number, muestras: number) => {
    gl.useProgram(escena);
    gl.uniform2f(u('uRes'), gl.canvas.width, gl.canvas.height);
    gl.uniform1f(u('uFrame'), frame);
    gl.uniform1f(u('uTiempo'), segundos);
    gl.uniform1f(u('uTan'), 0.56);
    gl.uniform4f(u('uCam0'), ...camaraAerea(frame - OBTURADOR / 2));
    gl.uniform4f(u('uCam1'), ...camaraAerea(frame + OBTURADOR / 2));
    revela(escena, frame, muestras);
    if (gl.isContextLost()) throw new Error('La gráfica se ha reiniciado a mitad del dibujo');
  };
};

const preparados = new WeakMap<HTMLCanvasElement, ReturnType<typeof preparar>>();

export const Aerea = ({escala = 1, muestras = 24}: {escala?: number; muestras?: number}) => {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const [mapas, setMapas] = useState<Mapas | null>(null);
  const [primera] = useState(() => delayRender('Cargando mapas', {timeoutInMilliseconds: 1_200_000}));

  useEffect(() => {
    cargarMapas().then(setMapas).catch(cancelRender);
  }, []);

  useEffect(() => {
    if (!mapas) return;
    const espera = delayRender('Calculando el viaje', {timeoutInMilliseconds: 1_200_000});
    try {
      const canvas = lienzo.current!;
      let dibuja = preparados.get(canvas);
      if (!dibuja) {
        dibuja = preparar(canvas.getContext('webgl2', {preserveDrawingBuffer: true, antialias: false})!, mapas);
        preparados.set(canvas, dibuja);
      }
      dibuja(frame, frame / fps, muestras);
      continueRender(espera);
      continueRender(primera);
    } catch (e) {
      cancelRender(e);
    }
  }, [mapas, frame, muestras, fps, primera]);

  return (
    <AbsoluteFill>
      <canvas ref={lienzo} width={Math.round(width * escala)} height={Math.round(height * escala)} style={{width, height}} />
    </AbsoluteFill>
  );
};
