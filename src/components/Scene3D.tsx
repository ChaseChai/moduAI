import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Float, Preload, useGLTF, Line, Html } from '@react-three/drei';
import { useStore } from '../store/useStore';
import { HARDWARE_CATALOG } from '../data/catalog';
import { getModelAsset } from '../data/modelRegistry';
import { allocatePins } from '../utils/pinAllocator';
import { assemblyTotalSteps, layoutModules, orderedModules } from '../utils/assembly';
import { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import type { Group } from 'three';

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

/** 带入场动画的模组：visible 变为 true 时从上方落位 */
const NodeModule = ({
  id,
  position,
  visible,
}: {
  id: string;
  position: [number, number, number];
  visible: boolean;
}) => {
  const groupRef = useRef<Group>(null);
  const progress = useRef(0);
  const device = useStore((s) => s.deviceStates[id]);
  const hasAsset = Boolean(getModelAsset(id));

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    progress.current = visible ? Math.min(1, progress.current + delta * 1.4) : 0;
    const p = progress.current;
    const ease = 1 - Math.pow(1 - p, 3);
    g.position.set(position[0], position[1] + (1 - ease) * 6, position[2]);
    g.scale.setScalar(Math.max(0.001, ease));
  });

  return (
    <group ref={groupRef}>
      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
        <group>
          {hasAsset ? (
            <ModelErrorBoundary fallback={<BlockModel id={id} />}>
              <Suspense fallback={null}>
                <GLBModel id={id} />
              </Suspense>
            </ModelErrorBoundary>
          ) : (
            <BlockModel id={id} />
          )}
          {/* 模组名牌 + 实时状态 */}
          <Html position={[0, 1.2, 0]} center distanceFactor={12} style={{ pointerEvents: 'none' }}>
            <div className="flex flex-col items-center gap-0.5 whitespace-nowrap select-none">
              <span className="px-2 py-0.5 rounded-md border border-line bg-white/85 text-[11px] font-medium text-ink shadow-sm backdrop-blur-sm">
                {HARDWARE_CATALOG[id]?.name}
              </span>
              <span className={`text-[10px] ${device?.on ? 'text-[#2563eb]' : 'text-sub'}`}>
                {deviceStatusText(id, device)}
              </span>
            </div>
          </Html>
        </group>
      </Float>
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

  const ordered = useMemo(() => orderedModules(selectedModuleIds), [selectedModuleIds]);
  const positions = useMemo(() => layoutModules(selectedModuleIds), [selectedModuleIds]);
  const wiring = useMemo(() => allocatePins(selectedModuleIds).wiring, [selectedModuleIds]);
  const totalSteps = assemblyTotalSteps(selectedModuleIds);

  // 组装播放驱动：每 1.2 秒推进一步
  useEffect(() => {
    if (!isAssembling) return;
    if (assemblyStep >= totalSteps) {
      setAssembling(false);
      return;
    }
    const timer = setTimeout(() => setAssemblyStep(assemblyStep + 1), 1200);
    return () => clearTimeout(timer);
  }, [isAssembling, assemblyStep, totalSteps, setAssemblyStep, setAssembling]);

  const wiresVisible = !isAssembling || assemblyStep > ordered.length;

  return (
    <div className="absolute inset-0 z-0">
      <Canvas shadows camera={{ position: [6, 6, 6], fov: 45 }}>
        <color attach="background" args={["#f0ede4"]} />
        <fog attach="fog" args={["#f0ede4", 10, 30]} />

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

            {/* 自动接线可视化：外设 → 主控 */}
            {wiresVisible && wiring.map((w) => {
              const moduleId = w.from.split('.')[0];
              const from = positions[moduleId];
              const to = positions['esp32'] ?? [0, 1, 0];
              if (!from) return null;
              return (
                <Line
                  key={`${w.from}-${w.to}`}
                  points={[from, to]}
                  color="#60a5fa"
                  lineWidth={1.5}
                  transparent
                  opacity={0.55}
                  dashed
                  dashSize={0.25}
                  gapSize={0.15}
                />
              );
            })}
          </group>
          <Preload all />
        </Suspense>

        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          maxPolarAngle={Math.PI / 2 - 0.1}
          minDistance={3}
          maxDistance={15}
          autoRotate={!isAssembling}
          autoRotateSpeed={0.5}
        />
      </Canvas>
    </div>
  );
};
