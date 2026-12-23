import {useMemo} from 'react';
import * as THREE from 'three';
import {color} from '../theme';
import {esfera, sillar} from './texturas';

type Vec = [number, number, number];

const useMateriales = () =>
  useMemo(() => {
    const piedra = new THREE.MeshStandardMaterial({
      map: sillar(color.piedra, 'piedra', [1.5, 1.5]),
      roughness: 0.85,
    });
    const cornisa = new THREE.MeshStandardMaterial({color: color.crema, roughness: 0.7});
    const ladrillo = new THREE.MeshStandardMaterial({
      map: sillar(color.ladrillo, 'ladrillo', [4, 3]),
      roughness: 0.9,
    });
    const hierro = new THREE.MeshStandardMaterial({
      color: '#5d5a66',
      roughness: 0.4,
      metalness: 0.45,
      emissive: '#14161f',
    });
    const oro = new THREE.MeshStandardMaterial({
      color: color.oro,
      roughness: 0.3,
      metalness: 0.85,
      emissive: '#4a3208',
    });
    const tinta = new THREE.MeshStandardMaterial({color: color.tinta, roughness: 0.35, metalness: 0.4});
    const ventana = new THREE.MeshBasicMaterial({color: color.ambar, toneMapped: false});
    const apagada = new THREE.MeshStandardMaterial({color: color.marino, roughness: 0.3});
    return {piedra, cornisa, ladrillo, hierro, oro, tinta, ventana, apagada};
  }, []);

type Materiales = ReturnType<typeof useMateriales>;

const Caja = ({en, medida, material}: {en: Vec; medida: Vec; material: THREE.Material}) => (
  <mesh position={en} material={material}>
    <boxGeometry args={medida} />
  </mesh>
);

const Cornisa = ({y, ancho, fondo, m}: {y: number; ancho: number; fondo: number; m: Materiales}) => (
  <group position={[0, y, -fondo / 2]}>
    <Caja en={[0, 0, 0]} medida={[ancho, 0.07, fondo + 0.16]} material={m.cornisa} />
    <Caja en={[0, 0.08, 0]} medida={[ancho + 0.14, 0.09, fondo + 0.3]} material={m.cornisa} />
  </group>
);

const aguja = (largo: number, ancho: number, adorno: number, radioAdorno: number) => {
  const forma = new THREE.Shape();
  forma.moveTo(-ancho / 2, -0.16);
  forma.lineTo(ancho / 2, -0.16);
  forma.lineTo(ancho * 0.35, largo * 0.86);
  forma.lineTo(0, largo);
  forma.lineTo(-ancho * 0.35, largo * 0.86);
  forma.closePath();
  const rombo = new THREE.Shape();
  rombo.absarc(0, adorno, radioAdorno, 0, Math.PI * 2, false);
  const hueco = new THREE.Path();
  hueco.absarc(0, adorno, radioAdorno * 0.55, 0, Math.PI * 2, true);
  rombo.holes.push(hueco);
  return new THREE.ExtrudeGeometry([forma, rombo], {depth: 0.015, bevelEnabled: false});
};

const Reloj = ({m, minutos}: {m: Materiales; minutos: number}) => {
  const cara = useMemo(esfera, []);
  const larga = useMemo(() => aguja(0.82, 0.055, 0.5, 0.055), []);
  const corta = useMemo(() => aguja(0.52, 0.12, 0.3, 0.085), []);
  const giro = (vueltas: number) => -vueltas * Math.PI * 2;

  return (
    <group>
      <mesh position={[0, 0, 0.02]}>
        <circleGeometry args={[1, 96]} />
        <meshBasicMaterial map={cara} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.04]} material={m.oro}>
        <torusGeometry args={[1.02, 0.045, 20, 120]} />
      </mesh>
      <mesh position={[0, 0, 0.03]} material={m.cornisa}>
        <torusGeometry args={[1.13, 0.07, 20, 120]} />
      </mesh>
      <mesh position={[0, 0, 0.05]} rotation={[0, 0, giro(minutos / 720)]} geometry={corta} material={m.tinta} />
      <mesh position={[0, 0, 0.075]} rotation={[0, 0, giro(minutos / 60)]} geometry={larga} material={m.tinta} />
      <mesh position={[0, 0, 0.11]} rotation={[Math.PI / 2, 0, 0]} material={m.oro}>
        <cylinderGeometry args={[0.07, 0.07, 0.04, 32]} />
      </mesh>
    </group>
  );
};

const Fronton = ({m}: {m: Materiales}) => {
  const geometria = useMemo(() => {
    const forma = new THREE.Shape();
    forma.moveTo(-0.95, 0);
    forma.absellipse(0, 0, 0.95, 0.46, Math.PI, 0, true, 0);
    forma.closePath();
    return new THREE.ExtrudeGeometry(forma, {depth: 0.5, bevelEnabled: false, curveSegments: 48});
  }, []);
  return (
    <group position={[0, 1.55, -0.5]}>
      <mesh geometry={geometria} material={m.piedra} />
      <mesh position={[0, 0, 0.5]} scale={[1, 0.46 / 0.95, 1]} material={m.cornisa}>
        <torusGeometry args={[0.95, 0.04, 12, 64, Math.PI]} />
      </mesh>
    </group>
  );
};

