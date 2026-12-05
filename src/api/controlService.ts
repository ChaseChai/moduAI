import { HARDWARE_CATALOG } from '../data/catalog';
import type { DeviceCommand, DeviceState } from '../types/device';

/**
 * 设备控制指令解析（双通道）。
 * 用户用自然语言控制虚拟组件：「把蜂鸣器打开」「舵机转到 90 度」。
 * 配置 LLM 时走云端解析，否则/失败时使用本地规则解析。
 */

const API_KEY = import.meta.env.VITE_LLM_API_KEY;
const BASE_URL = import.meta.env.VITE_LLM_BASE_URL || 'https://api.moonshot.cn/v1';
const MODEL = import.meta.env.VITE_LLM_MODEL || 'moonshot-v1-8k';

export type ControlResult =
  | { ok: true; command: DeviceCommand }
  | { ok: false; message: string };

export async function parseDeviceCommand(
  prompt: string,
  moduleIds: string[],
  deviceStates: Record<string, DeviceState>
): Promise<ControlResult> {
  const controllable = moduleIds.filter((id) => {
    const type = HARDWARE_CATALOG[id]?.type;
    return type === 'actuator' || type === 'module' || type === 'display';
  });

  if (controllable.length === 0) {
    return { ok: false, message: '当前方案里没有可控制的设备（如继电器、舵机、蜂鸣器、灯环）。' };
  }

  if (API_KEY) {
    try {
      return await parseWithLLM(prompt, controllable, deviceStates);
    } catch (err) {
      console.warn('[ModuAI] 控制指令 LLM 解析失败，降级本地规则：', err);
    }
  }
  return parseWithRules(prompt, controllable);
}

// ============================================================
// LLM 通道
// ============================================================

async function parseWithLLM(
  prompt: string,
  controllable: string[],
  deviceStates: Record<string, DeviceState>
): Promise<ControlResult> {
  const devices = controllable
    .map((id) => {
      const m = HARDWARE_CATALOG[id];
      return `- ${id}：${m.name}（${m.description}），当前状态：${JSON.stringify(deviceStates[id] ?? {})}`;
    })
    .join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${API_KEY}` },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `你是 ModuAI 虚拟硬件的控制指令解析器。把用户的自然语言指令解析为 JSON：
{"moduleId":"目标模组id","action":"set_on|set_angle|set_brightness|read","value":数值或布尔值(可选),"reply":"一句中文确认语"}
可控制的设备：
${devices}
规则：set_on 的 value 为 true/false；set_angle 范围 0-180；read 用于查询状态。
只输出 JSON，不要输出其他内容。`,
          },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`LLM API 返回 ${res.status}`);
    const data = await res.json();
    const parsed = JSON.parse(data.choices?.[0]?.message?.content ?? '{}');

    if (!controllable.includes(parsed.moduleId) || typeof parsed.action !== 'string') {
      throw new Error('指令目标或动作非法');
    }
    return {
      ok: true,
      command: {
        moduleId: parsed.moduleId,
        action: parsed.action,
        value: parsed.value,
        reply: typeof parsed.reply === 'string' ? parsed.reply : '已执行。',
      },
    };
  } finally {
    clearTimeout(timer);
  }
}

// ============================================================
// 本地规则通道
// ============================================================

function parseWithRules(prompt: string, controllable: string[]): ControlResult {
  const text = prompt.toLowerCase();

  // 1. 找目标模组：命中名称 / 关键词 / id
  let target = controllable.find((id) => {
    const m = HARDWARE_CATALOG[id];
    return (
      text.includes(id) ||
      text.includes(m.name.toLowerCase()) ||
      m.keywords.some((kw) => text.includes(kw.toLowerCase()))
    );
  });
  // 只有一个可控设备时，动作关键词即可定位
  if (!target && controllable.length === 1) target = controllable[0];
  if (!target) {
    return { ok: false, message: '你想控制哪个设备？可以试试「把蜂鸣器打开」或「舵机转到 90 度」。' };
  }

  const name = HARDWARE_CATALOG[target].name;

  // 2. 舵机角度
  const angleMatch = text.match(/(\d{1,3})\s*(度|°)/);
  if (angleMatch && target === 'sg90') {
    const angle = Math.min(180, Math.max(0, Number(angleMatch[1])));
    return {
      ok: true,
      command: { moduleId: target, action: 'set_angle', value: angle, reply: `已把 ${name} 转到 ${angle}°。` },
    };
  }

  // 3. 开关
  if (/(关闭|关掉|关上|停止|关了|关)/.test(text)) {
    return { ok: true, command: { moduleId: target, action: 'set_on', value: false, reply: `已关闭 ${name}。` } };
  }
  if (/(打开|开启|启动|开灯|开|响|亮)/.test(text)) {
    return { ok: true, command: { moduleId: target, action: 'set_on', value: true, reply: `已打开 ${name}。` } };
  }

  // 4. 查询
  if (/(状态|多少|读取|查询|现在)/.test(text)) {
    return { ok: true, command: { moduleId: target, action: 'read', reply: `正在读取 ${name} 的状态…` } };
  }

  return { ok: false, message: `没听懂对 ${name} 的操作，可以说「打开 ${name}」或「关闭 ${name}」。` };
}
