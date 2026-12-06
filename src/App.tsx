import { LeftPanel } from './components/LeftPanel';
import { RightPanel } from './components/RightPanel';
import { Scene3D } from './components/Scene3D';
import { AIPromptBar } from './components/AIPromptBar';
import { AssemblyOverlay } from './components/AssemblyOverlay';

function App() {
  return (
    <div className="w-screen h-screen bg-paper overflow-hidden font-sans text-ink relative selection:bg-hl selection:text-ink">
      {/* 顶部品牌栏：ModuAI + 一句话定位 */}
      <header className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-8 py-4 pointer-events-none">
        <div className="flex items-center gap-2">
          <span className="inline-block w-6 h-6 rounded-md bg-ink text-paper text-[13px] font-bold flex items-center justify-center">M</span>
          <span className="text-[15px] font-semibold tracking-tight">ModuAI</span>
          <span className="ml-2 px-2 py-0.5 rounded bg-hl text-ink text-[11px] font-medium">Build hardware with AI</span>
        </div>
        <span className="text-[12px] text-sub">说想法 → 看方案 → 照着接 → 点火用</span>
      </header>

      {/* 3D Scene */}
      <div className="absolute inset-0 z-0">
        <Scene3D />
      </div>

      {/* Floating Layout panels */}
      <div className="absolute inset-0 z-10 flex w-full h-full pointer-events-none p-6 pt-16 gap-6">
        {/* Left Col */}
        <div className="w-[320px] lg:w-[360px] h-full pointer-events-auto flex flex-col">
          <LeftPanel />
        </div>

        {/* Center space for 3D view */}
        <div className="flex-1 pointer-events-none"></div>

        {/* Right Col */}
        <div className="w-[340px] lg:w-[400px] h-full pointer-events-auto flex flex-col">
          <RightPanel />
        </div>
      </div>

      {/* Assembly Steps Overlay */}
      <AssemblyOverlay />

      {/* AI Natural Language Input */}
      <AIPromptBar />
    </div>
  );
}

export default App;
