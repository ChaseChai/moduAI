import { HARDWARE_CATALOG, DEFAULT_MCU_ID } from '../data/catalog';
import { generateCode } from '../utils/codeGenerator';
import { validateScheme } from '../utils/schemeValidator';
import { allocatePins } from '../utils/pinAllocator';
import { checkCompatibility } from '../utils/compatibility';
import { compileRules, inferRules } from '../utils/ruleCompiler';
import type { HardwareScheme, HardwareModule } from '../types';
import type { Scheme } from '../types/scheme';

/**
 * AI 需求解析引擎（双通道）。
 *
 * - 配置 VITE_LLM_API_KEY 后：调用 OpenAI 兼容 LLM，
 *   结构化输出 Scheme JSON，白名单校验，失败自动降级；
 * - 未配置或调用失败：本地关键词规则引擎（离线可用）。
 *
 * 两条通道共用同一套装配管线：引脚自动分配 + 兼容性校验 + 固件生成。
 * 用户全程不需要手动处理引脚与接线。
 */

const API_KEY = import.meta.env.VITE_LLM_API_KEY;
const BASE_URL = import.meta.env.VITE_LLM_BASE_URL || 'https://api.moonshot.cn/v1';
const MODEL = import.meta.env.VITE_LLM_MODEL || 'moonshot-v1-8k';
const LLM_TIMEOUT_MS = 30_000;

export async function analyzeRequirement(prompt: string): Promise<HardwareScheme> {
  if (API_KEY) {
    try {
      return await analyzeWithLLM(prompt);
    } catch (err) {
      console.warn('[ModuAI] LLM 调用失败，降级为本地规则引擎：', err);
      const fallback = await localRuleEngine(prompt);
      fallback.thoughtProcess =
        '⚠️ AI 云端解析失败，已切换为本地规则引擎（结果可能不够精确）。\n' +
        fallback.thoughtProcess;
      return fallback;
    }
  }
  return localRuleEngine(prompt);
}

/** 统一装配管线：引脚分配 → 兼容校验 → 固件生成 */
function assembleScheme(modules: string[], thoughts: string[], scheme?: Scheme): HardwareScheme {
  const allocation = allocatePins(modules);
  const report = checkCompatibility(modules);

  const issues = [...allocation.errors, ...report.errors];
  const rules = scheme?.rules ?? [];
  const compiled = compileRules(modules, rules);
  if (rules.length > 0) {
    thoughts.push('', `✔ 已将 ${compiled.compiledCount}/${rules.length} 条联动规则编译进固件。`);
  }
  if (compiled.warnings.length > 0) {
    thoughts.push(...compiled.warnings.map((warning) => `⚠️ ${warning}`));
  }
  if (issues.length > 0) {
    thoughts.push('', '⛔ 阻断性问题：', ...issues.map((e) => `- ${e}`));
  }
  if (report.warnings.length > 0) {
    thoughts.push('', '⚠️ 接线注意：', ...report.warnings.map((w) => `- ${w}`));
  }
  if (issues.length === 0) {
    thoughts.push(`✔ 已为 ${allocation.wiring.length} 条信号线自动分配引脚，未发现冲突。`);
  }

  return {
    thoughtProcess: thoughts.join('\n'),
    moduleIds: modules,
    code: generateCode(modules, allocation.allocations, allocation.wiring, rules),
    scheme: scheme ? { ...scheme, modules, wiring: allocation.wiring } : undefined,
  };
}

// ============================================================
// LLM 通道：意图 → Scheme JSON（白名单约束）
// ============================================================

