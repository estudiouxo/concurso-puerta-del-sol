import {color, fuente, lienzo, seguro} from '../theme';
import {CAMPANADAS} from '../guion';

const UVA = 44;

export const Uvas = ({encendidas, escala}: {encendidas: number; escala?: string}) => (
  <div
    style={{
      position: 'absolute',
      left: escala ? seguro.izquierda : seguro.derecha,
      right: seguro.derecha,
      bottom: seguro.abajo,
      display: 'flex',
      justifyContent: escala ? 'space-between' : 'center',
      alignItems: 'center',
      fontFamily: fuente.familia,
      fontWeight: 600,
      fontSize: fuente.dato,
      color: color.crema,
    }}
  >
    <div style={{display: 'flex', gap: 14}}>
      {Array.from({length: CAMPANADAS}, (_, i) => {
        const encendida = i < encendidas;
        return (
          <div
            key={i}
            style={{
              width: UVA * 0.72,
              height: UVA * 0.86,
              borderRadius: '50%',
              background: encendida ? `radial-gradient(circle at 35% 30%, #fff3c4, ${color.oro} 55%, #a9772a)` : 'transparent',
              border: `2px solid ${color.oro}`,
              boxShadow: encendida ? `0 0 16px ${color.oro}99` : 'none',
              opacity: encendida ? 1 : 0.45,
            }}
          />
        );
      })}
    </div>
    {escala ? <div style={{fontVariantNumeric: 'tabular-nums'}}>{escala}</div> : null}
  </div>
);

export const Titulo = ({texto}: {texto: string}) => (
  <div
    style={{
      position: 'absolute',
      top: 1185,
      left: 0,
      width: lienzo.ancho,
      textAlign: 'center',
      fontFamily: fuente.familia,
      fontWeight: 700,
      fontSize: fuente.titulo,
      color: color.crema,
      textShadow: `0 0 36px ${color.noche}, 0 4px 18px ${color.noche}`,
    }}
  >
    {texto}
  </div>
);
