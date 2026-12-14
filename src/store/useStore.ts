import { create } from 'zustand';
import { HARDWARE_CATALOG } from '../data/catalog';
import type { HardwareScheme } from '../types';
import type { DeviceState } from '../types/device';
import type { Scheme } from '../types/scheme';

/** 按模组类型生成初始虚拟状态 */
function initialDeviceState(moduleId: string): DeviceState {
  const type = HARDWARE_CATALOG[moduleId]?.type;
  if (type === 'actuator' || type === 'module' || type === 'display') {
    return moduleId === 'sg90' ? { angle: 0 } : { on: false };
  }
  return {};
}

function initialDeviceStates(moduleIds: string[]): Record<string, DeviceState> {
  return Object.fromEntries(moduleIds.map((id) => [id, initialDeviceState(id)]));
}

interface AppState {
  /** 当前工作台上选中的模组 */
  selectedModuleIds: string[];
  /** AI 是否正在解析需求 */
  isAnalyzing: boolean;
  /** AI 最近一次解析的思考过程 */
  analysis: string | null;
  /** 当前方案：保留 when/then 等语义，供重新生成固件使用 */
  currentScheme: Scheme | null;

  /** 组装演示：已完成的步骤数与播放状态 */
  assemblyStep: number;
  isAssembling: boolean;

  /** 虚拟设备运行状态（3D 场景与控制面板共享） */
  deviceStates: Record<string, DeviceState>;
  /** 设备控制日志（自然语言控制的反馈记录） */
  deviceLog: string[];

  toggleModule: (id: string) => void;
  applyScheme: (scheme: HardwareScheme) => void;
  setAnalyzing: (value: boolean) => void;
  clearAnalysis: () => void;

  /** 从第 0 步开始播放组装动画 */
  startAssembly: () => void;
  setAssemblyStep: (step: number) => void;
  setAssembling: (value: boolean) => void;

  setDeviceState: (moduleId: string, patch: DeviceState) => void;
  appendDeviceLog: (line: string) => void;
}

export const useStore = create<AppState>((set) => ({
  selectedModuleIds: [],
  isAnalyzing: false,
  analysis: null,
  currentScheme: null,
  assemblyStep: 0,
  isAssembling: false,
  deviceStates: {},
  deviceLog: [],

  toggleModule: (id) =>
    set((state) => {
      const selected = state.selectedModuleIds.includes(id)
        ? state.selectedModuleIds.filter((m) => m !== id)
        : [...state.selectedModuleIds, id];
      return {
        selectedModuleIds: selected,
        // 手动增删模组后，旧方案规则可能已不适用于新组合。
        currentScheme: null,
        deviceStates: { ...initialDeviceStates(selected), ...state.deviceStates },
      };
    }),

  applyScheme: (scheme) =>
    set({
      selectedModuleIds: scheme.moduleIds,
      analysis: scheme.thoughtProcess,
      currentScheme: scheme.scheme ?? null,
      isAnalyzing: false,
      // 新方案 → 重置设备状态并重播组装动画
      deviceStates: initialDeviceStates(scheme.moduleIds),
      deviceLog: [],
      assemblyStep: 0,
      isAssembling: true,
    }),

  setAnalyzing: (value) => set({ isAnalyzing: value }),
  clearAnalysis: () => set({ analysis: null }),

  startAssembly: () => set({ assemblyStep: 0, isAssembling: true }),
  setAssemblyStep: (step) => set({ assemblyStep: step }),
  setAssembling: (value) => set({ isAssembling: value }),

  setDeviceState: (moduleId, patch) =>
    set((state) => ({
      deviceStates: {
        ...state.deviceStates,
        [moduleId]: { ...state.deviceStates[moduleId], ...patch },
      },
    })),

  appendDeviceLog: (line) =>
    set((state) => ({ deviceLog: [...state.deviceLog.slice(-19), line] })),
}));
