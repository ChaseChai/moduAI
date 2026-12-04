import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { analyzeRequirement } from '../api/llmService';
import { useStore } from '../store/useStore';

const EXAMPLES = [
  '阳台植物缺水时自动浇水',
  '宿舍有人闯入时蜂鸣器报警',
  '仓库温湿度监测并屏幕显示',
];

/** 悬浮在 3D 场景底部的 AI 自然语言输入栏 —— ModuAI 的核心交互入口 */
export const AIPromptBar = () => {
  const [prompt, setPrompt] = useState('');
  const { isAnalyzing, applyScheme, setAnalyzing } = useStore();

  const handleSubmit = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || isAnalyzing) return;
    setAnalyzing(true);
    try {
      const scheme = await analyzeRequirement(trimmed);
      applyScheme(scheme);
    } catch {
      setAnalyzing(false);
    }
  };

  return (
    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 w-[min(640px,90vw)] pointer-events-auto">
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="flex flex-col gap-3"
      >
        {/* Input */}
        <div className="relative group">
          <div
            className={`absolute -inset-[2px] rounded-2xl bg-gradient-to-r from-[#8a2be2] via-[#00f0ff] to-[#8a2be2] blur-md transition-opacity duration-700 ${
              isAnalyzing ? 'opacity-70 animate-pulse' : 'opacity-25 group-focus-within:opacity-60'
            }`}
          />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit(prompt);
            }}
            className="relative flex items-center gap-3 bg-black/70 backdrop-blur-2xl border border-white/15 rounded-2xl px-5 py-4 shadow-2xl"
          >
            <span className={`text-xl ${isAnalyzing ? 'animate-spin inline-block' : ''}`}>
              {isAnalyzing ? '⏳' : '✨'}
            </span>
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="用一句话描述你的硬件创意，例如：阳台植物缺水时自动浇水"
              className="flex-1 bg-transparent outline-none text-white placeholder-gray-500 text-[15px] font-light"
              disabled={isAnalyzing}
            />
            <button
              type="submit"
              disabled={isAnalyzing || !prompt.trim()}
              className="px-4 py-2 rounded-xl bg-white/10 border border-white/10 text-sm text-white font-medium transition-all hover:bg-white/20 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isAnalyzing ? '解析中…' : '生成方案'}
            </button>
          </form>
        </div>

        {/* Example chips */}
        <AnimatePresence>
          {!isAnalyzing && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-wrap justify-center gap-2"
            >
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  onClick={() => {
                    setPrompt(example);
                    handleSubmit(example);
                  }}
                  className="px-3 py-1.5 rounded-full bg-white/5 backdrop-blur-xl border border-white/10 text-[12px] text-gray-300 transition-all hover:bg-white/15 hover:text-white hover:border-white/25"
                >
                  {example}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
