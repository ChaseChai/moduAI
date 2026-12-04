import { HARDWARE_CATALOG, DEFAULT_MCU_ID } from '../data/catalog';
import { generateCode } from '../utils/codeGenerator';
import type { HardwareScheme, HardwareModule } from '../types';

/**
 * AI 需求解析引擎。
 *
 * 当前实现：本地关键词规则引擎（零依赖、离线可用、响应可解释）。
 * 未来接入真实 LLM 时，只需把 localRuleEngine 替换为远程调用，
 * 保持 HardwareScheme 返回结构不变，UI 层零改动。
 */
export async function analyzeRequirement(prompt: string): Promise<HardwareScheme> {
  // TODO(LLM): 替换为真实大模型调用，prompt → 结构化 JSON → HardwareScheme
  return localRuleEngine(prompt);
}

/** 本地规则引擎：关键词命中 → 模组匹配 → 自动补主控 → 生成代码 */
async function localRuleEngine(prompt: string): Promise<HardwareScheme> {
  // 模拟推理耗时，让 UI 有“AI 正在思考”的节奏感
  await delay(900);

  const text = prompt.toLowerCase();
  const matched: Array<{ module: HardwareModule; hits: string[] }> = [];

  for (const module of Object.values(HARDWARE_CATALOG)) {
    const hits = module.keywords.filter((kw) => text.includes(kw.toLowerCase()));
    if (hits.length > 0) {
      matched.push({ module, hits });
    }
  }

  const thoughts: string[] = [`分析需求：「${prompt}」`];

  if (matched.length === 0) {
    thoughts.push('未识别到明确的硬件关键词，请尝试描述「监测对象 + 动作」，例如：监测温湿度并在屏幕上显示。');
    return { thoughtProcess: thoughts.join('\n'), moduleIds: [], code: generateCode([]) };
  }

  // 匹配到外围模组但缺主控时，自动补充默认主控
  const hasMcu = matched.some((m) => m.module.type === 'mcu');
  if (!hasMcu) {
    const mcu = HARDWARE_CATALOG[DEFAULT_MCU_ID];
    matched.unshift({ module: mcu, hits: ['自动补充'] });
    thoughts.push(`方案需要主控，已自动加入 ${mcu.name}。`);
  }

  for (const { module, hits } of matched) {
    const reason = hits[0] === '自动补充' ? '作为系统主控' : `命中关键词「${hits.join('」「')}」`;
    thoughts.push(`✔ ${module.name}（${module.description}）—— ${reason}`);
  }

  const moduleIds = matched.map((m) => m.module.id);
  thoughts.push(`共匹配 ${moduleIds.length} 个模组，已生成引脚兼容的固件代码。`);

  return {
    thoughtProcess: thoughts.join('\n'),
    moduleIds,
    code: generateCode(moduleIds),
  };
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
