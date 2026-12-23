import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {useLayoutEffect} from 'react';
import {AbsoluteFill} from 'remotion';
import {useFuentes} from '../fuentes';
import {color, lienzo} from '../theme';
import {Cielo} from './Cielo';
import {Titulo, Uvas} from './Rotulos';
import {Torre} from './Torre';

const Camara = ({desde, hacia}: {desde: [number, number, number]; hacia: [number, number, number]}) => {
  const camara = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camara.position.set(...desde);
    camara.lookAt(...hacia);
  });
  return null;
};

export const Medianoche = () => {
  const listas = useFuentes();

  return (
    <AbsoluteFill>
      <Cielo />
      {listas ? (
        <ThreeCanvas width={lienzo.ancho} height={lienzo.alto} camera={{fov: 37, near: 0.1, far: 100}}>
          <Camara desde={[0, -3.4, 14.5]} hacia={[0, -0.78, 0]} />
          <hemisphereLight args={['#6f87c4', '#2a1a10', 0.85]} />
          <directionalLight position={[-6, 5, 4]} intensity={0.9} color="#a9c0ff" />
          <directionalLight position={[1.5, -4, 5]} intensity={1.5} color="#ffb765" />
          <pointLight position={[0, -1.1, 1.3]} intensity={5} distance={7} color="#ffc27a" />
          <pointLight position={[0, 2.45, 0.6]} intensity={7} distance={3} color={color.ambar} />
          <Torre minutos={0} caidaBola={1} />
        </ThreeCanvas>
      ) : null}
      <AbsoluteFill
        style={{background: `linear-gradient(180deg, transparent 56%, ${color.noche}99 68%, ${color.noche}cc 80%, ${color.noche} 98%)`}}
      />
      <AbsoluteFill
        style={{
          mixBlendMode: 'screen',
          background: `radial-gradient(circle 500px at 540px 806px, ${color.ambar}00 42%, ${color.ambar}40 52%, ${color.ambar}00 100%)`,
        }}
      />
      <Titulo texto="Feliz 2027" />
      <Uvas encendidas={12} />
    </AbsoluteFill>
  );
};
