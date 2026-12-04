# ModuAI 模组规范与收录清单（Hardware Spec）

> 对应 README 的「概念标准化模组体系」。所有模组的机器可读定义位于 `src/data/catalog.ts`，
> 本文档是给人读的规范说明。新增模组时两者同步更新。

## 1. 模组描述规范（v1）

每个模组必须提供以下字段（类型定义见 `src/types/index.ts`）：

| 字段 | 含义 | 示例 |
|------|------|------|
| `id` | 全局唯一，kebab-case | `hc-sr04` |
| `name` | 型号或通用名 | `HC-SR04` |
| `type` | 功能分类 | `mcu` / `sensor` / `input` / `actuator` / `display` / `comm` / `module` |
| `voltage` | 工作电压 | `3.3-5V` |
| `interfaces` | 使用的总线 | `GPIO` / `ADC` / `PWM` / `I2C` / `UART` / `SPI` / `OneWire` |
| `i2cAddress` | I2C 地址（仅 I2C 设备必填） | `0x3C` |
| `libraries` | Arduino Library Manager 依赖库检索名 | `DHT sensor library` |
| `pins` | 物理引脚丝印 | `['VCC', 'TRIG', 'ECHO', 'GND']` |
| `keywords` | 自然语言匹配关键词（中文为主，含型号与英文别名） | `['超声波', '测距']` |
| `color` / `icon` | 3D 场景主题色与图标 | `#eab308` / `📡` |
| `code` | 固件代码模板（includes / globals / setup / loop 四段） | 见 catalog |

代码模板约定：
- 引脚一律用 `#define XXX_PIN n` 定义，不写魔法数字；
- `loop` 段只写采集/输出，**业务联动逻辑**由未来的联动规则层负责，不在模板里写死场景；
- 需要实测标定的阈值（土壤、MQ-2 等）必须加注释说明；
- 注释用中文，与生成代码的风格保持一致。

## 2. 当前收录清单（24 个）

### 主控（1）
| ID | 名称 | 说明 |
|----|------|------|
| `esp32` | ESP32-WROOM | Wi-Fi / BLE 主控（当前唯一代码生成目标，多主控适配见 ROADMAP M2） |

### 环境传感器（7）
| ID | 名称 | 电压 | 接口 | 默认引脚 |
|----|------|------|------|----------|
| `dht11` | DHT11 温湿度 | 3.3-5V | GPIO | DATA → 4 |
| `dht22` | DHT22 高精度温湿度 | 3.3-5V | GPIO | DATA → 16 |
| `ds18b20` | DS18B20 防水温度探头 | 3-5V | OneWire | DATA → 17 |
| `soil-moisture` | 电容式土壤湿度 | 3.3-5V | ADC | AO → 34 |
| `light-sensor` | 光敏电阻模块 | 3.3-5V | ADC | AO → 35 |
| `mq-2` | MQ-2 烟雾/可燃气 | 5V | ADC | AO → 36 |
| `rain-sensor` | 雨滴传感器 | 3.3-5V | ADC | AO → 39 |

### 安防 / 运动传感器（4）
| ID | 名称 | 电压 | 接口 | 默认引脚 |
|----|------|------|------|----------|
| `hc-sr04` | HC-SR04 超声波测距 | 5V | GPIO | TRIG → 5，ECHO → 18 |
| `pir` | HC-SR501 人体红外 | 4.5-12V | GPIO | OUT → 27 |
| `flame` | 火焰传感器 | 3.3-5V | GPIO | DO → 14 |
| `sound-sensor` | 声音传感器 | 3.3-5V | GPIO | DO → 26 |

### I2C 数字传感器（2）
| ID | 名称 | 接口 | I2C 地址 | 默认引脚 |
|----|------|------|----------|----------|
| `bh1750` | BH1750 数字光照度 | I2C | `0x23` | SDA → 21，SCL → 22 |
| `mpu6050` | MPU6050 六轴陀螺仪 | I2C | `0x68` | SDA → 21，SCL → 22 |

### 执行器（4）
| ID | 名称 | 电压 | 接口 | 默认引脚 |
|----|------|------|------|----------|
| `sg90` | SG90 微型舵机 | 4.8-6V | PWM | PWM → 13 |
| `buzzer` | 有源蜂鸣器 | 3.3-5V | GPIO | I/O → 25 |
| `dc-motor` | L298N + 直流电机 | 5-12V | PWM+GPIO | ENA → 19，IN1 → 2，IN2 → 15 |
| `neopixel` | WS2812 灯环 | 5V | GPIO（单线协议） | DIN → 19 |

### 强电开关（1）
| ID | 名称 | 接口 | 默认引脚 |
|----|------|------|----------|
| `relay` | 单路继电器 | GPIO | IN → 23 |

### 显示（2）
| ID | 名称 | 接口 | I2C 地址 | 默认引脚 |
|----|------|------|----------|----------|
| `oled` | 0.96" OLED 128×64 | I2C | `0x3C` | SDA → 21，SCL → 22 |
| `lcd1602` | LCD1602 字符屏 | I2C | `0x27` | SDA → 21，SCL → 22 |

### 通信（1）
| ID | 名称 | 接口 | 默认引脚 |
|----|------|------|----------|
| `hc-05` | HC-05 蓝牙串口 | UART | RX2 → 16，TX2 → 17 |

### 人机输入（2）
| ID | 名称 | 接口 | 默认引脚 |
|----|------|------|----------|
| `button` | 轻触按键 | GPIO（内部上拉） | OUT → 33 |
| `potentiometer` | 电位器旋钮 | ADC | AO → 32 |

## 3. 引脚分配原则（ESP32-WROOM）

- **ADC 采集只用 ADC1**（GPIO32/33/34/35/36/39）：ADC2 与 Wi-Fi 冲突，禁用；
- GPIO34/35/36/39 为**仅输入**，只能用于传感器，不能用于执行器；
- GPIO0/2/12/15 为 strapping 引脚，可作普通 IO 但需注意上电电平（L298N 的 IN1/IN2 用了 2/15，上电默认低电平输出，安全）；
- I2C 设备全部挂在统一总线 GPIO21(SDA)/22(SCL)，依靠地址区分；
- **已知默认冲突**（留给 M2 的兼容性校验引擎处理，属预期内测试用例）：
  - `neopixel` 与 `dc-motor` 的 ENA 同占 GPIO19；
  - `hc-05` 的 UART2（16/17）与 `dht22`、`ds18b20` 默认引脚冲突；
  - 若未来加入 DS3231 RTC（地址 `0x68`），将与 `mpu6050` 构成 I2C 地址冲突用例。

## 4. 后续收录方向

- **更多主控**：Arduino Uno / ESP8266 / STM32（需要代码模板按主控分派，属 M2 架构升级）
- **传感器**：BME280（I2C `0x76/0x77`）、CO₂（SGP30）、心率（MAX30102）、称重（HX711）
- **执行器**：28BYJ-48 步进 + ULN2003、无源蜂鸣器（tone 音乐）、振动马达
- **通信**：NRF24L01（SPI）、LoRa（SX1278）、GPS NEO-6M（UART）
- **3D 模型**：`public/models/<id>.glb`，命名与模组 id 一致（如 `hc-sr04.glb`）

## 5. 贡献流程

1. 在 `src/data/catalog.ts` 按上述规范登记模组；
2. 检查默认引脚不与已有模组冲突（冲突须在第 3 节记录）；
3. `npm run build && npm run lint` 通过后提交，提交信息用 `feat: add <模组名> module`；
4. 同步更新本文档第 2 节清单。
