import { Instance, Instances, RoundedBox } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import {
  CanvasTexture,
  DoubleSide,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { PASSIVE_SPECS } from '../data/passiveSpecs';
import type {
  CeramicCapacitorVisualSpec,
  ElectrolyticCapacitorVisualSpec,
  ResistorVisualSpec,
} from '../data/passiveSpecs';

type Point3 = [number, number, number];

const METAL = '#c8ccd0';
const LEAD_RADIUS = 0.026;

function CylinderBetween({ from, to, radius = LEAD_RADIUS }: { from: Point3; to: Point3; radius?: number }) {
  const { midpoint, length, quaternion } = useMemo(() => {
    const start = new Vector3(...from);
    const end = new Vector3(...to);
    const direction = end.clone().sub(start);
    return {
      midpoint: start.clone().add(end).multiplyScalar(0.5),
      length: direction.length(),
      quaternion: new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        direction.normalize(),
      ),
    };
  }, [from, to]);

  return (
    <mesh position={midpoint} quaternion={quaternion} castShadow>
      <cylinderGeometry args={[radius, radius, length, 12]} />
      <meshStandardMaterial color={METAL} metalness={0.82} roughness={0.27} />
    </mesh>
  );
}

function LabelPlane({
  text,
  position,
  width,
  height,
  color = '#20242a',
  background,
  rotationY = 0,
}: {
  text: string;
  position: Point3;
  width: number;
  height: number;
  color?: string;
  background?: string;
  rotationY?: number;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const context = canvas.getContext('2d')!;
    if (background) {
      context.fillStyle = background;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    const lines = text.split('\n');
    context.fillStyle = color;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `700 ${lines.length > 1 ? 76 : 112}px Arial, sans-serif`;
    lines.forEach((line, index) => {
      const y = canvas.height / 2 + (index - (lines.length - 1) / 2) * 82;
      context.fillText(line, canvas.width / 2, y, canvas.width * 0.9);
    });
    const result = new CanvasTexture(canvas);
    result.colorSpace = SRGBColorSpace;
    return result;
  }, [text, color, background]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh position={position} rotation={[0, rotationY, 0]} renderOrder={2}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} transparent side={DoubleSide} depthWrite={false} />
    </mesh>
  );
}

function ResistorModel({ spec }: { spec: ResistorVisualSpec }) {
  const { bodyLength, bodyRadius, leadSpan, bands } = spec;
  const bodyY = 0.55;
  const halfBody = bodyLength / 2;
  const halfSpan = leadSpan / 2;
  const bandPositions = [-0.28, -0.1, 0.1, 0.31].map((ratio) => ratio * bodyLength);

  return (
    <group>
      <CylinderBetween from={[-halfSpan, 0, 0]} to={[-halfSpan, bodyY, 0]} />
      <CylinderBetween from={[-halfSpan, bodyY, 0]} to={[-halfBody, bodyY, 0]} />
      <CylinderBetween from={[halfBody, bodyY, 0]} to={[halfSpan, bodyY, 0]} />
      <CylinderBetween from={[halfSpan, bodyY, 0]} to={[halfSpan, 0, 0]} />

      <mesh position={[0, bodyY, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[bodyRadius, bodyRadius, bodyLength, 32]} />
        <meshStandardMaterial color="#d7bd8c" roughness={0.5} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * halfBody, bodyY, 0]}
          scale={[0.42, 1, 1]}
          castShadow
        >
          <sphereGeometry args={[bodyRadius, 24, 16]} />
          <meshStandardMaterial color="#d7bd8c" roughness={0.5} />
        </mesh>
      ))}
      {bands.map((color, index) => (
        <mesh
          key={`${color}-${index}`}
          position={[bandPositions[index], bodyY, 0]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[bodyRadius + 0.006, bodyRadius + 0.006, bodyLength * 0.065, 32]} />
          <meshStandardMaterial color={color} roughness={0.42} />
        </mesh>
      ))}
    </group>
  );
}

function CeramicCapacitorModel({ spec }: { spec: CeramicCapacitorVisualSpec }) {
  const { bodyWidth, bodyHeight, bodyDepth, leadPitch, label } = spec;
  const bodyY = 0.68;
  const bodyBottom = bodyY - bodyHeight / 2;
  return (
    <group>
      {[-1, 1].map((side) => (
        <CylinderBetween
          key={side}
          from={[side * leadPitch / 2, 0, 0]}
          to={[side * leadPitch / 2, bodyBottom + 0.08, 0]}
        />
      ))}
      <RoundedBox
        args={[bodyWidth, bodyHeight, bodyDepth]}
        radius={bodyDepth * 0.38}
        smoothness={4}
        position={[0, bodyY, 0]}
        castShadow
      >
        <meshStandardMaterial color="#d99b35" roughness={0.5} />
      </RoundedBox>
      <LabelPlane
        text={label}
        position={[0, bodyY, bodyDepth / 2 + 0.006]}
        width={bodyWidth * 0.72}
        height={bodyHeight * 0.48}
      />
    </group>
  );
}

