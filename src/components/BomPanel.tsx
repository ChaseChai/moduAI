import { useMemo } from 'react';
import { useStore } from '../store/useStore';
import { generateBom } from '../utils/bomGenerator';

/** 面向采购与实物搭建的器件清单，不展示不必要的工程细节。 */
export const BomPanel = () => {
  const selectedModuleIds = useStore((state) => state.selectedModuleIds);
  const bom = useMemo(() => generateBom(selectedModuleIds), [selectedModuleIds]);

  if (bom.items.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
        <span className="mb-3 text-3xl">🧩</span>
        <p className="text-[14px] font-medium text-ink">器件清单还是空的</p>
        <p className="mt-2 text-[12px] leading-relaxed text-sub">描述一个硬件创意，AI 生成方案后会自动整理所需模组。</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <h3 className="text-[15px] font-semibold text-ink">需要准备的模组</h3>
          <p className="mt-1 text-[11px] text-sub">AI 已根据当前方案自动整理</p>
        </div>
        <span className="rounded-full bg-paper px-2.5 py-1 text-[11px] text-sub">
          {bom.items.length} 类 · {bom.totalQuantity} 件
        </span>
      </div>

      <div className="space-y-2.5">
        {bom.items.map((item, index) => (
          <div key={item.moduleId} className="rounded-xl border border-line bg-white p-3.5">
            <div className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-paper text-[11px] font-semibold text-sub">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="truncate text-[13px] font-medium text-ink">{item.name}</h4>
                  <span className="shrink-0 text-[12px] font-semibold text-[#2563eb]">× {item.quantity}</span>
                </div>
                <p className="mt-1 text-[11px] text-sub">{item.description}</p>
                <p className="mt-2 text-[10px] text-sub/80">工作电压：{item.voltage}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {bom.libraries.length > 0 && (
        <div className="mt-4 rounded-xl bg-paper p-3.5">
          <h4 className="text-[11px] font-medium text-ink">烧录前需要安装的 Arduino 库</h4>
          <p className="mt-1.5 text-[11px] leading-relaxed text-sub">{bom.libraries.join('、')}</p>
        </div>
      )}

      <p className="mt-4 text-[10px] leading-relaxed text-sub">
        提示：当前清单不包含价格与购买链接。接线前请核对具体商品的引脚丝印和供电要求。
      </p>
    </div>
  );
};
