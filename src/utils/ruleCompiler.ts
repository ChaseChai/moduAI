import type { SchemeRule } from '../types/scheme';

export interface CompiledRules {
  lines: string[];
  warnings: string[];
  compiledCount: number;
}

interface ConditionSpec {
  moduleId: string;
  pattern: RegExp;
  expression: string;
  defaultWhen: string;
}

interface ActionSpec {
  moduleId: string;
  pattern: RegExp;
  defaultThen: string;
}

const CONDITIONS: ConditionSpec[] = [
  { moduleId: 'pir', pattern: /人体|有人|移动|闯入|入侵|motion|pir/i, expression: 'motionDetected', defaultWhen: '检测到有人移动' },
  { moduleId: 'soil-moisture', pattern: /土壤|缺水|干燥|干了|墒情/i, expression: 'soilPercent < 30', defaultWhen: '土壤湿度低于 30%' },
  { moduleId: 'flame', pattern: /火焰|火苗|着火|火光|明火/i, expression: 'digitalRead(FLAME_PIN) == LOW', defaultWhen: '检测到火焰' },
  { moduleId: 'sound-sensor', pattern: /声音|噪音|声响|拍手|分贝/i, expression: 'digitalRead(SOUND_PIN) == HIGH', defaultWhen: '检测到声音' },
  { moduleId: 'button', pattern: /按键|按钮|按下/i, expression: 'digitalRead(BUTTON_PIN) == LOW', defaultWhen: '按下按键' },
  { moduleId: 'hc-sr04', pattern: /距离|靠近|接近|障碍物|车位/i, expression: 'distance < 20', defaultWhen: '障碍物距离小于 20 cm' },
  { moduleId: 'dht11', pattern: /温度|高温|炎热/i, expression: 'dht.readTemperature() > 30', defaultWhen: '温度超过 30°C' },
  { moduleId: 'dht22', pattern: /温度|高温|炎热/i, expression: 'dht22.readTemperature() > 30', defaultWhen: '温度超过 30°C' },
  { moduleId: 'ds18b20', pattern: /水温|温度|高温/i, expression: 'tempSensor.getTempCByIndex(0) > 30', defaultWhen: '水温超过 30°C' },
  { moduleId: 'rain-sensor', pattern: /下雨|雨滴|降雨/i, expression: 'analogRead(RAIN_PIN) < 2000', defaultWhen: '检测到下雨' },
  { moduleId: 'light-sensor', pattern: /天黑|黑暗|光线|光照|变暗/i, expression: 'analogRead(LIGHT_PIN) < 1000', defaultWhen: '环境光线变暗' },
  { moduleId: 'bh1750', pattern: /天黑|黑暗|光线|光照|变暗/i, expression: 'lightMeter.readLightLevel() < 100', defaultWhen: '环境光照低于 100 lux' },
  { moduleId: 'potentiometer', pattern: /旋钮|电位器/i, expression: 'analogRead(POT_PIN) > 2048', defaultWhen: '旋钮超过 50%' },
];

const ACTIONS: ActionSpec[] = [
  { moduleId: 'buzzer', pattern: /蜂鸣|报警|警报|提醒|声音|响/i, defaultThen: '打开蜂鸣器报警' },
  { moduleId: 'relay', pattern: /继电器|水泵|浇水|灌溉|风扇|电器|插座|加热/i, defaultThen: '打开继电器' },
  { moduleId: 'sg90', pattern: /舵机|开门|关门|门锁|解锁|旋转|喂食/i, defaultThen: '舵机转到 90°' },
  { moduleId: 'neopixel', pattern: /灯带|灯环|彩灯|氛围灯|灯光|rgb/i, defaultThen: '打开彩灯' },
  { moduleId: 'dc-motor', pattern: /电机|马达|小车|风扇/i, defaultThen: '启动电机' },
];

