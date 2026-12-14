import { HARDWARE_CATALOG } from '../data/catalog';

export interface BomItem {
  moduleId: string;
  name: string;
  description: string;
  voltage: string;
  quantity: number;
}

export interface BomResult {
  items: BomItem[];
  totalQuantity: number;
  libraries: string[];
}

/** 由当前方案生成器件清单；重复模组自动合并数量。 */
export function generateBom(moduleIds: string[]): BomResult {
  const quantities = new Map<string, number>();
  for (const id of moduleIds) {
    if (HARDWARE_CATALOG[id]) quantities.set(id, (quantities.get(id) ?? 0) + 1);
  }

  const items = [...quantities.entries()].map(([moduleId, quantity]) => {
    const module = HARDWARE_CATALOG[moduleId];
    return {
      moduleId,
      name: module.name,
      description: module.description,
      voltage: module.voltage,
      quantity,
    };
  });

  const libraries = [...new Set(
    items.flatMap((item) => HARDWARE_CATALOG[item.moduleId].libraries ?? []),
  )];

  return {
    items,
    totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
    libraries,
  };
}

/** 适合复制到文档或发送给采购的纯文本清单。 */
export function bomToText(bom: BomResult): string {
  if (bom.items.length === 0) return 'ModuAI 器件清单\n尚未选择硬件模组。';
  return [
    'ModuAI 器件清单',
    `共 ${bom.items.length} 类，${bom.totalQuantity} 件`,
    '',
    ...bom.items.map((item, index) =>
      `${index + 1}. ${item.name} × ${item.quantity}\n   用途：${item.description}\n   工作电压：${item.voltage}`,
    ),
    ...(bom.libraries.length > 0 ? ['', `Arduino 依赖库：${bom.libraries.join('、')}`] : []),
    '',
    '提示：接线前请核对具体商品的引脚丝印与供电要求。',
  ].join('\n');
}
