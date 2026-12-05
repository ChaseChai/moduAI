import { HARDWARE_CATALOG } from '../data/catalog';
import type { BusType } from '../types';
import type { SchemeWiring } from '../types/scheme';

/**
 * 引脚分配器 —— AI 自主搭建的执行层。
 * 用户永远不手动接引脚：选型之后，由本模块自动完成
 * GPIO/ADC/UART 分配、I2C 总线挂接与接线表生成。
 */

export type PinDirection = 'in' | 'out' | 'io';

/** 模组的一个逻辑引脚需求 */
export interface PinRequirement {
  /** 引脚丝印，如 DATA / AO / TRIG */
  pin: string;
  bus: BusType;
  direction: PinDirection;
  /** 代码模板中对应的 #define 宏（用于动态注入分配结果） */
  macro?: string;
}

/** 单个模组的分配结果 */
export interface ModuleAllocation {
  moduleId: string;
  /** 丝印 → GPIO 编号（I2C 为固定 21/22） */
  pins: Record<string, number>;
  /** 宏 → GPIO 编号，供代码生成器重写模板 */
  macros: Record<string, number>;
}

export interface AllocationResult {
  allocations: Record<string, ModuleAllocation>;
  /** 宏 → GPIO（按模组分组在 allocations.macros，此处为 wiring 列表） */
  wiring: SchemeWiring[];
  /** 分配失败（引脚池耗尽等） */
  errors: string[];
}

/** 各模组的逻辑引脚需求表（与 catalog 代码模板中的宏一一对应） */
const PIN_REQUIREMENTS: Record<string, PinRequirement[]> = {
  esp32: [],
  dht11: [{ pin: 'DATA', bus: 'GPIO', direction: 'io', macro: 'DHT_PIN' }],
  dht22: [{ pin: 'DATA', bus: 'GPIO', direction: 'io', macro: 'DHT22_PIN' }],
  ds18b20: [{ pin: 'DATA', bus: 'OneWire', direction: 'io', macro: 'ONE_WIRE_PIN' }],
  'soil-moisture': [{ pin: 'AO', bus: 'ADC', direction: 'in', macro: 'SOIL_PIN' }],
  'light-sensor': [{ pin: 'AO', bus: 'ADC', direction: 'in', macro: 'LIGHT_PIN' }],
  'mq-2': [{ pin: 'AO', bus: 'ADC', direction: 'in', macro: 'MQ2_PIN' }],
  'rain-sensor': [{ pin: 'AO', bus: 'ADC', direction: 'in', macro: 'RAIN_PIN' }],
  'hc-sr04': [
    { pin: 'TRIG', bus: 'GPIO', direction: 'out', macro: 'TRIG_PIN' },
    { pin: 'ECHO', bus: 'GPIO', direction: 'in', macro: 'ECHO_PIN' },
  ],
  pir: [{ pin: 'OUT', bus: 'GPIO', direction: 'in', macro: 'PIR_PIN' }],
  flame: [{ pin: 'DO', bus: 'GPIO', direction: 'in', macro: 'FLAME_PIN' }],
  'sound-sensor': [{ pin: 'DO', bus: 'GPIO', direction: 'in', macro: 'SOUND_PIN' }],
  bh1750: i2cPins(),
  mpu6050: i2cPins(),
  oled: i2cPins(),
  lcd1602: i2cPins(),
  sg90: [{ pin: 'PWM', bus: 'PWM', direction: 'out', macro: 'SERVO_PIN' }],
  buzzer: [{ pin: 'I/O', bus: 'GPIO', direction: 'out', macro: 'BUZZER_PIN' }],
  'dc-motor': [
    { pin: 'ENA', bus: 'PWM', direction: 'out', macro: 'ENA_PIN' },
    { pin: 'IN1', bus: 'GPIO', direction: 'out', macro: 'IN1_PIN' },
    { pin: 'IN2', bus: 'GPIO', direction: 'out', macro: 'IN2_PIN' },
  ],
  neopixel: [{ pin: 'DIN', bus: 'GPIO', direction: 'out', macro: 'LED_PIN' }],
  relay: [{ pin: 'IN', bus: 'GPIO', direction: 'out', macro: 'RELAY_PIN' }],
  'hc-05': [
    // ESP32 GPIO 矩阵允许 UART 重映射，按普通数字引脚分配
    { pin: 'RXD', bus: 'UART', direction: 'out' }, // 模组 RXD ← MCU TX
    { pin: 'TXD', bus: 'UART', direction: 'in' },  // 模组 TXD → MCU RX
  ],
  button: [{ pin: 'OUT', bus: 'GPIO', direction: 'in', macro: 'BUTTON_PIN' }],
  potentiometer: [{ pin: 'AO', bus: 'ADC', direction: 'in', macro: 'POT_PIN' }],
};

function i2cPins(): PinRequirement[] {
  return [
    { pin: 'SDA', bus: 'I2C', direction: 'io' },
    { pin: 'SCL', bus: 'I2C', direction: 'io' },
  ];
}

/** I2C 总线固定引脚（全设备共享，靠地址区分） */
const I2C_SDA = 21;
const I2C_SCL = 22;

/** ADC1 池（ADC2 与 Wi-Fi 冲突禁用）；34/35/36/39 仅输入 */
const ADC_POOL = [34, 35, 36, 39, 32, 33];
const INPUT_ONLY_PINS = new Set([34, 35, 36, 39]);

/** 通用数字池（避开 I2C 21/22 与 ADC 专用脚；32/33 作为数字备用） */
const DIGITAL_POOL = [4, 5, 13, 14, 16, 17, 18, 19, 23, 25, 26, 27, 2, 15, 32, 33];

export function allocatePins(moduleIds: string[]): AllocationResult {
  const used = new Set<number>([I2C_SDA, I2C_SCL]);
  const allocations: Record<string, ModuleAllocation> = {};
  const wiring: SchemeWiring[] = [];
  const errors: string[] = [];

  const takePin = (pool: number[], direction: PinDirection, owner: string): number | null => {
    const idx = pool.findIndex(
      (p) => !used.has(p) && (direction !== 'out' || !INPUT_ONLY_PINS.has(p))
    );
    if (idx === -1) {
      errors.push(`可用引脚耗尽，无法为 ${owner} 分配${direction === 'out' ? '输出' : ''}引脚，请减少模组数量`);
      return null;
    }
    const pin = pool[idx];
    used.add(pin);
    return pin;
  };

  for (const id of moduleIds) {
    const module = HARDWARE_CATALOG[id];
    if (!module || module.type === 'mcu') continue;

    const requirements = PIN_REQUIREMENTS[id] ?? [];
    const allocation: ModuleAllocation = { moduleId: id, pins: {}, macros: {} };
    allocations[id] = allocation;

    for (const req of requirements) {
      const gpio =
        req.bus === 'I2C'
          ? req.pin === 'SDA'
            ? I2C_SDA
            : I2C_SCL
          : req.bus === 'ADC'
            ? takePin(ADC_POOL, req.direction, `${module.name}.${req.pin}`)
            : takePin(DIGITAL_POOL, req.direction, `${module.name}.${req.pin}`);

      if (gpio === null) continue;
      allocation.pins[req.pin] = gpio;
      if (req.macro) allocation.macros[req.macro] = gpio;
      wiring.push({ from: `${id}.${req.pin}`, to: `esp32.GPIO${gpio}` });
    }
  }

  return { allocations, wiring, errors };
}