const CONDITION_IDS = new Set(CONDITIONS.map((item) => item.moduleId));
const ACTION_IDS = new Set(ACTIONS.map((item) => item.moduleId));

/** 本地规则通道：只有明确出现条件语义时才自动补一条联动。 */
export function inferRules(prompt: string, moduleIds: string[]): SchemeRule[] {
  if (!/当|如果|若|时|自动|就|则/.test(prompt)) return [];
  const sensor = CONDITIONS.find((item) => moduleIds.includes(item.moduleId) && CONDITION_IDS.has(item.moduleId));
  const actuator = ACTIONS.find((item) => moduleIds.includes(item.moduleId) && ACTION_IDS.has(item.moduleId));
  if (!sensor || !actuator) return [];

  const then = sensor.moduleId === 'soil-moisture' && actuator.moduleId === 'relay'
    ? '打开水泵浇水'
    : actuator.defaultThen;
  return [{ when: sensor.defaultWhen, then }];
}

/**
 * 将自然语言 when/then 规则编译到模组模板已有的 loop() 上下文。
 * 无法可靠识别的规则会返回 warning，绝不静默丢弃。
 */
export function compileRules(moduleIds: string[], rules: SchemeRule[]): CompiledRules {
  const lines: string[] = [];
  const warnings: string[] = [];
  let compiledCount = 0;

  for (const rule of rules) {
    const condition = CONDITIONS.find((item) => moduleIds.includes(item.moduleId) && item.pattern.test(rule.when));
    const action = ACTIONS.find((item) => moduleIds.includes(item.moduleId) && item.pattern.test(rule.then));

    if (!condition) {
      warnings.push(`无法识别触发条件「${rule.when}」，或对应传感器未加入方案`);
      continue;
    }
    if (!action) {
      warnings.push(`无法识别执行动作「${rule.then}」，或对应执行器未加入方案`);
      continue;
    }

    const isOffAction = /关闭|停止|熄灭|断开|关上|锁定/.test(rule.then);
    const actionLines = compileAction(action.moduleId, rule.then, isOffAction);
    if (actionLines.length === 0) {
      warnings.push(`暂不支持将「${rule.then}」编译为固件`);
      continue;
    }

    lines.push(`// 联动：当 ${rule.when} → ${rule.then}`);
    lines.push(`if (${condition.expression}) {`);
    lines.push(...actionLines.map((line) => `  ${line}`));
    if (!isOffAction) {
      lines.push('} else {');
      lines.push(...compileAction(action.moduleId, rule.then, true).map((line) => `  ${line}`));
    }
    lines.push('}', '');
    compiledCount += 1;
  }

  return { lines, warnings, compiledCount };
}

function compileAction(moduleId: string, text: string, off: boolean): string[] {
  if (moduleId === 'buzzer') return [`digitalWrite(BUZZER_PIN, ${off ? 'LOW' : 'HIGH'});`];
  if (moduleId === 'relay') return [`digitalWrite(RELAY_PIN, ${off ? 'LOW' : 'HIGH'});`];
  if (moduleId === 'sg90') {
    const angleMatch = text.match(/(\d{1,3})\s*(?:度|°)/);
    const requestedAngle = angleMatch ? Number(angleMatch[1]) : 90;
    const angle = off ? 0 : Math.min(180, Math.max(0, requestedAngle));
    return [`servo.write(${angle});`];
  }
  if (moduleId === 'dc-motor') {
    return off
      ? ['analogWrite(ENA_PIN, 0);']
      : ['digitalWrite(IN1_PIN, HIGH);', 'digitalWrite(IN2_PIN, LOW);', 'analogWrite(ENA_PIN, 200);'];
  }
  if (moduleId === 'neopixel') {
    return off
      ? ['strip.clear();', 'strip.show();']
      : [
          'for (int i = 0; i < LED_COUNT; i++) {',
          '  strip.setPixelColor(i, strip.Color(255, 80, 20));',
          '}',
          'strip.show();',
        ];
  }
  return [];
}
