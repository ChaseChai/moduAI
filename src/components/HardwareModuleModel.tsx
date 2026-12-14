import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { ReactNode } from 'react';
import type { Group } from 'three';
import { HARDWARE_CATALOG } from '../data/catalog';
import { useStore } from '../store/useStore';
import { PassiveComponentModel } from './PassiveComponentModel';

type Point3 = [number, number, number];

const COLORS = {
  bluePcb: '#2878b5',
  darkPcb: '#252a30',
  greenPcb: '#4f8b73',
  black: '#17191c',
  silver: '#c9ced3',
  gold: '#d6b866',
  white: '#f4f3ed',
};

function MountingHoles({ width, depth }: { width: number; depth: number }) {
  const points: Point3[] = [
    [-width / 2 + 0.13, 0.075, -depth / 2 + 0.13],
    [width / 2 - 0.13, 0.075, -depth / 2 + 0.13],
    [-width / 2 + 0.13, 0.075, depth / 2 - 0.13],
    [width / 2 - 0.13, 0.075, depth / 2 - 0.13],
  ];
  return points.map((position, index) => (
    <mesh key={index} position={position} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.06, 0.022, 8, 20]} />
      <meshStandardMaterial color="#c8b58a" metalness={0.75} roughness={0.3} />
    </mesh>
  ));
}