const Templete = ({m, caidaBola}: {m: Materiales; caidaBola: number}) => {
  const campana = useMemo(
    () =>
      new THREE.LatheGeometry(
        [[0, 0.3], [0.08, 0.29], [0.12, 0.22], [0.13, 0.1], [0.19, 0], [0.17, -0.01]].map(
          ([x, y]) => new THREE.Vector2(x, y),
        ),
        32,
      ),
    [],
  );
  const columnas = [-0.66, -0.3, 0.3, 0.66];

  return (
    <group position={[0, 1.98, -0.25]}>
      <Caja en={[0, 0, 0]} medida={[1.6, 0.1, 0.62]} material={m.hierro} />
      {columnas.map((x) => (
        <mesh key={x} position={[x, 0.5, 0.18]} material={m.hierro}>
          <cylinderGeometry args={[0.035, 0.045, 0.95, 16]} />
        </mesh>
      ))}
      {[-0.48, 0, 0.48].map((x) => (
        <mesh key={x} position={[x, 0.78, 0.18]} material={m.hierro}>
          <torusGeometry args={[x === 0 ? 0.3 : 0.18, 0.022, 8, 40, Math.PI]} />
        </mesh>
      ))}
      <mesh position={[0, 0.34, 0]} geometry={campana} material={m.oro} scale={1.25} />
      <mesh position={[-0.48, 0.42, 0.05]} geometry={campana} material={m.oro} scale={0.7} />
      <mesh position={[0.48, 0.42, 0.05]} geometry={campana} material={m.oro} scale={0.7} />
      <Caja en={[0, 1.1, 0]} medida={[1.55, 0.09, 0.56]} material={m.hierro} />
      <mesh position={[0, 1.15, 0]} scale={[1, 0.6, 0.6]} material={m.hierro}>
        <sphereGeometry args={[0.46, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position={[0, 1.8, 0]} material={m.hierro}>
        <cylinderGeometry args={[0.018, 0.018, 0.8, 8]} />
      </mesh>
      <mesh position={[0, 1.94 - caidaBola * 0.38, 0]} material={m.oro}>
        <sphereGeometry args={[0.13, 32, 16]} />
      </mesh>
    </group>
  );
};

const Fachada = ({m}: {m: Materiales}) => (
  <group position={[0, -2.05, -0.35]}>
    <Caja en={[0, -1.7, -0.3]} medida={[9, 3.2, 0.3]} material={m.ladrillo} />
    <group position={[0, 0.16, 0]}>
      <Cornisa y={-0.16} ancho={9} fondo={0.45} m={m} />
      {Array.from({length: 37}, (_, i) => (
        <mesh key={i} position={[(i - 18) * 0.22, 0.14, -0.05]} material={m.cornisa}>
          <cylinderGeometry args={[0.03, 0.045, 0.3, 10]} />
        </mesh>
      ))}
      <Caja en={[0, 0.32, -0.05]} medida={[8.2, 0.06, 0.14]} material={m.cornisa} />
    </group>
    {[-0.75, -2.05].map((y) =>
      [-2.7, -1.62, -0.54, 0.54, 1.62, 2.7].map((x) => (
        <group key={`${x}-${y}`} position={[x, y, -0.13]}>
          <Caja en={[0, 0, 0]} medida={[0.58, 0.88, 0.04]} material={m.cornisa} />
          <Caja en={[0, -0.02, 0.025]} medida={[0.44, 0.72, 0.02]} material={x === -1.62 || x === 0.54 ? m.ventana : m.apagada} />
          <Caja en={[0, -0.02, 0.045]} medida={[0.025, 0.72, 0.02]} material={m.hierro} />
          <Caja en={[0, 0.08, 0.045]} medida={[0.44, 0.025, 0.02]} material={m.hierro} />
          <Caja en={[0, 0.5, 0.05]} medida={[0.68, 0.09, 0.12]} material={m.cornisa} />
          <Caja en={[0, -0.49, 0.07]} medida={[0.7, 0.07, 0.18]} material={m.cornisa} />
        </group>
      )),
    )}
  </group>
);

export const Torre = ({minutos, caidaBola}: {minutos: number; caidaBola: number}) => {
  const m = useMateriales();

  return (
    <group>
      <Caja en={[0, 0, -0.45]} medida={[2.75, 2.7, 0.9]} material={m.piedra} />
      {[-1.24, 1.24].map((x) => (
        <group key={x}>
          <Caja en={[x, -0.02, 0.04]} medida={[0.24, 2.6, 0.1]} material={m.cornisa} />
          <mesh position={[x, 1.78, -0.2]} material={m.cornisa}>
            <coneGeometry args={[0.1, 0.42, 16]} />
          </mesh>
          <mesh position={[x, 2.04, -0.2]} material={m.oro}>
            <sphereGeometry args={[0.055, 16, 8]} />
          </mesh>
        </group>
      ))}
      <Cornisa y={-1.42} ancho={3.05} fondo={0.9} m={m} />
      <Cornisa y={1.38} ancho={2.85} fondo={0.9} m={m} />
      <Reloj m={m} minutos={minutos} />
      <Fronton m={m} />
      <Templete m={m} caidaBola={caidaBola} />
      <Fachada m={m} />
    </group>
  );
};
