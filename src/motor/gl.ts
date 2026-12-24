import {DIFUMINADO, REVELADO, VERTICE} from './revelado';

export const programa = (gl: WebGL2RenderingContext, fragmento: string) => {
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

export const subirMapa = (gl: WebGL2RenderingContext, unidad: number, imagen: TexImageSource, envuelveX = false) => {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unidad);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, envuelveX ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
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

// Una sola orden que tarde varios segundos hace que el sistema reinicie la gráfica: se dibuja por teselas.
const TESELA = 180;

/** Acumula muestras de un sombreador y revela el resultado en el canvas. */
export const crearRevelador = (gl: WebGL2RenderingContext) => {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('La gráfica no admite texturas de coma flotante');
  const {width: ancho, height: alto} = gl.canvas;
  const difuminado = programa(gl, DIFUMINADO);
  const revelado = programa(gl, REVELADO);
  const u = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
  const usa = (unidad: number, textura: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unidad);
    gl.bindTexture(gl.TEXTURE_2D, textura);
  };

  const acumulado = lamina(gl, ancho, alto);
  const halo = (divisor: number) => {
    const w = Math.round(ancho / divisor);
    const h = Math.round(alto / divisor);
    return [lamina(gl, w, h), lamina(gl, w, h)] as const;
  };
  const corto = halo(4);
  const largo = halo(12);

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

  const resplandor = ([a, b]: readonly [Lamina, Lamina], origen: Lamina, divide: number, umbral: number) => {
    difumina(origen, a, [1.3 / a.ancho, 0], divide, umbral);
    difumina(a, b, [0, 1.3 / a.alto], 1, 0);
  };

  return (escena: WebGLProgram, frame: number, muestras: number, exposicion = 1) => {
    gl.useProgram(escena);
    gl.bindFramebuffer(gl.FRAMEBUFFER, acumulado.marco);
    gl.viewport(0, 0, ancho, alto);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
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

    resplandor(corto, acumulado, muestras, 1.0);
    resplandor(largo, corto[1], 1, 0);

    gl.useProgram(revelado);
    usa(0, acumulado.textura);
    usa(1, corto[1].textura);
    usa(2, largo[1].textura);
    gl.uniform1i(u(revelado, 'uImagen'), 0);
    gl.uniform1i(u(revelado, 'uHaloCorto'), 1);
    gl.uniform1i(u(revelado, 'uHaloLargo'), 2);
    gl.uniform2f(u(revelado, 'uRes'), ancho, alto);
    gl.uniform1f(u(revelado, 'uMuestras'), muestras);
    gl.uniform1f(u(revelado, 'uFrame'), frame);
    gl.uniform1f(u(revelado, 'uExposicion'), exposicion);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, ancho, alto);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  };
};
