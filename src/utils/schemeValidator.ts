import { HARDWARE_CATALOG } from '../data/catalog';
import type { Scheme, SchemeUIType } from '../types/scheme';

export interface SchemeValidationResult {
  ok: boolean;
  errors: string[];
  /** 校验通过时的规范化方案 */
  scheme?: Scheme;
}

const UI_TYPES: SchemeUIType[] = ['gauge', 'button', 'slider', 'text'];
const PIN_REF_PATTERN = /^[a-z0-9-]+\.[A-Za-z0-9_]+$/i;

/**
 * 校验并规范化一份 Scheme JSON。
 * 红线：虚构模组、非法结构一律拒绝（ok=false），不允许带病进入方案引擎。
 * 多余字段被忽略，字段缺失按空数组兜底（wiring/rules/ui）。
 */
export function validateScheme(input: unknown): SchemeValidationResult {
  const errors: string[] = [];

  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, errors: ['方案不是合法的 JSON 对象'] };
  }
  const raw = input as Record<string, unknown>;

  // name / intent
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const intent = typeof raw.intent === 'string' ? raw.intent.trim() : '';
  if (!name) errors.push('缺少方案名 name');
  if (!intent) errors.push('缺少意图描述 intent');

  // modules（白名单红线）
  const modules = Array.isArray(raw.modules) ? raw.modules : [];
  if (modules.length === 0) errors.push('模组列表 modules 为空');
  const validModules: string[] = [];
  for (const id of modules) {
    if (typeof id !== 'string') {
      errors.push(`模组 id 不是字符串：${String(id)}`);
    } else if (!HARDWARE_CATALOG[id]) {
      errors.push(`虚构或未收录的模组：「${id}」（不在白名单内）`);
    } else {
      validModules.push(id);
    }
  }

  // wiring
  const wiring = Array.isArray(raw.wiring) ? raw.wiring : [];
  const validWiring: Scheme['wiring'] = [];
  for (const w of wiring) {
    const { from, to } = (w ?? {}) as Record<string, unknown>;
    if (typeof from !== 'string' || typeof to !== 'string' || !PIN_REF_PATTERN.test(from) || !PIN_REF_PATTERN.test(to)) {
      errors.push(`接线格式非法（应为 "模组.引脚"）：${JSON.stringify(w)}`);
      continue;
    }
    const fromModule = from.split('.')[0];
    const toModule = to.split('.')[0];
    if (!validModules.includes(fromModule) || !validModules.includes(toModule)) {
      errors.push(`接线引用了未选用的模组：${from} → ${to}`);
      continue;
    }
    validWiring.push({ from, to });
  }

  // rules
  const rules = Array.isArray(raw.rules) ? raw.rules : [];
  const validRules: Scheme['rules'] = [];
  for (const r of rules) {
    const { when, then } = (r ?? {}) as Record<string, unknown>;
    if (typeof when !== 'string' || typeof then !== 'string' || !when.trim() || !then.trim()) {
      errors.push(`联动规则缺少 when/then：${JSON.stringify(r)}`);
      continue;
    }
    validRules.push({ when: when.trim(), then: then.trim() });
  }

  // ui
  const ui = Array.isArray(raw.ui) ? raw.ui : [];
  const validUI: Scheme['ui'] = [];
  for (const u of ui) {
    const item = (u ?? {}) as Record<string, unknown>;
    if (typeof item.type !== 'string' || !UI_TYPES.includes(item.type as SchemeUIType)) {
      errors.push(`控制面板控件类型非法：${JSON.stringify(u)}`);
      continue;
    }
    validUI.push({
      type: item.type as SchemeUIType,
      source: typeof item.source === 'string' ? item.source : undefined,
      action: typeof item.action === 'string' ? item.action : undefined,
      label: typeof item.label === 'string' ? item.label : undefined,
      min: typeof item.min === 'number' ? item.min : undefined,
      max: typeof item.max === 'number' ? item.max : undefined,
    });
  }

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    errors: [],
    scheme: { name, intent, modules: validModules, wiring: validWiring, rules: validRules, ui: validUI },
  };
}
