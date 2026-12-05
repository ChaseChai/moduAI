import { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { HARDWARE_CATALOG } from '../data/catalog';
import { parseDeviceCommand } from '../api/controlService';
import type { DeviceCommand } from '../types/device';

/** 传感器模拟读数配置（虚拟演示数据） */
const SENSOR_SIM: Record<string, { label: string; unit: string; base: number; spread: number; digits: number }> = {
  dht11: { label: '温度', unit: '°C', base: 25, spread: 3, digits: 1 },
  dht22: { label: '温度', unit: '°C', base: 25, spread: 2, digits: 1 },
  ds18b20: { label: '探头温度', unit: '°C', base: 26, spread: 2, digits: 2 },
  'soil-moisture': { label: '土壤湿度', unit: '%', base: 45, spread: 10, digits: 0 },
  'light-sensor': { label: '光照', unit: '', base: 2000, spread: 400, digits: 0 },
  bh1750: { label: '光照度', unit: 'lux', base: 350, spread: 80, digits: 0 },
  'hc-sr04': { label: '距离', unit: 'cm', base: 42, spread: 8, digits: 1 },
  'mq-2': { label: '气体读数', unit: '', base: 800, spread: 150, digits: 0 },
  'rain-sensor': { label: '雨滴读数', unit: '', base: 2800, spread: 300, digits: 0 },
  mpu6050: { label: '加速度 X', unit: 'm/s²', base: 0.2, spread: 0.5, digits: 2 },
  potentiometer: { label: '旋钮位置', unit: '%', base: 50, spread: 20, digits: 0 },
};

const BINARY_SIM: Record<string, { label: string; states: [string, string] }> = {
  pir: { label: '人体感应', states: ['无人', '有人'] },
  flame: { label: '火焰检测', states: ['正常', '有火焰'] },
  'sound-sensor': { label: '声音检测', states: ['安静', '有声音'] },
  button: { label: '按键', states: ['未按下', '按下'] },
};

/** 传感器模拟数据源：每 2 秒刷新一次 */
function useSimulatedValues(moduleIds: string[]) {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const tick = () => {
      const next: Record<string, string> = {};
      for (const id of moduleIds) {
        if (SENSOR_SIM[id]) {
          const s = SENSOR_SIM[id];
          const v = Math.max(0, s.base + (Math.random() - 0.5) * 2 * s.spread);
          next[id] = `${v.toFixed(s.digits)}${s.unit}`;
        } else if (BINARY_SIM[id]) {
          const b = BINARY_SIM[id];
          next[id] = Math.random() > 0.7 ? b.states[1] : b.states[0];
        }
      }
      setValues(next);
    };
    tick();
    const timer = setInterval(tick, 2000);
    return () => clearInterval(timer);
  }, [moduleIds]);

  return values;
}

export const ControlPanel = () => {
  const {
    selectedModuleIds,
    deviceStates,
    setDeviceState,
    deviceLog,
    appendDeviceLog,
  } = useStore();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const values = useSimulatedValues(selectedModuleIds);

  const applyCommand = (cmd: DeviceCommand) => {
    if (cmd.action === 'set_on') setDeviceState(cmd.moduleId, { on: Boolean(cmd.value) });
    if (cmd.action === 'set_angle') setDeviceState(cmd.moduleId, { angle: Number(cmd.value) });
    if (cmd.action === 'set_brightness') setDeviceState(cmd.moduleId, { brightness: Number(cmd.value) });
    if (cmd.action === 'read') {
      const state = deviceStates[cmd.moduleId] ?? {};
      appendDeviceLog(`📖 ${HARDWARE_CATALOG[cmd.moduleId].name} 当前状态：${JSON.stringify(state)}`);
      return;
    }
    appendDeviceLog(`🤖 ${cmd.reply}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setBusy(true);
    try {
      const result = await parseDeviceCommand(text, selectedModuleIds, deviceStates);
      if (result.ok) applyCommand(result.command);
      else appendDeviceLog(`❓ ${result.message}`);
    } finally {
      setBusy(false);
      setInput('');
    }
  };

  if (selectedModuleIds.length === 0) {
    return (
      <p className="p-6 text-gray-500 text-[13px] leading-relaxed">
        还没有设备。先在下方输入框让 AI 生成一套方案，组装完成后就能在这里控制虚拟组件。
      </p>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-auto p-4 flex flex-col gap-3">
        {/* 各模组的控制卡片 */}
        {selectedModuleIds.map((id) => {
          const m = HARDWARE_CATALOG[id];
          if (!m) return null;
          const device = deviceStates[id] ?? {};
          const isSensor = m.type === 'sensor' || m.type === 'input';
          const isMcu = m.type === 'mcu';

          return (
            <div key={id} className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] text-white font-medium">{m.icon} {m.name}</span>
                {isMcu && <span className="text-[11px] text-[#00f0ff]">● 在线</span>}
              </div>

              {isSensor && (
                <div className="text-[22px] font-light text-[#00f0ff] tabular-nums">
                  {values[id] ?? '—'}
                  <span className="ml-2 text-[11px] text-gray-500">
                    {SENSOR_SIM[id]?.label ?? BINARY_SIM[id]?.label ?? '读数'}（模拟）
                  </span>
                </div>
              )}

              {id === 'sg90' && (
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={180}
                    value={device.angle ?? 0}
                    onChange={(e) => setDeviceState(id, { angle: Number(e.target.value) })}
                    className="flex-1 accent-[#00f0ff]"
                  />
                  <span className="text-[13px] text-white tabular-nums w-12 text-right">{device.angle ?? 0}°</span>
                </div>
              )}

              {!isSensor && !isMcu && id !== 'sg90' && (
                <button
                  onClick={() => setDeviceState(id, { on: !device.on })}
                  className={`w-full py-2 rounded-lg text-[13px] font-medium transition-all border ${
                    device.on
                      ? 'bg-[#00f0ff]/20 border-[#00f0ff]/50 text-[#00f0ff]'
                      : 'bg-black/30 border-white/10 text-gray-400 hover:text-white hover:border-white/30'
                  }`}
                >
                  {device.on ? '● 运行中，点击关闭' : '○ 待机，点击开启'}
                </button>
              )}
            </div>
          );
        })}

        {/* 控制日志 */}
        {deviceLog.length > 0 && (
          <div className="mt-1 flex flex-col gap-1">
            {deviceLog.slice(-4).map((line, i) => (
              <p key={i} className="text-[12px] text-gray-400 leading-relaxed">{line}</p>
            ))}
          </div>
        )}
      </div>

      {/* 自然语言控制输入 */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-white/10">
        <div className="flex items-center gap-2 bg-black/40 border border-white/10 rounded-xl px-3 py-2 focus-within:border-[#00f0ff]/40 transition-colors">
          <span className="text-sm">🎙️</span>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="对设备说：把蜂鸣器打开 / 舵机转到90度"
            className="flex-1 bg-transparent outline-none text-[12px] text-white placeholder-gray-600"
            disabled={busy}
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="text-[12px] text-[#00f0ff] disabled:opacity-40"
          >
            {busy ? '…' : '发送'}
          </button>
        </div>
      </form>
    </div>
  );
};
