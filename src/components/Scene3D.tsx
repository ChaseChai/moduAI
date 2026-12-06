import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, Preload, useGLTF, Line, Html } from '@react-three/drei';
import { useStore } from '../store/useStore';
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
  return (
    <group position={[0, -0.5, 0]}>
      <mesh receiveShadow castShadow>
        <boxGeometry args={[4, 0.4, 6]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.7} metalness={0.1} />
      </mesh>
      <mesh position={[-1.6, 0.21, 0]}>
        <boxGeometry args={[0.05, 0.02, 5.8]} />
        <meshStandardMaterial color="#cc1111" />
      </mesh>
      <mesh position={[-1.3, 0.21, 0]}>
        <boxGeometry args={[0.05, 0.02, 5.8]} />
        <meshStandardMaterial color="#1111cc" />
      </mesh>
      {Array.from({ length: 4 }).map((_, i) => (
        <group key={"col-"+i} position={[-0.8 + i * 0.5, 0, 0]}>
          {Array.from({ length: 15 }).map((_, j) => (
             <group key={"pin-"+j} position={[0, 0.12, -1.2 + j * 0.8]}>
               <mesh castShadow receiveShadow>
                 <cylinderGeometry args={[0.03, 0.03, 0.2, 8]} />
                 <meshStandardMaterial color="#333333" metalness={0.8} roughness={0.2} />
               </mesh>
             </group>
          ))}
        </group>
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

/** 光影方块兜底模型，外观随虚拟设备状态联动 */
const BlockModel = ({ id }: { id: string }) => {
  const device = useStore((s) => s.deviceStates[id]);
  const baseColor = HARDWARE_CATALOG[id]?.color ?? '#444444';
  const isOn = Boolean(device?.on);
  const glowColor = id === 'neopixel' ? '#ec4899' : '#60a5fa';
  const angle = device?.angle ?? 0;
  const pulseRef = useRef<Group>(null);

  // 蜂鸣器/继电器吸合时的脉冲动效
  useFrame(({ clock }) => {
    if (pulseRef.current) {
      const s = isOn && (id === 'buzzer' || id === 'relay') ? 1 + Math.sin(clock.elapsedTime * 10) * 0.05 : 1;
      pulseRef.current.scale.setScalar(s);
    }
  });

  return (
    <group ref={pulseRef}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.3, 2]} />
        <meshPhysicalMaterial
          color={baseColor}
          roughness={0.5}
          metalness={0.5}
          clearcoat={1}
          emissive={isOn ? glowColor : '#000000'}
          emissiveIntensity={isOn ? 0.7 : 0}
        />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[0.8, 0.1, 0.8]} />
        <meshStandardMaterial
          color={isOn ? glowColor : '#111'}
          roughness={0.9}
          emissive={isOn ? glowColor : '#000000'}
          emissiveIntensity={isOn ? 0.9 : 0}
        />
      </mesh>

      {/* 舵机摆臂：随角度状态旋转 */}
      {id === 'sg90' && (
        <group position={[0, 0.3, 0]} rotation={[0, -(angle / 180) * Math.PI, 0]}>
          <mesh position={[0.45, 0, 0]} castShadow>
            <boxGeometry args={[1, 0.06, 0.16]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
        </group>
      )}

      <mesh position={[0, 0.16, 0.8]} rotation={[-Math.PI/2, 0, 0]}>
        <planeGeometry args={[1, 0.2]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.5} />
      </mesh>
    </group>
  );
};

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
        <ModelErrorBoundary fallback={<BlockModel id={id} />}>
          <Suspense fallback={null}>
            <GLBModel id={id} />
          </Suspense>
        </ModelErrorBoundary>
      ) : (
        <BlockModel id={id} />
      )}
      {/* 模组名牌 + 实时状态，落位后淡入 */}
      <Html position={[0, 1.2, 0]} center distanceFactor={12} style={{ pointerEvents: 'none' }}>
        <div ref={labelRef} className="flex flex-col items-center gap-0.5 whitespace-nowrap select-none opacity-0">
          <span className="px-2 py-0.5 rounded-md border border-line bg-white/85 text-[11px] font-medium text-ink shadow-sm backdrop-blur-sm">
            {HARDWARE_CATALOG[id]?.name}
          </span>
          <span className={`text-[10px] ${device?.on ? 'text-[#2563eb]' : 'text-sub'}`}>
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
        <ContactShadows position={[0, -1.72, 0]} opacity={0.28} scale={18} blur={2.8} far={8} color="#78716c" />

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
              const to = positions['esp32'] ?? ([0, 1, 0] as Point3);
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
          target={[0, 0, 0]}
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
