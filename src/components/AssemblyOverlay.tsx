import { useStore } from '../store/useStore';
import { assemblySteps, assemblyTotalSteps } from '../utils/assembly';
import { motion, AnimatePresence } from 'framer-motion';

/** 组装过程浮层：当前步骤说明 + 进度条 + 重播入口 */
export const AssemblyOverlay = () => {
  const { selectedModuleIds, isAssembling, assemblyStep, startAssembly } = useStore();

  if (selectedModuleIds.length === 0) return null;

  const steps = assemblySteps(selectedModuleIds);
  const total = assemblyTotalSteps(selectedModuleIds);
  const currentText = steps[Math.min(assemblyStep, steps.length - 1)];

  return (
    <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none">
      <AnimatePresence mode="wait">
        {isAssembling ? (
          <motion.div
            key="assembly"
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            className="w-[min(420px,80vw)] rounded-2xl bg-white border border-line px-5 py-4 shadow-[0_12px_40px_rgba(28,25,23,0.12)]"
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-hl animate-pulse" />
              <span className="text-[11px] text-[#2563eb] font-medium tracking-widest">AI 自动组装中</span>
              <span className="ml-auto text-[11px] text-sub tabular-nums">
                {Math.min(assemblyStep + 1, total)} / {total}
              </span>
            </div>
            <p className="text-[14px] text-ink mb-3">{currentText}</p>
            <div className="h-1 rounded-full bg-paper overflow-hidden">
              <motion.div
                className="h-full bg-hl"
                animate={{ width: `${(assemblyStep / total) * 100}%` }}
                transition={{ duration: 0.6 }}
              />
            </div>
          </motion.div>
        ) : (
          <motion.button
            key="replay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={startAssembly}
            className="pointer-events-auto px-3 py-1.5 rounded-full bg-card border border-line text-[12px] text-sub hover:text-ink hover:border-hl transition-all"
          >
            ↻ 重播组装过程
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};
