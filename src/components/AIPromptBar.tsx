import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { analyzeRequirement } from '../api/llmService';
import { useStore } from '../store/useStore';

const EXAMPLES = [
  '阳台植物缺水时自动浇水',
  '宿舍有人闯入时蜂鸣器报警',
  '仓库温湿度监测并屏幕显示',
];

/** AI 自然语言输入栏 —— ModuAI 的核心交互入口 */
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
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 w-[min(640px,90vw)] pointer-events-auto">
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="flex flex-col gap-3"
      >
        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit(prompt);
          }}
          className="flex items-center gap-3 bg-white border border-line rounded-2xl px-4 py-3 shadow-[0_12px_40px_rgba(28,25,23,0.12)]"
        >
          <span className={`text-lg ${isAnalyzing ? 'animate-spin inline-block' : ''}`}>
            {isAnalyzing ? '⏳' : '✨'}
          </span>
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="用一句话描述你的硬件创意，例如：阳台植物缺水时自动浇水"
            className="flex-1 bg-transparent outline-none text-ink placeholder-sub/70 text-[14px]"
            disabled={isAnalyzing}
          />
          <button
            type="submit"
            disabled={isAnalyzing || !prompt.trim()}
            className="px-4 py-2 rounded-lg bg-accent text-ink text-[13px] font-semibold transition-all hover:brightness-95 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isAnalyzing ? '解析中…' : '生成方案'}
          </button>
        </form>

        {/* Example chips：从模板开始 */}
        <AnimatePresence>
          {!isAnalyzing && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-wrap justify-center gap-2"
            >
              <span className="text-[11px] text-sub self-center">从模板开始：</span>
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  onClick={() => {
                    setPrompt(example);
                    handleSubmit(example);
                  }}
                  className="px-3 py-1.5 rounded-full bg-card border border-line text-[12px] text-sub transition-all hover:border-hl hover:text-ink"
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
