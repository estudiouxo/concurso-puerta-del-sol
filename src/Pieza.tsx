import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Confeti} from './escenas/Confeti';
import {Uvas} from './escenas/Rotulos';
import {campanadasSonadas, frameDeCampanada} from './guion';
import {Aerea} from './motor/Aerea';
import {ambiente} from './motor/camara';
import {Plaza} from './motor/Plaza';
import {camaraAerea, CORTE_A_LA_PLAZA} from './motor/viaje';
import {color, fuente, lienzo} from './theme';

const ESCALAS: [number, string][] = [
  [5e6, '10.000 km'], [5e5, '1.000 km'], [5e4, '100 km'], [5e3, '10 km'], [500, '1 km'], [55, '100 m'], [12, '10 m'], [0, '1 m'],
];

const escalaEn = (frame: number) => {
  if (frame < CORTE_A_LA_PLAZA) return ESCALAS.find(([minimo]) => camaraAerea(frame)[0] >= minimo)![1];
  if (frame < frameDeCampanada(9)) return '100 m';
  return frame < frameDeCampanada(12) - 22 ? '10 m' : '1 m';
};

export const Pieza = ({escala = 1, muestras = 48}: {escala?: number; muestras?: number}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const medianoche = frameDeCampanada(12);
  const {confeti} = ambiente(frame);
  // Un golpe de luz tapa el paso del mapa a la plaza, a toda velocidad en ambos lados.
  const corte = interpolate(frame, [CORTE_A_LA_PLAZA - 5, CORTE_A_LA_PLAZA, CORTE_A_LA_PLAZA + 9], [0, 0.72, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const titulo = spring({frame: frame - medianoche - 14, fps, config: {damping: 200}, durationInFrames: 24});

  return (
    <AbsoluteFill style={{backgroundColor: color.noche}}>
      {frame < CORTE_A_LA_PLAZA ? (
        <Aerea escala={escala} muestras={Math.max(4, Math.round(muestras / 2))} />
      ) : (
        <Plaza escala={escala} muestras={muestras} />
      )}
      <AbsoluteFill
        style={{opacity: corte, mixBlendMode: 'screen', background: `radial-gradient(circle at 50% 45%, #fff6e0, ${color.ambar} 38%, transparent 76%)`}}
      />
      {frame >= medianoche ? <Confeti tiempo={(frame - medianoche) / fps} fuerza={confeti} /> : null}
      <AbsoluteFill
        style={{background: `linear-gradient(180deg, transparent 58%, ${color.noche}a6 76%, ${color.noche}59 100%)`}}
      />
      {frame >= medianoche + 14 ? (
        <div
          style={{
            position: 'absolute', top: 1190, width: lienzo.ancho, textAlign: 'center', fontFamily: fuente.familia, fontWeight: 700,
            fontSize: fuente.titulo, color: color.crema, textShadow: `0 0 40px ${color.noche}, 0 4px 18px ${color.noche}`,
            opacity: titulo, transform: `translateY(${(1 - titulo) * 46}px)`,
          }}
        >
          Feliz 2027
        </div>
      ) : null}
      <Uvas encendidas={campanadasSonadas(frame)} escala={frame < medianoche ? escalaEn(frame) : undefined} />
    </AbsoluteFill>
  );
};