function buildSystemPrompt(): string {
  const whitelist = Object.values(HARDWARE_CATALOG)
    .map((m) => `- ${m.id}：${m.name}（${m.description}），适用场景关键词：${m.keywords.join('、')}`)
    .join('\n');

  return `你是 ModuAI 的硬件方案引擎。用户是完全没有硬件基础的普通人，用自然语言描述想要的应用。
你的任务：把用户意图拆解为一份硬件方案，严格输出 JSON（不要输出任何其他文字）。

【硬性约束】
1. modules 只能使用以下白名单模组 id，禁止虚构或推荐未收录的器件：
${whitelist}
2. 需要控制或采集数据的方案必须包含且仅包含一个主控（esp32）；单纯认识无源器件或面包板时不要强加主控。
3. 只输出白名单模组能实现的方案；用户需求超出能力时，选择最接近的可行子集，不要编造。

【输出 JSON 结构】
{
  "name": "方案名（简短中文）",
  "intent": "用户意图的一句话复述",
  "modules": ["esp32", "其他模组id"],
  "wiring": [],
  "rules": [{ "when": "触发条件（中文）", "then": "执行动作（中文）" }],
  "ui": [{ "type": "gauge|button|slider|text", "source": "数据来源(可选)", "action": "动作(可选)", "label": "控件中文名" }]
}
wiring 一律输出空数组——引脚分配由本地引擎自动完成，不需要你指定。
ui 根据模组自动生成：传感器给 gauge/text，继电器/灯给 button，舵机给 slider。`;
}

async function analyzeWithLLM(prompt: string): Promise<HardwareScheme> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

  try {
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.3,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: buildSystemPrompt() },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`LLM API 返回 ${res.status}`);
    }

    const data = await res.json();
    const content: string = data.choices?.[0]?.message?.content ?? '';
    const parsed = JSON.parse(stripCodeFence(content));

    const result = validateScheme(parsed);
    if (!result.ok || !result.scheme) {
      throw new Error(`方案校验失败：${result.errors.join('；')}`);
    }

    return schemeToHardwareScheme(result.scheme);
  } finally {
    clearTimeout(timer);
  }
}

/** 把合法 Scheme 转成 UI 层使用的 HardwareScheme */
function schemeToHardwareScheme(scheme: Scheme): HardwareScheme {
  // 仅控制类方案兜底补主控，基础器件认知不强制生成固件目标。
  const modules = [...scheme.modules];
  const hasMcu = modules.some((id) => HARDWARE_CATALOG[id]?.type === 'mcu');
  const needsMcu = modules.some((id) => {
    const type = HARDWARE_CATALOG[id]?.type;
    return type !== 'passive' && type !== 'prototyping';
  });
  if (!hasMcu && needsMcu) modules.unshift(DEFAULT_MCU_ID);

  const thoughts: string[] = [
    `方案：${scheme.name}`,
    `意图：${scheme.intent}`,
    '',
    ...modules.map((id) => {
      const m = HARDWARE_CATALOG[id];
      return `✔ ${m.name}（${m.description}）`;
    }),
  ];
  if (scheme.rules.length > 0) {
    thoughts.push('', '联动规则：', ...scheme.rules.map((r) => `当 ${r.when} → ${r.then}`));
  }

  return assembleScheme(modules, thoughts, scheme);
}

function stripCodeFence(text: string): string {
  return text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
}

// ============================================================
// 本地规则引擎通道（离线 / 降级兜底）
// ============================================================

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

  // 只有需要控制的方案才补主控；认识无源器件或面包板时不强加 ESP32。
  const hasMcu = matched.some((m) => m.module.type === 'mcu');
  const needsMcu = matched.some((m) => m.module.type !== 'passive' && m.module.type !== 'prototyping');
  if (!hasMcu && needsMcu) {
    const mcu = HARDWARE_CATALOG[DEFAULT_MCU_ID];
    matched.unshift({ module: mcu, hits: ['自动补充'] });
    thoughts.push(`方案需要主控，已自动加入 ${mcu.name}。`);
  }

  for (const { module, hits } of matched) {
    const reason = hits[0] === '自动补充' ? '作为系统主控' : `命中关键词「${hits.join('」「')}」`;
    thoughts.push(`✔ ${module.name}（${module.description}）—— ${reason}`);
  }

  const moduleIds = matched.map((m) => m.module.id);
  thoughts.push(`共匹配 ${moduleIds.length} 个模组。`);

  const scheme: Scheme = {
    name: '本地规则方案',
    intent: prompt,
    modules: moduleIds,
    wiring: [],
    rules: inferRules(prompt, moduleIds),
    ui: [],
  };
  if (scheme.rules.length > 0) {
    thoughts.push('', '联动规则：', ...scheme.rules.map((rule) => `当 ${rule.when} → ${rule.then}`));
  }

  return assembleScheme(moduleIds, thoughts, scheme);
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
