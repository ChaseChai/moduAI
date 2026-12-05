/** 虚拟设备状态与控制指令（前端演示用） */

/** 单个虚拟模组的运行状态 */
export interface DeviceState {
  /** 开关量：继电器 / 蜂鸣器 / 电机 / 灯环 / 屏幕 */
  on?: boolean;
  /** 舵机角度 0–180 */
  angle?: number;
  /** 亮度 0–100 */
  brightness?: number;
  /** 屏幕显示文本 */
  text?: string;
}

/** AI 解析出的设备控制指令 */
export interface DeviceCommand {
  moduleId: string;
  action: 'set_on' | 'set_angle' | 'set_brightness' | 'read';
  value?: number | boolean;
  /** 给用户的自然语言反馈 */
  reply: string;
}
