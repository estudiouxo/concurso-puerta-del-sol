import {random} from 'remotion';
import {color, lienzo} from '../theme';

const TONOS = [color.oro, color.crema, '#b88a3a', color.oro, '#8f2a22'];

export const Confeti = ({tiempo, fuerza}: {tiempo: number; fuerza: number}) => (
  <svg width={lienzo.ancho} height={lienzo.alto} style={{position: 'absolute', inset: 0}}>
    {Array.from({length: 320}, (_, i) => {
      const cerca = random(`cz-${i}`) ** 3;
      const velocidad = 140 + 420 * cerca + 80 * random(`cv-${i}`);
      const y = ((random(`cy-${i}`) * 2300 + velocidad * tiempo) % 2300) - 2300 * (1 - fuerza) - 150;
      const x = random(`cx-${i}`) * lienzo.ancho + Math.sin(tiempo * (1.5 + random(`cf-${i}`) * 2) + i) * (20 + 40 * cerca);
      const tam = 7 + 30 * cerca;
      const giro = tiempo * (160 + 500 * random(`cg-${i}`)) + i * 47;
      const plano = Math.abs(Math.cos(tiempo * (3 + 6 * random(`cp-${i}`)) + i));
      return (
        <rect
          key={i}
          x={-tam / 2}
          y={-tam / 3}
          width={tam}
          height={tam * 0.66 * (0.15 + 0.85 * plano)}
          fill={TONOS[i % TONOS.length]}
          // Se aparta del rótulo para no ensuciar las letras.
          opacity={fuerza * (cerca > 0.5 ? 0.55 : 0.85) * (0.55 + 0.45 * plano) * (y > 1120 && y < 1500 && x > 120 && x < 960 ? 0.15 : 1)}
          transform={`translate(${x} ${y}) rotate(${giro})`}
          style={cerca > 0.35 ? {filter: `blur(${cerca * 7}px)`} : undefined}
        />
      );
    })}
  </svg>
);
