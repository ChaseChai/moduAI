/**
 * ModuAI 核心类型定义 —— 全项目唯一事实来源。
 * 数据层（data/catalog.ts）、逻辑层（api/、utils/）、表现层（components/）
 * 都必须从这里导入类型，禁止在局部重复定义。
 */

/** 模组功能分类 */
export type ModuleType =
  | 'mcu'      // 主控
  | 'sensor'   // 传感器
  | 'input'    // 人机输入（按键、电位器等）
  | 'actuator' // 执行器
  | 'display'  // 显示
  | 'comm'     // 通信
  | 'module'   // 其他功能模组（继电器等）
  | 'passive'  // 电阻、电容等无源器件
  | 'prototyping'; // 面包板等实验搭建工具

/** 标准化接口总线 —— 未来协议兼容校验引擎的基础 */
export type BusType =
  | 'GPIO'    // 数字 IO
  | 'ADC'     // 模拟输入
  | 'PWM'     // 脉宽调制
  | 'I2C'
  | 'UART'
  | 'SPI'
  | 'OneWire';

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

  // ---- 标准化规范字段 ----
  /** 工作电压，如 '3.3V' / '5V' / '3.3-5V' */
  voltage: string;
  /** 使用的接口总线 */
  interfaces: BusType[];
  /** I2C 地址（仅 I2C 设备），用于未来地址冲突检测 */
  i2cAddress?: string;
  /** 需要安装的 Arduino 库名称（Library Manager 检索名） */
  libraries?: string[];

  /** 物理引脚 */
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
  /** LLM 路径产出的结构化方案（规则引擎路径暂不提供） */
  scheme?: import('./scheme').Scheme;
}
