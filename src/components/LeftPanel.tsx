import { useMemo, useState } from 'react';
import { useStore } from '../store/useStore';
import { HARDWARE_CATALOG } from '../data/catalog';

export const LeftPanel = () => {
  const { selectedModuleIds, toggleModule } = useStore();
  const [query, setQuery] = useState('');

  const filteredModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    const entries = Object.values(HARDWARE_CATALOG);
    if (!q) return entries;
    return entries.filter((m) =>
      [m.name, m.description, ...m.keywords].some((field) =>
        field.toLowerCase().includes(q)
      )
    );
  }, [query]);

  return (
    <div className="h-full w-full flex flex-col bg-card border border-line rounded-2xl shadow-[0_8px_30px_rgba(28,25,23,0.06)] relative overflow-hidden">
      {/* Search Header */}
      <div className="p-4 border-b border-line">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-ink text-[15px] font-semibold tracking-tight">模组库</h2>
          <span className="text-[11px] text-sub">{Object.keys(HARDWARE_CATALOG).length} 个标准模组</span>
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索：温度 / 舵机 / 显示…"
          className="w-full bg-paper text-ink rounded-lg px-3 py-2.5 outline-none border border-line focus:border-hl placeholder-sub/70 transition-all text-[13px]"
        />
      </div>

      {/* Catalog List */}
      <div className="flex-1 overflow-y-auto p-4">
        {filteredModules.length === 0 ? (
          <p className="text-sub text-[13px] text-center mt-8">没有匹配「{query}」的模组</p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filteredModules.map((module) => {
              const isSelected = selectedModuleIds.includes(module.id);
              return (
                <button
                  type="button"
                  key={module.id}
                  aria-pressed={isSelected}
                  onClick={() => toggleModule(module.id)}
                  className={`cursor-pointer select-none rounded-xl border p-3 flex flex-col items-center text-center transition-all duration-200
                    ${isSelected
                      ? 'bg-[#e8f0fe] border-hl shadow-[0_2px_10px_rgba(96,165,250,0.25)]'
                      : 'bg-white border-line hover:border-sub/50 hover:-translate-y-0.5'}
                  `}
                >
                  <div className="text-2xl mb-2 mt-1">{module.icon || '🧩'}</div>
                  <h3 className="text-ink font-medium text-[12px] mb-0.5">{module.name}</h3>
                  <p className="text-sub text-[11px] leading-tight">{module.description}</p>
                  {isSelected && (
                    <span className="mt-2 px-2 py-0.5 rounded bg-hl text-ink text-[10px] font-medium">已加入方案</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
