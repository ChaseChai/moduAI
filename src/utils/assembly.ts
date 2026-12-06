import { HARDWARE_CATALOG } from '../data/catalog';
import { allocatePins } from './pinAllocator';

/** 组装顺序：主控先落位，外设随后 */
export function orderedModules(moduleIds: string[]): string[] {
  const mcu = moduleIds.filter((id) => HARDWARE_CATALOG[id]?.type === 'mcu');
  const rest = moduleIds.filter((id) => HARDWARE_CATALOG[id]?.type !== 'mcu');
  return [...mcu, ...rest];
}

/** 组装演示的分步说明（每步一句话，说人话） */
export function assemblySteps(moduleIds: string[]): string[] {
  const ordered = orderedModules(moduleIds);
  const wireCount = allocatePins(moduleIds).wiring.length;
  return [
    ...ordered.map((id, i) => {
      const m = HARDWARE_CATALOG[id];
      return `第 ${i + 1} 步：放置 ${m.name}（${m.description}）`;
    }),
    `第 ${ordered.length + 1} 步：自动接线，共 ${wireCount} 条信号线`,
  ];
}

/** 总步骤数 = 模组数 + 接线一步 */
export function assemblyTotalSteps(moduleIds: string[]): number {
  return orderedModules(moduleIds).length + 1;
}

/** 自动布局：主控居中，外设环绕 */
export function layoutModules(moduleIds: string[]): Record<string, [number, number, number]> {
  const positions: Record<string, [number, number, number]> = {};
  const ordered = orderedModules(moduleIds);
  const peripherals = ordered.filter((id) => HARDWARE_CATALOG[id]?.type !== 'mcu');

  for (const id of ordered) {
    if (HARDWARE_CATALOG[id]?.type === 'mcu') {
      positions[id] = [0, -0.25, 0];
    }
  }
  peripherals.forEach((id, index) => {
    // 从正前方开始逆时针排布；所有模组落在同一平面，避免悬浮感。
    const angle = (index / Math.max(1, peripherals.length)) * Math.PI * 2;
    const radius = peripherals.length > 6 ? 4.2 : 3.5;
    positions[id] = [Math.sin(angle) * radius, -0.25, Math.cos(angle) * radius];
  });

  return positions;
}
