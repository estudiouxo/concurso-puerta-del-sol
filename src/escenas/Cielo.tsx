import {AbsoluteFill, random} from 'remotion';
import {color, lienzo} from '../theme';

const ESTALLIDOS = [
  {x: 190, y: 300, radio: 190, tono: color.oro},
  {x: 885, y: 235, radio: 165, tono: '#f08a6a'},
  {x: 935, y: 705, radio: 140, tono: color.crema},
  {x: 120, y: 760, radio: 125, tono: color.ambar},
];

const Palmera = ({x, y, radio, tono}: (typeof ESTALLIDOS)[number]) => (
  <g>
    <radialGradient id={`luz-${x}`}>
      <stop offset="0%" stopColor={tono} stopOpacity={0.42} />
      <stop offset="100%" stopColor={tono} stopOpacity={0} />
    </radialGradient>
    <circle cx={x} cy={y} r={radio * 1.25} fill={`url(#luz-${x})`} />
    {Array.from({length: 28}, (_, i) => {
      const angulo = random(`ca-${x}-${i}`) * Math.PI * 2;
      const alcance = radio * random(`cr-${x}-${i}`) * 0.55;
      return (
        <circle key={i} cx={x + Math.cos(angulo) * alcance} cy={y + Math.sin(angulo) * alcance} r={2.6} fill={color.crema} opacity={0.75} />
      );
    })}
    {Array.from({length: 46}, (_, i) => {
      const angulo = (i / 46) * Math.PI * 2 + random(`a-${x}-${i}`) * 0.1;
      const alcance = radio * (0.62 + random(`r-${x}-${i}`) * 0.42);
      const punta = (f: number) => [
        x + Math.cos(angulo) * alcance * f,
        y + Math.sin(angulo) * alcance * f + radio * 0.22 * f * f,
      ];
      const [ax, ay] = punta(0.45);
      const [bx, by] = punta(1);
      const [mx, my] = punta(0.78);
      return (
        <g key={i}>
          <path d={`M${ax} ${ay} Q${mx} ${my - 8} ${bx} ${by}`} stroke={tono} strokeWidth={2.4} fill="none" opacity={0.55} />
          <circle cx={bx} cy={by} r={4.2} fill={tono} />
        </g>
      );
    })}
  </g>
);

export const Cielo = () => (
  <AbsoluteFill
    style={{background: `linear-gradient(180deg, ${color.noche} 0%, ${color.marino} 55%, ${color.azulLuz} 100%)`}}
  >
    <svg width={lienzo.ancho} height={lienzo.alto}>
      {Array.from({length: 260}, (_, i) => (
        <circle
          key={i}
          cx={random(`ex-${i}`) * lienzo.ancho}
          cy={random(`ey-${i}`) * 1300}
          r={0.6 + random(`er-${i}`) ** 3 * 2.4}
          fill={color.crema}
          opacity={0.25 + random(`eo-${i}`) * 0.6}
        />
      ))}
      <g style={{mixBlendMode: 'screen'}}>
        {ESTALLIDOS.map((e) => (
          <Palmera key={e.x} {...e} />
        ))}
      </g>
    </svg>
  </AbsoluteFill>
);
