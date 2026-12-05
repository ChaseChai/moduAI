import { HARDWARE_CATALOG } from '../data/catalog';

export interface CompatibilityReport {
  /** 阻断性问题（必须解决，如 I2C 地址冲突） */
  errors: string[];
  /** 提示性建议（如电平转换） */
  warnings: string[];
}

/**
 * 兼容性校验器 v1：I2C 地址冲突 + 电平匹配提示。
 * 引脚占用冲突由 pinAllocator 在分配阶段消除（见 AllocationResult.errors）。
 */
export function checkCompatibility(moduleIds: string[]): CompatibilityReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  const modules = moduleIds
    .map((id) => HARDWARE_CATALOG[id])
    .filter(Boolean);

  // ---- I2C 地址冲突 ----
  const byAddress = new Map<string, string[]>();
  for (const m of modules) {
    if (m.i2cAddress) {
      const list = byAddress.get(m.i2cAddress) ?? [];
      list.push(m.name);
      byAddress.set(m.i2cAddress, list);
    }
  }
  for (const [address, names] of byAddress) {
    if (names.length > 1) {
      errors.push(
        `I2C 地址冲突：${names.join(' 与 ')} 都使用地址 ${address}，` +
        `挂在同一总线上会互相干扰，请去掉其中一个或改用其他型号`
      );
    }
  }

  // ---- 电平匹配提示（ESP32 为 3.3V 逻辑）----
  for (const m of modules) {
    if (m.type === 'mcu') continue;
    const logicIs5VOnly = m.voltage.includes('5V') && !m.voltage.includes('3.3');
    const usesLogicBus = m.interfaces.some((b) =>
      ['GPIO', 'I2C', 'UART', 'OneWire'].includes(b)
    );
    if (logicIs5VOnly && usesLogicBus) {
      warnings.push(
        `${m.name} 为 ${m.voltage} 器件：与 ESP32（3.3V 逻辑）连接时，请确认模块自带电平兼容，` +
        `否则需在信号线上加电平转换（尤其 5V 输出到 MCU 输入的方向）`
      );
    }
  }

  // ---- ADC 精度提示 ----
  const adcModules = modules.filter((m) => m.interfaces.includes('ADC'));
  if (adcModules.length > 3) {
    warnings.push('本方案使用多路模拟采集：注意 ADC 参考电压与供电稳定性，读数波动大时可加软件滤波');
  }

  return { errors, warnings };
}
