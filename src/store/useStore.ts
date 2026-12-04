import { create } from 'zustand';
import type { HardwareScheme } from '../types';

interface AppState {
  /** 当前工作台上选中的模组 */
  selectedModuleIds: string[];
  /** AI 是否正在解析需求 */
  isAnalyzing: boolean;
  /** AI 最近一次解析的思考过程（null 表示尚未使用过 AI） */
  analysis: string | null;

  toggleModule: (id: string) => void;
  /** 应用一套 AI 方案：替换选中模组并记录思考过程 */
  applyScheme: (scheme: HardwareScheme) => void;
  setAnalyzing: (value: boolean) => void;
  clearAnalysis: () => void;
}

export const useStore = create<AppState>((set) => ({
  selectedModuleIds: [],
  isAnalyzing: false,
  analysis: null,

  toggleModule: (id) =>
    set((state) => ({
      selectedModuleIds: state.selectedModuleIds.includes(id)
        ? state.selectedModuleIds.filter((m) => m !== id)
        : [...state.selectedModuleIds, id],
    })),

  applyScheme: (scheme) =>
    set({
      selectedModuleIds: scheme.moduleIds,
      analysis: scheme.thoughtProcess,
      isAnalyzing: false,
    }),

  setAnalyzing: (value) => set({ isAnalyzing: value }),

  clearAnalysis: () => set({ analysis: null }),
}));
