import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Confeti} from './escenas/Confeti';
import {Uvas} from './escenas/Rotulos';
import {campanadasSonadas, CORTE, FIN_FUNDIDO, frameDeCampanada} from './guion';
import {Aerea} from './motor/Aerea';
import {ambiente} from './motor/camara';
import {Plaza} from './motor/Plaza';
import {camaraAerea} from './motor/viaje';
import {color, fuente, lienzo} from './theme';

const ESCALAS: [number, string][] = [
  [5e6, '10.000 km'], [5e5, '1.000 km'], [5e4, '100 km'], [5e3, '10 km'], [500, '1 km'], [55, '100 m'], [12, '10 m'], [0, '1 m'],
];

const escalaEn = (frame: number) => {
  if (frame < CORTE) return ESCALAS.find(([minimo]) => camaraAerea(frame).distancia >= minimo)![1];
  if (frame < 500) return '100 m';
  return frame < frameDeCampanada(12) - 22 ? '10 m' : '1 m';
};

export const Pieza = ({escala = 1, muestras = 48}: {escala?: number; muestras?: number}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const medianoche = frameDeCampanada(12);
  const {confeti} = ambiente(frame);
  const calle = interpolate(frame, [CORTE - 1, FIN_FUNDIDO], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });
  const titulo = spring({frame: frame - medianoche - 14, fps, config: {damping: 200}, durationInFrames: 24});

  return (
    <AbsoluteFill style={{backgroundColor: color.noche}}>
      {frame < FIN_FUNDIDO ? <Aerea escala={escala} muestras={Math.max(4, Math.round(muestras / 2))} /> : null}
      {frame >= CORTE ? (
        <AbsoluteFill style={{opacity: calle}}>
          <Plaza escala={escala} muestras={muestras} />
        </AbsoluteFill>
      ) : null}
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
