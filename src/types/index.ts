/**
 * ModuAI 核心类型定义 —— 全项目唯一事实来源。
 * 数据层（data/catalog.ts）、逻辑层（api/、utils/）、表现层（components/）
 * 都必须从这里导入类型，禁止在局部重复定义。
 */

/** 模组功能分类 */
export type ModuleType = 'mcu' | 'sensor' | 'actuator' | 'display' | 'module';

/** 单个模组的固件代码模板（数据驱动代码生成的原料） */
export interface ModuleCodeTemplate {
  /** #include 依赖 */
  includes?: string[];
  /** 引脚定义、对象实例化等全局片段 */
  globals?: string[];
  /** setup() 内的初始化语句 */
  setup?: string[];
  /** loop() 内的周期逻辑 */
  loop?: string[];
}

/** 一个标准化硬件模组的完整描述 */
export interface HardwareModule {
  id: string;
  name: string;
  type: ModuleType;
  description: string;
  icon: string;
  /** 3D 场景中的主题色 */
  color: string;
  pins: string[];
  /** 自然语言关键词，供本地规则引擎 / LLM 匹配 */
  keywords: string[];
  /** 固件代码模板 */
  code: ModuleCodeTemplate;
}

/** AI 需求解析引擎的输出：思考过程 + 模组清单 + 固件代码 */
export interface HardwareScheme {
  thoughtProcess: string;
  moduleIds: string[];
  code: string;
}