function ElectrolyticCapacitorModel({ spec }: { spec: ElectrolyticCapacitorVisualSpec }) {
  const { radius, height, leadPitch, label, voltageLabel } = spec;
  const baseY = 0.38;
  const bodyY = baseY + height / 2;
  return (
    <group>
      {[-1, 1].map((side) => (
        <CylinderBetween
          key={side}
          from={[side * leadPitch / 2, 0, 0]}
          to={[side * leadPitch / 2, baseY + 0.06, 0]}
        />
      ))}
      <mesh position={[0, baseY, 0]} castShadow>
        <cylinderGeometry args={[radius * 1.02, radius * 1.02, 0.1, 32]} />
        <meshStandardMaterial color="#25282b" roughness={0.7} />
      </mesh>
      <mesh position={[0, bodyY, 0]} castShadow>
        <cylinderGeometry args={[radius, radius, height, 40]} />
        <meshStandardMaterial color="#244c68" roughness={0.4} metalness={0.12} />
      </mesh>
      <mesh position={[0, baseY + height + 0.008, 0]}>
        <cylinderGeometry args={[radius * 0.92, radius * 0.92, 0.018, 40]} />
        <meshStandardMaterial color="#b9c0c5" metalness={0.78} roughness={0.32} />
      </mesh>
      {[0, Math.PI / 2].map((rotation) => (
        <mesh
          key={rotation}
          position={[0, baseY + height + 0.02, 0]}
          rotation={[0, rotation, 0]}
        >
          <boxGeometry args={[radius * 1.25, 0.008, 0.018]} />
          <meshStandardMaterial color="#70777c" metalness={0.6} roughness={0.45} />
        </mesh>
      ))}
      {/* 电解电容负极条纹：在模型与目录说明中保持一致。 */}
      <mesh position={[radius * 0.55, bodyY, radius * 0.84]} rotation={[0, 0.58, 0]}>
        <planeGeometry args={[radius * 0.38, height * 0.9]} />
        <meshStandardMaterial color="#d8dde0" roughness={0.55} side={DoubleSide} />
      </mesh>
      <LabelPlane
        text={'−\n−\n−'}
        position={[radius * 0.57, bodyY, radius * 0.9]}
        width={radius * 0.26}
        height={height * 0.7}
        color="#4b545b"
        rotationY={0.58}
      />
      <LabelPlane
        text={`${label}\n${voltageLabel}`}
        position={[-radius * 0.14, bodyY, radius + 0.008]}
        width={radius * 1.25}
        height={height * 0.46}
        color="#f1f4f5"
      />
    </group>
  );
}

export function PassiveComponentModel({ id }: { id: string }) {
  const spec = PASSIVE_SPECS[id];
  if (!spec) return null;
  if (spec.kind === 'resistor') return <ResistorModel spec={spec} />;
  if (spec.kind === 'ceramic-capacitor') return <CeramicCapacitorModel spec={spec} />;
  return <ElectrolyticCapacitorModel spec={spec} />;
}

function createBreadboardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 1200;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#f7f5ee';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#73716b';
  context.font = '600 18px Arial, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';

  const letters = 'ABCDE FGHIJ';
  letters.split('').forEach((letter, index) => {
    if (letter === ' ') return;
    const x = 186 + index * 38;
    context.fillText(letter, x, 92);
    context.fillText(letter, x, 1108);
  });
  for (let row = 0; row < 63; row += 1) {
    if (row % 5 !== 0 && row !== 62) continue;
    const y = 135 + row * (930 / 62);
    context.fillText(String(row + 1), 104, y);
    context.fillText(String(row + 1), 696, y);
  }
  context.font = '700 26px Arial, sans-serif';
  context.fillStyle = '#c95852';
  [50, 750].forEach((x) => context.fillText('+', x, 68));
  context.fillStyle = '#527da9';
  [82, 718].forEach((x) => context.fillText('−', x, 68));

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** MB-102 结构：630 个元件孔 + 4 条各 50 孔的电源轨。 */
export function BreadboardModel() {
  const texture = useMemo(() => createBreadboardTexture(), []);
  useEffect(() => () => texture.dispose(), [texture]);

  const holes = useMemo(() => {
    const points: Point3[] = [];
    const terminalColumns = [-1.2, -0.98, -0.76, -0.54, -0.32, 0.32, 0.54, 0.76, 0.98, 1.2];
    for (let row = 0; row < 63; row += 1) {
      const z = -2.55 + row * (5.1 / 62);
      terminalColumns.forEach((x) => points.push([x, 0.211, z]));
    }
    for (let row = 0; row < 50; row += 1) {
      const z = -2.55 + row * (5.1 / 49);
      [-1.72, -1.5, 1.5, 1.72].forEach((x) => points.push([x, 0.211, z]));
    }
    return points;
  }, []);

  return (
    <group>
      <RoundedBox args={[4, 0.4, 6]} radius={0.1} smoothness={4} receiveShadow castShadow>
        <meshPhysicalMaterial color="#f8f7f2" roughness={0.72} metalness={0.02} clearcoat={0.15} />
      </RoundedBox>
      <mesh position={[0, 0.205, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.94, 5.94]} />
        <meshStandardMaterial map={texture} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.215, 0]}>
        <boxGeometry args={[0.18, 0.025, 5.55]} />
        <meshStandardMaterial color="#d5d3cc" roughness={0.85} />
      </mesh>
      {[
        { x: -1.61, color: '#c95852' },
        { x: -1.39, color: '#527da9' },
        { x: 1.39, color: '#c95852' },
        { x: 1.61, color: '#527da9' },
      ].map(({ x, color }) => (
        <mesh key={x} position={[x, 0.218, 0]}>
          <boxGeometry args={[0.018, 0.008, 5.55]} />
          <meshStandardMaterial color={color} roughness={0.7} />
        </mesh>
      ))}
      <Instances limit={830} range={830} castShadow={false} receiveShadow={false}>
        <boxGeometry args={[0.062, 0.018, 0.062]} />
        <meshStandardMaterial color="#303235" roughness={0.9} />
        {holes.map((position, index) => (
          <Instance key={index} position={position} />
        ))}
      </Instances>
    </group>
  );
}