function PinRow({
  position,
  count = 6,
  spacing = 0.18,
  axis = 'z',
}: {
  position: Point3;
  count?: number;
  spacing?: number;
  axis?: 'x' | 'z';
}) {
  return (
    <group position={position}>
      {Array.from({ length: count }).map((_, index) => {
        const offset = (index - (count - 1) / 2) * spacing;
        return (
          <group key={index} position={axis === 'x' ? [offset, 0, 0] : [0, 0, offset]}>
            <mesh castShadow>
              <boxGeometry args={[0.13, 0.12, 0.13]} />
              <meshStandardMaterial color={COLORS.black} roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.1, 0]} castShadow>
              <boxGeometry args={[0.035, 0.12, 0.035]} />
              <meshStandardMaterial color={COLORS.gold} metalness={0.8} roughness={0.25} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Board({
  width,
  depth,
  color = COLORS.bluePcb,
  children,
}: {
  width: number;
  depth: number;
  color?: string;
  children?: ReactNode;
}) {
  return (
    <group>
      <RoundedBox args={[width, 0.12, depth]} radius={0.055} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.55} metalness={0.12} />
      </RoundedBox>
      <MountingHoles width={width} depth={depth} />
      {children}
    </group>
  );
}

function StatusLed({ position, on = true }: { position: Point3; on?: boolean }) {
  return (
    <mesh position={position}>
      <sphereGeometry args={[0.045, 12, 12]} />
      <meshStandardMaterial
        color={on ? '#8fd3ff' : '#64748b'}
        emissive={on ? '#3b82f6' : '#000000'}
        emissiveIntensity={on ? 1.2 : 0}
      />
    </mesh>
  );
}

function Chip({ position = [0, 0.13, 0], size = [0.68, 0.12, 0.52] }: { position?: Point3; size?: Point3 }) {
  return (
    <RoundedBox args={size} radius={0.025} smoothness={2} position={position} castShadow>
      <meshStandardMaterial color={COLORS.black} roughness={0.65} />
    </RoundedBox>
  );
}

function Esp32Model() {
  return (
    <Board width={1.55} depth={2.25} color={COLORS.darkPcb}>
      <PinRow position={[-0.64, 0.08, 0]} count={10} spacing={0.18} />
      <PinRow position={[0.64, 0.08, 0]} count={10} spacing={0.18} />
      <RoundedBox args={[1.08, 0.24, 1.04]} radius={0.06} smoothness={3} position={[0, 0.2, -0.35]} castShadow>
        <meshStandardMaterial color={COLORS.silver} metalness={0.72} roughness={0.32} />
      </RoundedBox>
      <Chip position={[0, 0.14, 0.55]} size={[0.58, 0.12, 0.42]} />
      <RoundedBox args={[0.5, 0.2, 0.3]} radius={0.035} smoothness={2} position={[0, 0.15, 1.08]} castShadow>
        <meshStandardMaterial color="#aeb5bb" metalness={0.85} roughness={0.25} />
      </RoundedBox>
      <StatusLed position={[0.4, 0.15, 0.76]} />
    </Board>
  );
}

function PirModel() {
  return (
    <Board width={1.55} depth={1.75} color={COLORS.greenPcb}>
      <PinRow position={[-0.55, 0.08, 0]} count={3} />
      <mesh position={[0.18, 0.15, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.5, 0.12, 32]} />
        <meshStandardMaterial color="#dedfd9" roughness={0.65} />
      </mesh>
      <mesh position={[0.18, 0.2, 0]} castShadow>
        <sphereGeometry args={[0.47, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color={COLORS.white} roughness={0.5} clearcoat={0.25} />
      </mesh>
      <Chip position={[0.25, 0.12, 0.63]} size={[0.46, 0.09, 0.18]} />
      <StatusLed position={[0.53, 0.13, 0.67]} />
    </Board>
  );
}

function BuzzerModel({ on }: { on: boolean }) {
  return (
    <Board width={1.4} depth={1.65}>
      <PinRow position={[-0.5, 0.08, 0]} count={3} />
      <mesh position={[0.18, 0.31, 0]} castShadow>
        <cylinderGeometry args={[0.43, 0.43, 0.48, 32]} />
        <meshStandardMaterial color={COLORS.black} roughness={0.5} />
      </mesh>
      <mesh position={[0.18, 0.555, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.012, 20]} />
        <meshStandardMaterial color="#050505" />
      </mesh>
      <StatusLed position={[0.42, 0.13, 0.62]} on={on} />
    </Board>
  );
}

function ServoModel({ angle }: { angle: number }) {
  return (
    <group>
      <RoundedBox args={[1.3, 0.68, 1.55]} radius={0.1} smoothness={4} position={[0, 0.34, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#367cb5" roughness={0.42} />
      </RoundedBox>
      <RoundedBox args={[1.38, 0.12, 1.62]} radius={0.06} smoothness={3} position={[0, 0.66, 0]} castShadow>
        <meshStandardMaterial color="#2c6b9c" roughness={0.45} />
      </RoundedBox>
      <group position={[0, 0.79, 0]} rotation={[0, -(angle / 180) * Math.PI, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.18, 24]} />
          <meshStandardMaterial color={COLORS.white} roughness={0.5} />
        </mesh>
        <RoundedBox args={[1.1, 0.07, 0.18]} radius={0.05} smoothness={3} position={[0.4, 0.11, 0]} castShadow>
          <meshStandardMaterial color={COLORS.white} roughness={0.5} />
        </RoundedBox>
      </group>
    </group>
  );
}

function OledModel({ on }: { on: boolean }) {
  return (
    <Board width={1.65} depth={1.85}>
      <PinRow position={[0, 0.08, -0.72]} count={4} axis="x" />
      <RoundedBox args={[1.38, 0.09, 1.25]} radius={0.035} smoothness={2} position={[0, 0.13, 0.08]} castShadow>
        <meshStandardMaterial color="#111418" roughness={0.35} />
      </RoundedBox>
      {[0.42, 0.22, 0.02, -0.18].map((z, index) => (
        <mesh key={index} position={[-0.12 + index * 0.05, 0.185, z]}>
          <boxGeometry args={[0.78 - index * 0.1, 0.012, 0.045]} />
          <meshStandardMaterial
            color={on ? '#d8f3ff' : '#45515b'}
            emissive={on ? '#60a5fa' : '#000000'}
            emissiveIntensity={on ? 0.7 : 0}
          />
        </mesh>
      ))}
    </Board>
  );
}

function UltrasonicModel() {
  return (
    <Board width={1.85} depth={1.25}>
      <PinRow position={[0, 0.08, -0.43]} count={4} axis="x" />
      {[-0.43, 0.43].map((x) => (
        <group key={x} position={[x, 0.3, 0.1]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.34, 0.34, 0.42, 28]} />
            <meshStandardMaterial color={COLORS.silver} metalness={0.8} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.215, 0]}>
            <cylinderGeometry args={[0.27, 0.27, 0.015, 28]} />
            <meshStandardMaterial color="#4b5563" metalness={0.45} roughness={0.4} />
          </mesh>
        </group>
      ))}
    </Board>
  );
}

function NeoPixelModel({ on }: { on: boolean }) {
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.63, 0.16, 12, 48]} />
        <meshStandardMaterial color={COLORS.darkPcb} roughness={0.55} />
      </mesh>
      {Array.from({ length: 12 }).map((_, index) => {
        const angle = (index / 12) * Math.PI * 2;
        return (
          <mesh key={index} position={[Math.cos(angle) * 0.63, 0.13, Math.sin(angle) * 0.63]}>
            <boxGeometry args={[0.15, 0.07, 0.15]} />
            <meshStandardMaterial
              color={on ? '#f0abfc' : '#d1d5db'}
              emissive={on ? '#ec4899' : '#000000'}
              emissiveIntensity={on ? 1.2 : 0}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function RelayModel({ on }: { on: boolean }) {
  return (
    <Board width={1.65} depth={1.85}>
      <PinRow position={[-0.58, 0.08, 0]} count={3} />
      <RoundedBox args={[0.92, 0.55, 0.85]} radius={0.05} smoothness={2} position={[0.18, 0.34, 0.28]} castShadow>
        <meshStandardMaterial color="#438bc5" roughness={0.45} />
      </RoundedBox>
      <RoundedBox args={[1.12, 0.28, 0.35]} radius={0.035} smoothness={2} position={[0.1, 0.2, -0.62]} castShadow>
        <meshStandardMaterial color="#3d8b68" roughness={0.55} />
      </RoundedBox>
      <StatusLed position={[0.54, 0.13, 0.7]} on={on} />
    </Board>
  );
}

function DhtModel() {
  return (
    <Board width={1.45} depth={1.7}>
      <PinRow position={[-0.5, 0.08, 0]} count={3} />
      <RoundedBox args={[0.8, 0.55, 1.02]} radius={0.07} smoothness={3} position={[0.2, 0.34, 0]} castShadow>
        <meshStandardMaterial color="#8dbbd4" roughness={0.65} />
      </RoundedBox>
      {[-0.3, -0.15, 0, 0.15, 0.3].map((z) => (
        <mesh key={z} position={[0.2, 0.625, z]}>
          <boxGeometry args={[0.58, 0.015, 0.055]} />
          <meshStandardMaterial color="#426272" />
        </mesh>
      ))}
    </Board>
  );
}

function GenericModel({ id, on }: { id: string; on: boolean }) {
  const type = HARDWARE_CATALOG[id]?.type;
  const boardColor = type === 'actuator' ? '#4387b7' : COLORS.bluePcb;
  return (
    <Board width={1.5} depth={1.75} color={boardColor}>
      <PinRow position={[-0.54, 0.08, 0]} count={4} />
      <Chip position={[0.16, 0.15, 0]} />
      <mesh position={[0.42, 0.14, -0.55]} castShadow>
        <boxGeometry args={[0.2, 0.14, 0.28]} />
        <meshStandardMaterial color={COLORS.silver} metalness={0.75} roughness={0.3} />
      </mesh>
      <StatusLed position={[0.45, 0.14, 0.62]} on={on || type === 'sensor'} />
    </Board>
  );
}

/** 无外部 GLB 时的标准硬件模型：真实结构 + 简洁低多边形细节。 */
export function HardwareModuleModel({ id }: { id: string }) {
  const device = useStore((state) => state.deviceStates[id]);
  const on = Boolean(device?.on);
  const pulseRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!pulseRef.current) return;
    const pulsing = on && (id === 'buzzer' || id === 'relay');
    pulseRef.current.scale.setScalar(pulsing ? 1 + Math.sin(clock.elapsedTime * 8) * 0.025 : 1);
  });

  const model = (() => {
    if (id === 'esp32') return <Esp32Model />;
    if (id === 'pir') return <PirModel />;
    if (id === 'buzzer') return <BuzzerModel on={on} />;
    if (id === 'sg90') return <ServoModel angle={device?.angle ?? 0} />;
    if (id === 'oled' || id === 'lcd1602') return <OledModel on={on} />;
    if (id === 'hc-sr04') return <UltrasonicModel />;
    if (id === 'neopixel') return <NeoPixelModel on={on} />;
    if (id === 'relay') return <RelayModel on={on} />;
    if (id === 'dht11' || id === 'dht22') return <DhtModel />;
    if (HARDWARE_CATALOG[id]?.type === 'passive') return <PassiveComponentModel id={id} />;
    return <GenericModel id={id} on={on} />;
  })();

  return <group ref={pulseRef}>{model}</group>;
}
