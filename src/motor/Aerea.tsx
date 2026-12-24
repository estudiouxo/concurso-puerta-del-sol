import {useEffect, useRef, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {aerea} from './aerea.glsl';
import {crearRevelador, programa, subirMapa} from './gl';
import {cargarMapas, type Mapas} from './mapas';
import {camaraAerea} from './viaje';

// En el giro se cierra el obturador: con el barrido entero los edificios pierden el volumen.
const obturador = (frame: number) => interpolate(frame, [346, 356, 380, 392], [0.6, 0.25, 0.25, 0.5], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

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
    subirMapa(gl, 4 + i, imagen as TexImageSource, i === 0);
    gl.uniform1i(u(nombre as string), 4 + i);
  });

  return (frame: number, segundos: number, muestras: number) => {
    gl.useProgram(escena);
    gl.uniform2f(u('uRes'), gl.canvas.width, gl.canvas.height);
    gl.uniform1f(u('uFrame'), frame);
    gl.uniform1f(u('uTiempo'), segundos);
    gl.uniform1f(u('uTan'), 0.56);
    const abierto = obturador(frame);
    [frame - abierto / 2, frame + abierto / 2].forEach((instante, i) => {
      const {pos, giro, subida} = camaraAerea(instante);
      gl.uniform4f(u(`uCam${i}`), ...pos, subida);
      gl.uniform2f(u(`uGiro${i}`), ...giro);
    });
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
