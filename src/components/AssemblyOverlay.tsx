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
    <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none">
      <AnimatePresence mode="wait">
        {isAssembling ? (
          <motion.div
            key="assembly"
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            className="w-[min(420px,80vw)] rounded-2xl bg-black/70 backdrop-blur-2xl border border-white/15 px-5 py-4 shadow-2xl"
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-[#00f0ff] animate-pulse" />
              <span className="text-[11px] text-[#00f0ff] font-medium tracking-widest">AI 自动组装中</span>
              <span className="ml-auto text-[11px] text-gray-500 tabular-nums">
                {Math.min(assemblyStep + 1, total)} / {total}
              </span>
            </div>
            <p className="text-[14px] text-white font-light mb-3">{currentText}</p>
            <div className="h-1 rounded-full bg-white/10 overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-[#8a2be2] to-[#00f0ff]"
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
            className="pointer-events-auto px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-xl border border-white/10 text-[12px] text-gray-400 hover:text-white hover:border-[#00f0ff]/40 transition-all"
          >
            ↻ 重播组装过程
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};
