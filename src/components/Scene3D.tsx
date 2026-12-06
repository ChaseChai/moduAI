import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, Preload, useGLTF, Line, Html, RoundedBox } from '@react-three/drei';
import { useStore } from '../store/useStore';
import { HardwareModuleModel } from './HardwareModuleModel';
import { HARDWARE_CATALOG } from '../data/catalog';
import { getModelAsset } from '../data/modelRegistry';
import { allocatePins } from '../utils/pinAllocator';
import { assemblyTotalSteps, layoutModules, orderedModules } from '../utils/assembly';
import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';
import type { Group } from 'three';
import type { Line2 } from 'three-stdlib';

const Breadboard = () => {
  const holes = useMemo(() => {
    const points: Point3[] = [];
    for (let row = 0; row < 20; row += 1) {
      const z = -2.5 + row * 0.26;
      [-1.22, -0.98, -0.74, -0.5, -0.26, 0.26, 0.5, 0.74, 0.98, 1.22].forEach((x) => {
        points.push([x, 0.207, z]);
      });
      [-1.67, 1.67].forEach((x) => points.push([x, 0.207, z]));
    }
    return points;
  }, []);

  return (
    <group position={[0, -0.5, 0]}>
      <RoundedBox args={[4, 0.4, 6]} radius={0.1} smoothness={4} receiveShadow castShadow>
        <meshPhysicalMaterial color="#f8f7f2" roughness={0.72} metalness={0.02} clearcoat={0.15} />
      </RoundedBox>
      <mesh position={[0, 0.205, 0]}>
        <boxGeometry args={[0.18, 0.018, 5.5]} />
        <meshStandardMaterial color="#deddd7" roughness={0.8} />
      </mesh>
      {[
        { x: -1.82, color: '#d66a64' },
        { x: -1.52, color: '#6a8fbd' },
        { x: 1.52, color: '#d66a64' },
        { x: 1.82, color: '#6a8fbd' },
      ].map(({ x, color }) => (
        <mesh key={x} position={[x, 0.208, 0]}>
          <boxGeometry args={[0.025, 0.012, 5.55]} />
          <meshStandardMaterial color={color} roughness={0.7} />
        </mesh>
      ))}
      {holes.map((position, index) => (
        <mesh key={index} position={position}>
          <boxGeometry args={[0.085, 0.015, 0.085]} />
          <meshStandardMaterial color="#343638" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
};

/** 模组运行状态的一句话描述（浮层标签用） */
function deviceStatusText(id: string, state?: { on?: boolean; angle?: number }): string {
  const type = HARDWARE_CATALOG[id]?.type;
  if (id === 'sg90') return `角度 ${state?.angle ?? 0}°`;
  if (type === 'actuator' || type === 'module' || type === 'display') {
    return state?.on ? '● 运行中' : '○ 待机';
  }
  if (type === 'mcu') return '● 在线';
  return HARDWARE_CATALOG[id]?.description ?? '';
}

const GLBModel = ({ id }: { id: string }) => {
  const asset = getModelAsset(id);
  const gltf = useGLTF(asset!.file);
  const scene = useMemo(() => gltf.scene.clone(), [gltf]);
  return <primitive object={scene} scale={asset!.scale ?? 1} rotation={[0, asset!.rotationY ?? 0, 0]} />;
};

class ModelErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('[ModuAI] 3D 模型加载失败，回退为方块：', error);
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

type Point3 = [number, number, number];

const CABLE_COLORS = ['#3b82f6', '#0ea5e9', '#6366f1', '#14b8a6'];

/** 从模组端口到主控的弧线段线缆，逐段生长而非瞬间出现。 */
const SignalCable = ({ from, to, index }: { from: Point3; to: Point3; index: number }) => {
  const lineRef = useRef<Line2>(null);
  const elapsed = useRef(0);
  const color = CABLE_COLORS[index % CABLE_COLORS.length];

  const { points, start, end } = useMemo(() => {
    const source = new Vector3(...from);
    const target = new Vector3(...to);
    const flatDirection = target.clone().sub(source).setY(0).normalize();
    const startPort = source.clone().addScaledVector(flatDirection, 0.55);
    const endPort = target.clone().addScaledVector(flatDirection, -0.55);
    startPort.y += 0.18;
    endPort.y += 0.18;

    const midpoint = startPort.clone().lerp(endPort, 0.5);
    const perpendicular = new Vector3(-flatDirection.z, 0, flatDirection.x);
    midpoint.addScaledVector(perpendicular, (index % 2 === 0 ? 1 : -1) * (0.2 + index * 0.08));
    midpoint.y += 0.65 + Math.min(source.distanceTo(target) * 0.08, 0.4);

    const curve = new CatmullRomCurve3([startPort, midpoint, endPort]);
    return {
      points: curve.getPoints(48).map((point) => point.toArray() as Point3),
      start: startPort.toArray() as Point3,
      end: endPort.toArray() as Point3,
    };
  }, [from, to, index]);

  useEffect(() => {
    elapsed.current = 0;
    if (lineRef.current) lineRef.current.geometry.instanceCount = 0;
  }, [points]);

  useFrame((_, delta) => {
    const line = lineRef.current;
    if (!line) return;
    elapsed.current += Math.min(delta, 0.05);
    const progress = MathUtils.clamp((elapsed.current - index * 0.14) / 0.85, 0, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    line.geometry.instanceCount = Math.floor((points.length - 1) * eased);
    line.material.opacity = eased * 0.85;
    line.material.dashOffset -= delta * 0.35;
  });

  return (
    <group>
      <Line
        ref={lineRef}
        points={points}
        color={color}
        lineWidth={2}
        transparent
        opacity={0}
        depthWrite={false}
        dashed
        dashSize={0.2}
        gapSize={0.12}
      />
      {[start, end].map((point, endpointIndex) => (
        <mesh key={endpointIndex} position={point} renderOrder={2}>
          <sphereGeometry args={[0.065, 16, 16]} />
          <meshStandardMaterial color={color} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
};

/** 短距离缓动落位，带轻微回弹；落位后保持完全稳定。 */
const NodeModule = ({
  id,
  position,
  visible,
}: {
  id: string;
  position: Point3;
  visible: boolean;
}) => {
  const groupRef = useRef<Group>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const device = useStore((s) => s.deviceStates[id]);
  const hasAsset = Boolean(getModelAsset(id));

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;
    progress.current = visible ? Math.min(1, progress.current + Math.min(delta, 0.05) / 0.85) : 0;
    const p = progress.current;
    const moveEase = 1 - Math.pow(1 - p, 3);
    const backEase = 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2);

    group.position.set(
      MathUtils.lerp(position[0] * 1.16, position[0], moveEase),
      position[1] + (1 - backEase) * 2.4,
      MathUtils.lerp(position[2] * 1.16, position[2], moveEase),
    );
    group.scale.setScalar(Math.max(0.001, backEase));
    if (labelRef.current) {
      labelRef.current.style.opacity = String(MathUtils.clamp((p - 0.45) * 2.5, 0, 1));
    }
  });

  return (
    <group
      ref={groupRef}
      position={[position[0] * 1.16, position[1] + 2.4, position[2] * 1.16]}
      scale={0.001}
    >
      {hasAsset ? (
        <ModelErrorBoundary fallback={<HardwareModuleModel id={id} />}>
          <Suspense fallback={null}>
            <GLBModel id={id} />
          </Suspense>
        </ModelErrorBoundary>
      ) : (
        <HardwareModuleModel id={id} />
      )}
      {/* 模组名牌 + 实时状态，落位后淡入 */}
      <Html position={[0, 1.2, 0]} center distanceFactor={12} style={{ pointerEvents: 'none' }}>
        <div ref={labelRef} className="flex flex-col items-center gap-1 whitespace-nowrap select-none opacity-0">
          <span className="flex items-center gap-1.5 rounded-full border border-line bg-white/90 px-2.5 py-1 text-[11px] font-medium text-ink shadow-[0_3px_12px_rgba(28,25,23,0.08)] backdrop-blur-sm">
            <span className={`h-1.5 w-1.5 rounded-full ${device?.on || id === 'esp32' ? 'bg-[#60a5fa]' : 'bg-[#c4bdae]'}`} />
            {HARDWARE_CATALOG[id]?.name}
          </span>
          <span className={`rounded-full bg-paper/80 px-1.5 py-0.5 text-[9px] ${device?.on ? 'text-[#2563eb]' : 'text-sub'}`}>
            {deviceStatusText(id, device)}
          </span>
        </div>
      </Html>
    </group>
  );
};

export const Scene3D = () => {
  const {
    selectedModuleIds,
    isAssembling,
    assemblyStep,
    setAssemblyStep,
    setAssembling,
  } = useStore();
  const [isGrabbing, setIsGrabbing] = useState(false);

  const ordered = useMemo(() => orderedModules(selectedModuleIds), [selectedModuleIds]);
  const positions = useMemo(() => layoutModules(selectedModuleIds), [selectedModuleIds]);
  const wiring = useMemo(() => allocatePins(selectedModuleIds).wiring, [selectedModuleIds]);
  const totalSteps = assemblyTotalSteps(selectedModuleIds);

  // 模组落位后短暂停顿；最后的接线步骤预留完整生长动画时间。
  useEffect(() => {
    if (!isAssembling) return;
    if (assemblyStep >= totalSteps) {
      setAssembling(false);
      return;
    }
    const isWiringStep = assemblyStep === ordered.length;
    const delay = isWiringStep ? 1300 + wiring.length * 140 : 950;
    const timer = setTimeout(() => setAssemblyStep(assemblyStep + 1), delay);
    return () => clearTimeout(timer);
  }, [isAssembling, assemblyStep, totalSteps, ordered.length, wiring.length, setAssemblyStep, setAssembling]);

  const wiresVisible = !isAssembling || assemblyStep > ordered.length;

  return (
    <div className="absolute inset-0 z-0" style={{ cursor: isGrabbing ? 'grabbing' : 'grab' }}>
      <Canvas shadows dpr={[1, 1.75]} camera={{ position: [7, 7, 8], fov: 42 }}>
        <color attach="background" args={["#f0ede4"]} />
        <fog attach="fog" args={["#f0ede4", 12, 32]} />

        <ambientLight intensity={0.8} />
        <spotLight
          position={[10, 10, 5]}
          intensity={200}
          angle={0.5}
          penumbra={1}
          castShadow
          shadow-mapSize={[2048, 2048]}
        />
        <pointLight position={[-10, -10, -10]} intensity={12} color="#60a5fa" />
        <pointLight position={[10, 0, -10]} intensity={8} color="#f5d90a" />

        <Environment preset="city" blur={0.8} />
        <ContactShadows position={[0, -1.32, 0]} opacity={0.25} scale={18} blur={2.8} far={5} color="#78716c" />

        <Suspense fallback={null}>
          <group position={[0, -1, 0]}>
            <Breadboard />

            {ordered.map((id, index) => (
              <NodeModule
                key={id}
                id={id}
                position={positions[id]}
                visible={!isAssembling || assemblyStep > index}
              />
            ))}

            {/* 外设端口沿弧线连接主控，线缆依次生长。 */}
            {wiresVisible && wiring.map((wire, index) => {
              const moduleId = wire.from.split('.')[0];
              const from = positions[moduleId];
              const to = positions['esp32'] ?? ([0, -0.25, 0] as Point3);
              if (!from) return null;
              return (
                <SignalCable
                  key={`${wire.from}-${wire.to}`}
                  from={from}
                  to={to}
                  index={index}
                />
              );
            })}
          </group>
          <Preload all />
        </Suspense>

        <OrbitControls
          makeDefault
          target={[0, -0.65, 0]}
          enableDamping
          dampingFactor={0.075}
          rotateSpeed={0.7}
          panSpeed={0.65}
          zoomSpeed={0.8}
          zoomToCursor
          screenSpacePanning
          minPolarAngle={0.15}
          maxPolarAngle={Math.PI / 2 - 0.12}
          minDistance={5}
          maxDistance={18}
          onStart={() => setIsGrabbing(true)}
          onEnd={() => setIsGrabbing(false)}
        />
      </Canvas>
    </div>
  );
};
