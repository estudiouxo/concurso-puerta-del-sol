import {random} from 'remotion';
import * as THREE from 'three';
import {color, fuente} from '../theme';

const lienzo = (ancho: number, alto: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = ancho;
  canvas.height = alto;
  return {canvas, ctx: canvas.getContext('2d')!};
};

const textura = (canvas: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

export const sillar = (base: string, semilla: string, repetir: [number, number]) => {
  const {canvas, ctx} = lienzo(512, 512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7000; i++) {
    const claro = random(`${semilla}-tono-${i}`) > 0.5;
    ctx.fillStyle = claro ? 'rgba(255,245,225,0.09)' : 'rgba(40,25,15,0.09)';
    const lado = 1 + random(`${semilla}-lado-${i}`) * 5;
    ctx.fillRect(random(`${semilla}-x-${i}`) * 512, random(`${semilla}-y-${i}`) * 512, lado, lado);
  }
  ctx.strokeStyle = 'rgba(50,35,20,0.28)';
  ctx.lineWidth = 3;
  for (let fila = 0; fila < 8; fila++) {
    const y = fila * 64;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    for (let x = fila % 2 ? 64 : 0; x < 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 64);
      ctx.stroke();
    }
  }
  const t = textura(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repetir);
  return t;
};

// El reloj de la Puerta del Sol escribe el cuatro como IIII.
const ROMANOS = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

export const esfera = () => {
  const lado = 2048;
  const c = lado / 2;
  const {canvas, ctx} = lienzo(lado, lado);

  const fondo = ctx.createRadialGradient(c, c * 0.85, 0, c, c, c);
  fondo.addColorStop(0, '#fffaec');
  fondo.addColorStop(0.62, color.crema);
  fondo.addColorStop(1, '#d9b37a');
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, lado, lado);

  ctx.strokeStyle = color.tinta;
  for (const [radio, grosor] of [[0.965, 12], [0.875, 5], [0.6, 5]]) {
    ctx.lineWidth = grosor;
    ctx.beginPath();
    ctx.arc(c, c, c * radio, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let m = 0; m < 60; m++) {
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate((m / 60) * Math.PI * 2);
    ctx.fillStyle = color.tinta;
    const gordo = m % 5 === 0;
    ctx.fillRect(gordo ? -9 : -4, -c * 0.955, gordo ? 18 : 8, c * 0.07);
    ctx.restore();
  }

  ctx.fillStyle = color.tinta;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 190px "${fuente.familia}"`;
  ROMANOS.forEach((numero, i) => {
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate((i / 12) * Math.PI * 2);
    ctx.fillText(numero, 0, -c * 0.738);
    ctx.restore();
  });

  return textura(canvas);
};
