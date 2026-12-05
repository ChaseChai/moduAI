/**
 * Scheme JSON —— ModuAI 的声明式方案文件（数据契约）。
 *
 * 面向「应用意图」而非「电路」：模组 + 接线 + 联动规则 + 控制界面。
 * 固件不在此文件中，由 codeGenerator 根据模组与规则在本地生成。
 *
 * LLM 的输出、方案引擎的输入、URL 分享序列化，统一使用此结构。
 */

/** 一条接线：模组 id + 引脚丝印，如 { from: "soil-moisture.AO", to: "esp32.GPIO34" } */
export interface SchemeWiring {
  from: string;
  to: string;
}

/** 一条场景联动规则（自然语言表达式，由规则编译器转成 if 代码） */
export interface SchemeRule {
  when: string;
  then: string;
}

/** 控制面板控件类型 */
export type SchemeUIType = 'gauge' | 'button' | 'slider' | 'text';

/** 控制面板的一个控件 */
export interface SchemeUI {
  type: SchemeUIType;
  /** 数据来源（gauge/text），如 soilPercent */
  source?: string;
  /** 触发动作（button/slider），如 relay.toggle */
  action?: string;
  label?: string;
  min?: number;
  max?: number;
}

/** 一份完整的应用层硬件方案 */
export interface Scheme {
  /** 方案名，如「阳台自动浇水」 */
  name: string;
  /** 用户的原始意图描述 */
  intent: string;
  /** 白名单模组 id 列表（必须全部存在于 HARDWARE_CATALOG） */
  modules: string[];
  wiring: SchemeWiring[];
  rules: SchemeRule[];
  ui: SchemeUI[];
}
