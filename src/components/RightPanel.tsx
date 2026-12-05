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
  code: 'main.cpp',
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
    <div className="h-full w-full flex flex-col bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl relative overflow-hidden">
      {/* Header with tabs */}
      <div className="flex items-center px-4 py-3 bg-black/40 border-b border-white/5">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-[#ff5f56] shadow-sm" />
          <div className="w-3 h-3 rounded-full bg-[#ffbd2e] shadow-sm" />
          <div className="w-3 h-3 rounded-full bg-[#27c93f] shadow-sm" />
        </div>
        <div className="flex-1 flex justify-center gap-1">
          {(['code', 'analysis', 'control'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1 rounded-lg text-[12px] font-medium transition-all ${
                tab === t ? 'bg-white/15 text-white' : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {TAB_LABELS[t]}
            </button>
          ))}
        </div>
        <button
          onClick={handleCopy}
          title="复制代码"
          className="text-gray-400 hover:text-white transition-colors text-[12px] font-mono w-8"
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
              className="w-full text-sm"
            >
              <SyntaxHighlighter
                language="cpp"
                style={vscDarkPlus}
                customStyle={{
                  margin: 0,
                  padding: '1.5rem',
                  background: 'transparent',
                  fontSize: '13px',
                  lineHeight: '1.6',
                }}
              >
                {code}
              </SyntaxHighlighter>
            </motion.div>
          ) : tab === 'analysis' ? (
            <motion.div
              key="analysis"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="p-6 text-[13px] leading-relaxed font-light whitespace-pre-wrap"
            >
              {isAnalyzing ? (
                <span className="text-[#00f0ff] animate-pulse">AI 正在拆解需求…</span>
              ) : analysis ? (
                <span className="text-gray-300">{analysis}</span>
              ) : (
                <span className="text-gray-500">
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

      {/* Bottom Export Button */}
      <div className="p-6 pt-2 bg-gradient-to-t from-black/60 to-transparent">
        <div className="relative group cursor-pointer" onClick={handleCopy}>
          <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-blue-500 rounded-[24px] blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
          <button className="relative w-full py-4 rounded-[20px] bg-[#1a1a1a] border border-white/10 text-white font-semibold text-[15px] shadow-2xl flex items-center justify-center gap-2 transition-all group-hover:bg-[#202020]">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
            {copied ? '已复制到剪贴板' : 'Copy Firmware Code'}
          </button>
        </div>
      </div>
    </div>
  );
};
