import { useMemo, useState } from 'react';
import { useStore } from '../store/useStore';
import { generateCode } from '../utils/codeGenerator';
import { allocatePins } from '../utils/pinAllocator';
import { ControlPanel } from './ControlPanel';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { motion, AnimatePresence } from 'framer-motion';

type Tab = 'code' | 'analysis' | 'control';

const TAB_LABELS: Record<Tab, string> = {
  code: '固件代码',
  analysis: 'AI 分析',
  control: '设备控制',
};

export const RightPanel = () => {
  const { selectedModuleIds, analysis, isAnalyzing } = useStore();
  const [tab, setTab] = useState<Tab>('code');
  const [copied, setCopied] = useState(false);
  // 手动选择模组同样走自动引脚分配，代码头部附接线表
  const code = useMemo(() => {
    const allocation = allocatePins(selectedModuleIds);
    return generateCode(selectedModuleIds, allocation.allocations, allocation.wiring);
  }, [selectedModuleIds]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // 剪贴板不可用时静默降级
    }
  };

  return (
    <div className="h-full w-full flex flex-col bg-card border border-line rounded-2xl shadow-[0_8px_30px_rgba(28,25,23,0.06)] relative overflow-hidden">
      {/* Header with segmented tabs */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-line">
        <div className="flex gap-1 bg-paper rounded-lg p-1">
          {(['code', 'analysis', 'control'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1 rounded-md text-[12px] font-medium transition-all ${
                tab === t ? 'bg-white text-ink shadow-sm' : 'text-sub hover:text-ink'
              }`}
            >
              {TAB_LABELS[t]}
            </button>
          ))}
        </div>
        <button
          onClick={handleCopy}
          title="复制代码"
          className="text-sub hover:text-ink transition-colors text-[13px] w-8"
        >
          {copied ? '✓' : '⧉'}
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <AnimatePresence mode="wait">
          {tab === 'code' ? (
            <motion.div
              key="code"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="p-3"
            >
              {/* 深色代码块：浅色面板中的终端卡片 */}
              <div className="rounded-xl bg-[#1c1917] overflow-hidden">
                <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-white/10">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
                  <span className="ml-2 text-[11px] text-white/40 font-mono">main.cpp · 引脚已自动分配</span>
                </div>
                <SyntaxHighlighter
                  language="cpp"
                  style={vscDarkPlus}
                  customStyle={{
                    margin: 0,
                    padding: '1rem',
                    background: 'transparent',
                    fontSize: '12px',
                    lineHeight: '1.6',
                  }}
                >
                  {code}
                </SyntaxHighlighter>
              </div>
            </motion.div>
          ) : tab === 'analysis' ? (
            <motion.div
              key="analysis"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="p-5 text-[13px] leading-relaxed whitespace-pre-wrap"
            >
              {isAnalyzing ? (
                <span className="text-[#2563eb] animate-pulse">AI 正在拆解需求…</span>
              ) : analysis ? (
                <span className="text-ink/80">{analysis}</span>
              ) : (
                <span className="text-sub">
                  还没有 AI 分析记录。在下方输入框用自然语言描述你的创意，AI 会自动拆解需求并匹配模组。
                </span>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="control"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full"
            >
              <ControlPanel />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom CTA：柠檬黄主按钮 */}
      <div className="p-4 border-t border-line">
        <button
          onClick={handleCopy}
          className="w-full py-3 rounded-lg bg-accent text-ink font-semibold text-[14px] shadow-sm flex items-center justify-center gap-2 transition-all hover:brightness-95 active:scale-[0.99]"
        >
          {copied ? '✓ 已复制到剪贴板' : '复制固件代码'}
        </button>
      </div>
    </div>
  );
};
