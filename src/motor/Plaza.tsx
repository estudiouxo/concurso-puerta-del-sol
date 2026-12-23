import {useEffect, useRef, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig} from 'remotion';
import {esfera} from '../escenas/texturas';
import {useFuentes} from '../fuentes';
import {CAMARA} from './escena';
import {plaza} from './plaza.glsl';
import {DIFUMINADO, REVELADO, VERTICE} from './revelado';

// Una sola orden que tarde varios segundos hace que el sistema reinicie la gráfica: se dibuja por teselas.
const TESELA = 180;

const programa = (gl: WebGL2RenderingContext, fragmento: string) => {
  const p = gl.createProgram();
  for (const [tipo, fuente] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, fragmento]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, fuente);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`Sombreador: ${gl.getShaderInfoLog(s)}`);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Enlace: ${gl.getProgramInfoLog(p)}`);
  return p;
};

const lamina = (gl: WebGL2RenderingContext, ancho: number, alto: number) => {
  const textura = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, textura);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, ancho, alto);
  for (const eje of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, eje, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const marco = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, marco);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textura, 0);
  return {textura, marco, ancho, alto};
};

type Lamina = ReturnType<typeof lamina>;

const dibuja = (gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, frame: number, muestras: number) => {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('La gráfica no admite texturas de coma flotante');
  const {width: ancho, height: alto} = canvas;
  const escena = programa(gl, plaza());
  const difuminado = programa(gl, DIFUMINADO);
  const revelado = programa(gl, REVELADO);
  const u = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
  const usa = (unidad: number, textura: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unidad);
    gl.bindTexture(gl.TEXTURE_2D, textura);
  };

  const reloj = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, reloj);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, esfera().image as HTMLCanvasElement);
  gl.generateMipmap(gl.TEXTURE_2D);

  const acumulado = lamina(gl, ancho, alto);
  const [px, py, pz] = CAMARA.pos;
  const [mx, , mz] = CAMARA.mira;
  const lejos = Math.hypot(mx - px, mz - pz);
  const frente = [(mx - px) / lejos, 0, (mz - pz) / lejos] as const;
  const derecha = [-frente[2], 0, frente[0]] as const;

  gl.useProgram(escena);
  usa(0, reloj);
  gl.uniform1i(u(escena, 'uEsfera'), 0);
  gl.uniform2f(u(escena, 'uRes'), ancho, alto);
  gl.uniform1f(u(escena, 'uFrame'), frame);
  gl.uniform3f(u(escena, 'uPos'), px, py, pz);
  gl.uniform3f(u(escena, 'uDer'), ...derecha);
  gl.uniform3f(u(escena, 'uArr'), 0, 1, 0);
  gl.uniform3f(u(escena, 'uFrente'), ...frente);
  gl.uniform1f(u(escena, 'uTan'), CAMARA.tanMedio);
  gl.uniform1f(u(escena, 'uSubida'), CAMARA.subida);
  gl.uniform1f(u(escena, 'uFoco'), lejos);
  gl.uniform1f(u(escena, 'uApertura'), CAMARA.apertura);
  gl.bindFramebuffer(gl.FRAMEBUFFER, acumulado.marco);
  gl.viewport(0, 0, ancho, alto);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.enable(gl.SCISSOR_TEST);
  const pixel = new Float32Array(4);
  for (let m = 0; m < muestras; m++) {
    gl.uniform1f(u(escena, 'uMuestra'), m);
    for (let y = 0; y < alto; y += TESELA) {
      for (let x = 0; x < ancho; x += TESELA) {
        gl.scissor(x, y, TESELA, TESELA);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.flush();
      }
    }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, pixel);
  }
  gl.disable(gl.SCISSOR_TEST);
  gl.disable(gl.BLEND);

  const difumina = (origen: Lamina, destino: Lamina, paso: [number, number], divide: number, umbral: number) => {
    gl.useProgram(difuminado);
    usa(0, origen.textura);
    gl.uniform1i(u(difuminado, 'uImagen'), 0);
    gl.uniform2f(u(difuminado, 'uRes'), destino.ancho, destino.alto);
    gl.uniform2f(u(difuminado, 'uPaso'), ...paso);
    gl.uniform1f(u(difuminado, 'uDivide'), divide);
    gl.uniform1f(u(difuminado, 'uUmbral'), umbral);
    gl.bindFramebuffer(gl.FRAMEBUFFER, destino.marco);
    gl.viewport(0, 0, destino.ancho, destino.alto);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const halo = (divisor: number, umbral: number, origen: Lamina, divide: number) => {
    const w = Math.round(ancho / divisor);
    const h = Math.round(alto / divisor);
    const a = lamina(gl, w, h);
    const b = lamina(gl, w, h);
    difumina(origen, a, [1.3 / w, 0], divide, umbral);
    difumina(a, b, [0, 1.3 / h], 1, 0);
    return b;
  };

  const corto = halo(4, 1.0, acumulado, muestras);
  const largo = halo(12, 0.0, corto, 1);

  gl.useProgram(revelado);
  usa(0, acumulado.textura);
  usa(1, corto.textura);
  usa(2, largo.textura);
  gl.uniform1i(u(revelado, 'uImagen'), 0);
  gl.uniform1i(u(revelado, 'uHaloCorto'), 1);
  gl.uniform1i(u(revelado, 'uHaloLargo'), 2);
  gl.uniform2f(u(revelado, 'uRes'), ancho, alto);
  gl.uniform1f(u(revelado, 'uMuestras'), muestras);
  gl.uniform1f(u(revelado, 'uFrame'), frame);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, ancho, alto);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.finish();
};

export const Plaza = ({escala = 1, muestras = 48}: {escala?: number; muestras?: number}) => {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const listas = useFuentes();
  const [espera] = useState(() => delayRender('Calculando la luz', {timeoutInMilliseconds: 1_200_000}));

  useEffect(() => {
    if (!listas) return;
    try {
      const canvas = lienzo.current!;
      const gl = canvas.getContext('webgl2', {preserveDrawingBuffer: true, antialias: false})!;
      const inicio = performance.now();
      dibuja(gl, canvas, frame, muestras);
      if (gl.isContextLost()) throw new Error('La gráfica se ha reiniciado a mitad del dibujo');
      console.log(`plaza: ${((performance.now() - inicio) / 1000).toFixed(1)} s con ${muestras} muestras`);
      continueRender(espera);
    } catch (e) {
      cancelRender(e);
    }
  }, [listas, frame, muestras, espera]);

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
