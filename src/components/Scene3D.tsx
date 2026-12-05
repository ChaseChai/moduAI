import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, Float, Preload, useGLTF } from '@react-three/drei';
import { useStore } from '../store/useStore';
import { HARDWARE_CATALOG } from '../data/catalog';
import { getModelAsset } from '../data/modelRegistry';
import { Component, Suspense, useMemo } from 'react';
import type { ReactNode } from 'react';

const Breadboard = () => {
  return (
    <group position={[0, -0.5, 0]}>
      {/* Base board */}
      <mesh receiveShadow castShadow>
        <boxGeometry args={[4, 0.4, 6]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.7} metalness={0.1} />
      </mesh>

      {/* Decorative details - Rails */}
      <mesh position={[-1.6, 0.21, 0]}>
        <boxGeometry args={[0.05, 0.02, 5.8]} />
        <meshStandardMaterial color="#cc1111" />
      </mesh>
      <mesh position={[-1.3, 0.21, 0]}>
        <boxGeometry args={[0.05, 0.02, 5.8]} />
        <meshStandardMaterial color="#1111cc" />
      </mesh>

      {/* Pins Pattern */}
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

/** 光影方块兜底：未收录 3D 资产或加载失败时使用 */
const BlockModel = ({ id }: { id: string }) => {
  const color = HARDWARE_CATALOG[id]?.color ?? "#444444";
  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.3, 2]} />
        <meshPhysicalMaterial color={color} roughness={0.5} metalness={0.5} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[0.8, 0.1, 0.8]} />
        <meshStandardMaterial color="#111" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.16, 0.8]} rotation={[-Math.PI/2, 0, 0]}>
        <planeGeometry args={[1, 0.2]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.5} />
      </mesh>
    </group>
  );
};

/** 成品 GLB 模型（来自 modelRegistry 登记的资产库） */
const GLBModel = ({ id }: { id: string }) => {
  const asset = getModelAsset(id);
  const gltf = useGLTF(asset!.file);
  const scene = useMemo(() => gltf.scene.clone(), [gltf]);
  return <primitive object={scene} scale={asset!.scale ?? 1} rotation={[0, asset!.rotationY ?? 0, 0]} />;
};

/** 模型加载失败时自动回退为光影方块 */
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

const NodeModule = ({ id, position }: { id: string; position: [number, number, number] }) => {
  const hasAsset = Boolean(getModelAsset(id));
  return (
    <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
      <group position={position}>
        {hasAsset ? (
          <ModelErrorBoundary fallback={<BlockModel id={id} />}>
            <Suspense fallback={null}>
              <GLBModel id={id} />
            </Suspense>
          </ModelErrorBoundary>
        ) : (
          <BlockModel id={id} />
        )}
      </group>
    </Float>
  );
};

export const Scene3D = () => {
  const { selectedModuleIds } = useStore();

  // 自动布局：主控居中，外设环绕——用户无需任何拖拽操作
  const mcuIds = selectedModuleIds.filter((id) => HARDWARE_CATALOG[id]?.type === 'mcu');
  const peripheralIds = selectedModuleIds.filter((id) => HARDWARE_CATALOG[id]?.type !== 'mcu');

  return (
    <div className="absolute inset-0 z-0">
      <Canvas shadows camera={{ position: [5, 5, 5], fov: 45 }}>
        <color attach="background" args={["#000000"]} />
        <fog attach="fog" args={["#000000", 10, 30]} />

        {/* Studio Lighting Setup */}
        <ambientLight intensity={0.5} />
        <spotLight
          position={[10, 10, 5]}
          intensity={200}
          angle={0.5}
          penumbra={1}
          castShadow
          shadow-mapSize={[2048, 2048]}
        />
        <pointLight position={[-10, -10, -10]} intensity={20} color="#4f46e5" />
        <pointLight position={[10, 0, -10]} intensity={20} color="#ec4899" />

        <Environment preset="night" blur={0.8} />

        <Suspense fallback={null}>
          <group position={[0, -1, 0]}>
            <Breadboard />

            {mcuIds.map((id) => (
              <NodeModule key={id} id={id} position={[0, 1, 0]} />
            ))}

            {peripheralIds.map((id, index) => {
              const radius = 3.5;
              const angle = (index / Math.max(1, peripheralIds.length)) * Math.PI * 2;
              return (
                <NodeModule
                  key={id}
                  id={id}
                  position={[Math.cos(angle) * radius, 1 + Math.sin(index) * 0.5, Math.sin(angle) * radius]}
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
          autoRotate
          autoRotateSpeed={0.5}
        />
      </Canvas>
    </div>
  );
};
