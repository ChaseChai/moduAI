import type { HardwareModule } from '../types';

/**
 * ModuAI 标准化模组目录。
 *
 * 收录原则：
 *   1. 每个模组自带 规范字段（电压/总线/I2C 地址/依赖库）+ 关键词 + 固件代码模板；
 *   2. 新增模组只需在此登记，搜索、AI 解析、3D 场景、代码生成全部自动生效；
 *   3. 当前代码模板统一以 ESP32-WROOM 为主控目标（多主控适配见 ROADMAP M2）。
 *
 * 默认引脚约定（ESP32-WROOM，详见 docs/HARDWARE_SPEC.md）：
 *   GPIO4  DHT11 DATA     GPIO5/18  HC-SR04 TRIG/ECHO
 *   GPIO13 SG90 PWM       GPIO21/22 I2C 总线（OLED/LCD/BH1750/MPU6050 共用）
 *   GPIO23 继电器 IN      GPIO25    蜂鸣器       GPIO27 人体红外 OUT
 *   GPIO16 DHT22 DATA     GPIO17    DS18B20 DATA
 *   GPIO34 土壤湿度 AO    GPIO35    光敏 AO      GPIO36 MQ-2 AO    GPIO39 雨滴 AO
 *   GPIO14 火焰 DO        GPIO26    声音 DO
 *   GPIO33 按键           GPIO32    电位器 AO
 *   GPIO19/2/15 L298N ENA/IN1/IN2   GPIO19 WS2812 DATA（与 L298N 默认冲突，留待校验引擎）
 *   UART2(16/17) HC-05（与 DHT22/DS18B20 默认冲突，留待校验引擎）
 */
export const HARDWARE_CATALOG: Record<string, HardwareModule> = {
  // ============================================================
  // 主控 MCU
  // ============================================================
  esp32: {
    id: 'esp32',
    name: 'ESP32-WROOM',
    type: 'mcu',
    description: 'Wi-Fi / BLE 主控',
    icon: '🧠',
    color: '#1a1a1a',
    voltage: '3.3V',
    interfaces: ['GPIO', 'ADC', 'PWM', 'I2C', 'UART', 'SPI'],
    pins: ['3V3', 'GND', 'D4', 'D5', 'D13', 'D18', 'D21', 'D22', 'D23', 'D25', 'D27', 'RX0', 'TX0'],
    keywords: ['esp32', '主控', '单片机', 'wifi', '蓝牙', '联网', '远程', 'app'],
    code: {
      includes: ['#include <WiFi.h>'],
      globals: [
        '// Wi-Fi 配置（按需修改）',
        'const char* WIFI_SSID = "YOUR_SSID";',
        'const char* WIFI_PASSWORD = "YOUR_PASSWORD";',
      ],
      setup: [
        'Serial.begin(115200);',
        'WiFi.begin(WIFI_SSID, WIFI_PASSWORD);',
      ],
    },
  },

  // ============================================================
  // 环境传感器
  // ============================================================
  dht11: {
    id: 'dht11',
    name: 'DHT11',
    type: 'sensor',
    description: '温湿度传感器',
    icon: '🌡️',
    color: '#3b82f6',
    voltage: '3.3-5V',
    interfaces: ['GPIO'],
    libraries: ['DHT sensor library'],
    pins: ['VCC', 'DATA', 'GND'],
    keywords: ['温湿度', '温度', '湿度', 'dht', '大棚', '温室', '仓库', '环境监测'],
    code: {
      includes: ['#include <DHT.h>'],
      globals: ['#define DHT_PIN 4', '#define DHT_TYPE DHT11', 'DHT dht(DHT_PIN, DHT_TYPE);'],
      setup: ['dht.begin();'],
      loop: [
        'float temperature = dht.readTemperature();',
        'float humidity = dht.readHumidity();',
        'if (!isnan(temperature) && !isnan(humidity)) {',
        '  Serial.printf("温度: %.1f°C, 湿度: %.1f%%\\n", temperature, humidity);',
        '}',
      ],
    },
  },

  dht22: {
    id: 'dht22',
    name: 'DHT22',
    type: 'sensor',
    description: '高精度温湿度',
    icon: '🌡️',
    color: '#2563eb',
    voltage: '3.3-5V',
    interfaces: ['GPIO'],
    libraries: ['DHT sensor library'],
    pins: ['VCC', 'DATA', 'GND'],
    keywords: ['dht22', '高精度温湿度', '温湿度计', 'am2302'],
    code: {
      includes: ['#include <DHT.h>'],
      globals: ['#define DHT22_PIN 16', 'DHT dht22(DHT22_PIN, DHT22);'],
      setup: ['dht22.begin();'],
      loop: [
        'float t22 = dht22.readTemperature();',
        'float h22 = dht22.readHumidity();',
        'if (!isnan(t22) && !isnan(h22)) {',
        '  Serial.printf("[DHT22] %.1f°C / %.1f%%\\n", t22, h22);',
        '}',
      ],
    },
  },

  ds18b20: {
    id: 'ds18b20',
    name: 'DS18B20',
    type: 'sensor',
    description: '防水温度探头',
    icon: '🌊',
    color: '#0ea5e9',
    voltage: '3-5V',
    interfaces: ['OneWire'],
    libraries: ['OneWire', 'DallasTemperature'],
    pins: ['VCC', 'DATA', 'GND'],
    keywords: ['ds18b20', '水温', '防水温度', '探头', '液体温度', '鱼缸', '水温计'],
    code: {
      includes: ['#include <OneWire.h>', '#include <DallasTemperature.h>'],
      globals: [
        '#define ONE_WIRE_PIN 17',
        'OneWire oneWire(ONE_WIRE_PIN);',
        'DallasTemperature tempSensor(&oneWire);',
      ],
      setup: ['tempSensor.begin();'],
      loop: [
        'tempSensor.requestTemperatures();',
        'float waterTemp = tempSensor.getTempCByIndex(0);',
        'Serial.printf("探头温度: %.2f°C\\n", waterTemp);',
      ],
    },
  },

  'soil-moisture': {
    id: 'soil-moisture',
    name: '土壤湿度传感器',
    type: 'sensor',
    description: '电容式土壤检测',
    icon: '🌱',
    color: '#65a30d',
    voltage: '3.3-5V',
    interfaces: ['ADC'],
    pins: ['VCC', 'AO', 'GND'],
    keywords: ['土壤', '浇水', '植物', '盆栽', '缺水', '墒情', '种花', '菜园'],
    code: {
      globals: ['#define SOIL_PIN 34'],
      loop: [
        'int soilRaw = analogRead(SOIL_PIN);',
        '// 干/湿标定值需实测调整（0~4095）',
        'int soilPercent = map(soilRaw, 4095, 1500, 0, 100);',
        'soilPercent = constrain(soilPercent, 0, 100);',
        'Serial.printf("土壤湿度: %d%%\\n", soilPercent);',
      ],
    },
  },

  'light-sensor': {
    id: 'light-sensor',
    name: '光敏电阻模块',
    type: 'sensor',
    description: '环境光强检测',
    icon: '☀️',
    color: '#facc15',
    voltage: '3.3-5V',
    interfaces: ['ADC'],
    pins: ['VCC', 'AO', 'GND'],
    keywords: ['光照', '光敏', '亮度', '光线', '天黑', '光强', 'photosensitive'],
    code: {
      globals: ['#define LIGHT_PIN 35'],
      loop: [
        'int lightRaw = analogRead(LIGHT_PIN);',
        'Serial.printf("光照原始值: %d\\n", lightRaw);',
      ],
    },
  },

  'mq-2': {
    id: 'mq-2',
    name: 'MQ-2',
    type: 'sensor',
    description: '烟雾 / 可燃气检测',
    icon: '💨',
    color: '#94a3b8',
    voltage: '5V',
    interfaces: ['ADC'],
    pins: ['VCC', 'AO', 'DO', 'GND'],
    keywords: ['烟雾', '燃气', '煤气', '天然气', 'mq2', 'mq-2', '火灾', '气体', '厨房安全'],
    code: {
      globals: ['#define MQ2_PIN 36'],
      loop: [
        'int gasRaw = analogRead(MQ2_PIN);',
        '// 阈值需现场标定，ppm 换算需参考灵敏度曲线',
        'if (gasRaw > 2000) {',
        '  Serial.println("警告：检测到烟雾/可燃气浓度偏高！");',
        '}',
      ],
    },
  },

  'rain-sensor': {
    id: 'rain-sensor',
    name: '雨滴传感器',
    type: 'sensor',
    description: '降雨 / 水滴检测',
    icon: '🌧️',
    color: '#38bdf8',
    voltage: '3.3-5V',
    interfaces: ['ADC'],
    pins: ['VCC', 'AO', 'GND'],
    keywords: ['雨滴', '下雨', '降雨', '雨水', '淋雨', 'rain', '收衣服'],
    code: {
      globals: ['#define RAIN_PIN 39'],
      loop: [
        'int rainRaw = analogRead(RAIN_PIN);',
        'bool isRaining = rainRaw < 2000; // 阈值按实测调整',
        'if (isRaining) {',
        '  Serial.println("检测到降雨");',
        '}',
      ],
    },
  },

  // ============================================================
  // 安防 / 运动传感器
  // ============================================================
  'hc-sr04': {
    id: 'hc-sr04',
    name: 'HC-SR04',
    type: 'sensor',
    description: '超声波测距',
    icon: '📡',
    color: '#eab308',
    voltage: '5V',
    interfaces: ['GPIO'],
    pins: ['VCC', 'TRIG', 'ECHO', 'GND'],
    keywords: ['超声波', '测距', '距离', '避障', '水位', '液位', '车位', '接近'],
    code: {
      globals: ['#define TRIG_PIN 5', '#define ECHO_PIN 18'],
      setup: ['pinMode(TRIG_PIN, OUTPUT);', 'pinMode(ECHO_PIN, INPUT);'],
      loop: [
        'digitalWrite(TRIG_PIN, LOW);',
        'delayMicroseconds(2);',
        'digitalWrite(TRIG_PIN, HIGH);',
        'delayMicroseconds(10);',
        'digitalWrite(TRIG_PIN, LOW);',
        'long duration = pulseIn(ECHO_PIN, HIGH);',
        'float distance = duration * 0.034 / 2;',
        'Serial.printf("距离: %.1f cm\\n", distance);',
      ],
    },
  },

  pir: {
    id: 'pir',
    name: 'HC-SR501',
    type: 'sensor',
    description: '人体红外感应',
    icon: '🚶',
    color: '#22c55e',
    voltage: '4.5-12V',
    interfaces: ['GPIO'],
    pins: ['VCC', 'OUT', 'GND'],
    keywords: ['人体', '红外', '感应', '有人', '入侵', '防盗', '报警', '宿舍', 'motion', 'pir'],
    code: {
      globals: ['#define PIR_PIN 27'],
      setup: ['pinMode(PIR_PIN, INPUT);'],
      loop: [
        'bool motionDetected = digitalRead(PIR_PIN) == HIGH;',
        'if (motionDetected) {',
        '  Serial.println("检测到人体移动！");',
        '}',
      ],
    },
  },

  flame: {
    id: 'flame',
    name: '火焰传感器',
    type: 'sensor',
    description: '红外火焰检测',
    icon: '🔥',
    color: '#f97316',
    voltage: '3.3-5V',
    interfaces: ['GPIO'],
    pins: ['VCC', 'DO', 'GND'],
    keywords: ['火焰', '火苗', '着火', '火光', 'flame', '明火'],
    code: {
      globals: ['#define FLAME_PIN 14'],
      setup: ['pinMode(FLAME_PIN, INPUT);'],
      loop: [
        '// 模块检测到火焰时 DO 输出低电平',
        'if (digitalRead(FLAME_PIN) == LOW) {',
        '  Serial.println("警告：检测到火焰！");',
        '}',
      ],
    },
  },

  'sound-sensor': {
    id: 'sound-sensor',
    name: '声音传感器',
    type: 'sensor',
    description: '声音强度检测',
    icon: '🎤',
    color: '#a78bfa',
    voltage: '3.3-5V',
    interfaces: ['GPIO'],
    pins: ['VCC', 'DO', 'GND'],
    keywords: ['声音', '噪音', '分贝', '声响', '拍手', 'sound', '麦克风'],
    code: {
      globals: ['#define SOUND_PIN 26'],
      setup: ['pinMode(SOUND_PIN, INPUT);'],
      loop: [
        'if (digitalRead(SOUND_PIN) == HIGH) {',
        '  Serial.println("检测到声音");',
        '}',
      ],
    },
  },

  // ============================================================
  // I2C 数字传感器
  // ============================================================
  bh1750: {
    id: 'bh1750',
    name: 'BH1750',
    type: 'sensor',
    description: '数字光照度 (lux)',
    icon: '🔆',
    color: '#fbbf24',
    voltage: '3.3V',
    interfaces: ['I2C'],
    i2cAddress: '0x23',
    libraries: ['BH1750'],
    pins: ['VCC', 'GND', 'SCL', 'SDA'],
    keywords: ['bh1750', '照度', 'lux', '勒克斯', '数字光照'],
    code: {
      includes: ['#include <Wire.h>', '#include <BH1750.h>'],
      globals: ['BH1750 lightMeter(0x23);'],
      setup: ['Wire.begin();', 'lightMeter.begin();'],
      loop: [
        'float lux = lightMeter.readLightLevel();',
        'Serial.printf("光照度: %.1f lux\\n", lux);',
      ],
    },
  },

  mpu6050: {
    id: 'mpu6050',
    name: 'MPU6050',
    type: 'sensor',
    description: '六轴陀螺仪 / 加速度',
    icon: '🧭',
    color: '#818cf8',
    voltage: '3.3V',
    interfaces: ['I2C'],
    i2cAddress: '0x68',
    libraries: ['Adafruit MPU6050', 'Adafruit Unified Sensor'],
    pins: ['VCC', 'GND', 'SCL', 'SDA', 'INT'],
    keywords: ['陀螺仪', '加速度', '姿态', 'mpu6050', '平衡', '倾斜', '震动', '六轴', '运动检测'],
    code: {
      includes: ['#include <Wire.h>', '#include <Adafruit_MPU6050.h>', '#include <Adafruit_Sensor.h>'],
      globals: ['Adafruit_MPU6050 mpu;'],
      setup: ['Wire.begin();', 'if (!mpu.begin()) {', '  Serial.println("MPU6050 未找到");', '}'],
      loop: [
        'sensors_event_t a, g, temp;',
        'mpu.getEvent(&a, &g, &temp);',
        'Serial.printf("加速度 X:%.2f Y:%.2f Z:%.2f m/s²\\n", a.acceleration.x, a.acceleration.y, a.acceleration.z);',
      ],
    },
  },

  // ============================================================
  // 执行器
  // ============================================================
  sg90: {
    id: 'sg90',
    name: 'SG90',
    type: 'actuator',
    description: '微型舵机',
    icon: '⚙️',
    color: '#8b5cf6',
    voltage: '4.8-6V',
    interfaces: ['PWM'],
    pins: ['PWM', 'VCC', 'GND'],
    keywords: ['舵机', 'servo', '旋转', '角度', '开关门', '门锁', '云台', '机械臂', '喂食'],
    code: {
      includes: ['#include <ESP32Servo.h>'],
      globals: ['#define SERVO_PIN 13', 'Servo servo;'],
      setup: ['servo.attach(SERVO_PIN);', 'servo.write(0);'],
      loop: ['// servo.write(90);  // 按业务条件驱动舵机角度'],
    },
  },

  buzzer: {
    id: 'buzzer',
    name: '有源蜂鸣器',
    type: 'actuator',
    description: '声音报警',
    icon: '🔔',
    color: '#f97316',
    voltage: '3.3-5V',
    interfaces: ['GPIO'],
    pins: ['VCC', 'I/O', 'GND'],
    keywords: ['蜂鸣器', '报警', '警报', '提醒', '声音', 'buzzer', '响'],
    code: {
      globals: ['#define BUZZER_PIN 25'],
      setup: ['pinMode(BUZZER_PIN, OUTPUT);', 'digitalWrite(BUZZER_PIN, LOW);'],
      loop: ['// digitalWrite(BUZZER_PIN, HIGH);  // 触发报警时置高'],
    },
  },

  'dc-motor': {
    id: 'dc-motor',
    name: 'L298N + 直流电机',
    type: 'actuator',
    description: '电机驱动（调速/正反转）',
    icon: '🛞',
    color: '#64748b',
    voltage: '5-12V（电机供电）',
    interfaces: ['PWM', 'GPIO'],
    pins: ['ENA', 'IN1', 'IN2', '12V', 'GND', '5V'],
    keywords: ['电机', '马达', '小车', 'l298n', '直流电机', '风扇调速', '正反转', '机器人'],
    code: {
      globals: ['#define ENA_PIN 19', '#define IN1_PIN 2', '#define IN2_PIN 15'],
      setup: [
        'pinMode(ENA_PIN, OUTPUT);',
        'pinMode(IN1_PIN, OUTPUT);',
        'pinMode(IN2_PIN, OUTPUT);',
      ],
      loop: [
        'digitalWrite(IN1_PIN, HIGH);   // 正转',
        'digitalWrite(IN2_PIN, LOW);',
        'analogWrite(ENA_PIN, 200);     // 0~255 调速',
      ],
    },
  },

  neopixel: {
    id: 'neopixel',
    name: 'WS2812 灯环',
    type: 'actuator',
    description: '全彩 RGB 可编程灯珠',
    icon: '🌈',
    color: '#ec4899',
    voltage: '5V',
    interfaces: ['GPIO'],
    libraries: ['Adafruit NeoPixel'],
    pins: ['VCC', 'DIN', 'GND'],
    keywords: ['灯带', '灯环', 'rgb', 'ws2812', '氛围灯', '彩灯', '流水灯', 'neopixel', '灯光'],
    code: {
      includes: ['#include <Adafruit_NeoPixel.h>'],
      globals: ['#define LED_PIN 19', '#define LED_COUNT 12', 'Adafruit_NeoPixel strip(LED_COUNT, LED_PIN, NEO_GRB + NEO_KHZ800);'],
      setup: ['strip.begin();', 'strip.setBrightness(50);', 'strip.show();'],
      loop: [
        'strip.setPixelColor(0, strip.Color(255, 0, 0));',
        'strip.show();',
      ],
    },
  },

  relay: {
    id: 'relay',
    name: '继电器模块',
    type: 'module',
    description: '单路强电开关',
    icon: '⚡',
    color: '#ef4444',
    voltage: '5V（控制端）',
    interfaces: ['GPIO'],
    pins: ['VCC', 'GND', 'IN'],
    keywords: ['继电器', '浇水', '水泵', '灌溉', '电器', '插座', '灯', '风扇', '加热', '强电', '开关控制'],
    code: {
      globals: ['#define RELAY_PIN 23'],
      setup: ['pinMode(RELAY_PIN, OUTPUT);', 'digitalWrite(RELAY_PIN, LOW);'],
      loop: ['// digitalWrite(RELAY_PIN, HIGH);  // 满足条件时接通负载'],
    },
  },

  // ============================================================
  // 显示
  // ============================================================
  oled: {
    id: 'oled',
    name: '0.96" OLED',
    type: 'display',
    description: 'I2C 显示屏 128×64',
    icon: '📺',
    color: '#2b4c7e',
    voltage: '3.3-5V',
    interfaces: ['I2C'],
    i2cAddress: '0x3C',
    libraries: ['Adafruit SSD1306', 'Adafruit GFX Library'],
    pins: ['GND', 'VCC', 'SCL', 'SDA'],
    keywords: ['显示', '屏幕', 'oled', '可视化', '读数', '仪表盘', '界面'],
    code: {
      includes: [
        '#include <Wire.h>',
        '#include <Adafruit_GFX.h>',
        '#include <Adafruit_SSD1306.h>',
      ],
      globals: [
        '#define SCREEN_WIDTH 128',
        '#define SCREEN_HEIGHT 64',
        'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);',
      ],
      setup: [
        'if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {',
        '  Serial.println("OLED 初始化失败");',
        '}',
        'display.clearDisplay();',
        'display.setTextSize(1);',
        'display.setTextColor(SSD1306_WHITE);',
      ],
      loop: [
        'display.clearDisplay();',
        'display.setCursor(0, 0);',
        'display.println("ModuAI Ready");',
        'display.display();',
      ],
    },
  },

  lcd1602: {
    id: 'lcd1602',
    name: 'LCD1602',
    type: 'display',
    description: '字符液晶屏 16×2',
    icon: '🔤',
    color: '#16a34a',
    voltage: '5V',
    interfaces: ['I2C'],
    i2cAddress: '0x27',
    libraries: ['LiquidCrystal I2C'],
    pins: ['GND', 'VCC', 'SCL', 'SDA'],
    keywords: ['lcd', '1602', '液晶屏', '字符屏', 'lcd1602'],
    code: {
      includes: ['#include <Wire.h>', '#include <LiquidCrystal_I2C.h>'],
      globals: ['LiquidCrystal_I2C lcd(0x27, 16, 2);'],
      setup: ['lcd.init();', 'lcd.backlight();'],
      loop: ['lcd.setCursor(0, 0);', 'lcd.print("ModuAI Ready");'],
    },
  },

  // ============================================================
  // 通信
  // ============================================================
  'hc-05': {
    id: 'hc-05',
    name: 'HC-05',
    type: 'comm',
    description: '蓝牙串口透传',
    icon: '📶',
    color: '#3b82f6',
    voltage: '3.3V（逻辑电平）',
    interfaces: ['UART'],
    pins: ['VCC', 'GND', 'TXD', 'RXD'],
    keywords: ['蓝牙', 'bluetooth', 'hc-05', 'hc05', '串口', '手机控制', '无线控制'],
    code: {
      globals: ['// HC-05 接 UART2：RX2=GPIO16, TX2=GPIO17', 'HardwareSerial BTSerial(2);'],
      setup: ['BTSerial.begin(9600);'],
      loop: [
        'if (BTSerial.available()) {',
        '  Serial.write(BTSerial.read());   // 蓝牙 → 串口监视器',
        '}',
        'if (Serial.available()) {',
        '  BTSerial.write(Serial.read());   // 串口监视器 → 蓝牙',
        '}',
      ],
    },
  },

  // ============================================================
  // 人机输入
  // ============================================================
  button: {
    id: 'button',
    name: '轻触按键',
    type: 'input',
    description: '数字按键（带上拉）',
    icon: '🔘',
    color: '#e2e8f0',
    voltage: '3.3V',
    interfaces: ['GPIO'],
    pins: ['VCC', 'OUT', 'GND'],
    keywords: ['按键', '按钮', '开关', 'button', '门铃', '触发'],
    code: {
      globals: ['#define BUTTON_PIN 33'],
      setup: ['pinMode(BUTTON_PIN, INPUT_PULLUP);'],
      loop: [
        '// 另一端接 GND，按下为低电平',
        'if (digitalRead(BUTTON_PIN) == LOW) {',
        '  Serial.println("按键按下");',
        '}',
      ],
    },
  },

  potentiometer: {
    id: 'potentiometer',
    name: '电位器',
    type: 'input',
    description: '旋钮模拟量输入',
    icon: '🎛️',
    color: '#d4d4d8',
    voltage: '3.3V',
    interfaces: ['ADC'],
    pins: ['VCC', 'AO', 'GND'],
    keywords: ['电位器', '旋钮', '调节', '滑动变阻', 'potentiometer', '音量'],
    code: {
      globals: ['#define POT_PIN 32'],
      loop: [
        'int potRaw = analogRead(POT_PIN);',
        'int potPercent = map(potRaw, 0, 4095, 0, 100);',
        'Serial.printf("旋钮位置: %d%%\\n", potPercent);',
      ],
    },
  },

  // ============================================================
  // 基础无源器件（用于面包板实验，不参与 MCU 自动接线与固件生成）
  // ============================================================
  'resistor-220': {
    id: 'resistor-220',
    name: '220 Ω 直插电阻',
    type: 'passive',
    description: '1/4 W 碳膜电阻 · 红红棕金',
    icon: '〰️',
    color: '#d7bd8c',
    voltage: '220 Ω · 0.25 W · ±5%',
    interfaces: [],
    pins: ['1', '2'],
    keywords: ['电阻', '220欧', '220ω', '220r', '限流电阻', 'resistor'],
    code: {},
  },
  'resistor-1k': {
    id: 'resistor-1k',
    name: '1 kΩ 直插电阻',
    type: 'passive',
    description: '1/4 W 碳膜电阻 · 棕黑红金',
    icon: '〰️',
    color: '#d7bd8c',
    voltage: '1 kΩ · 0.25 W · ±5%',
    interfaces: [],
    pins: ['1', '2'],
    keywords: ['电阻', '1k', '1kω', '1000欧', '色环电阻', 'resistor'],
    code: {},
  },
  'resistor-10k': {
    id: 'resistor-10k',
    name: '10 kΩ 直插电阻',
    type: 'passive',
    description: '1/4 W 碳膜电阻 · 棕黑橙金',
    icon: '〰️',
    color: '#d7bd8c',
    voltage: '10 kΩ · 0.25 W · ±5%',
    interfaces: [],
    pins: ['1', '2'],
    keywords: ['电阻', '10k', '10kω', '10000欧', '上拉电阻', '反馈电阻'],
    code: {},
  },
  'resistor-1k-1w': {
    id: 'resistor-1k-1w',
    name: '1 kΩ 大功率电阻',
    type: 'passive',
    description: '1 W 碳膜电阻 · 棕黑红金',
    icon: '〰️',
    color: '#d7bd8c',
    voltage: '1 kΩ · 1 W · ±5%',
    interfaces: [],
    pins: ['1', '2'],
    keywords: ['1k1w', '1k 1w', '1w电阻', '1瓦电阻', '大功率电阻'],
    code: {},
  },
  'ceramic-cap-100nf': {
    id: 'ceramic-cap-100nf',
    name: '100 nF 陶瓷电容',
    type: 'passive',
    description: '0.1 µF · 104 标识 · 无极性',
    icon: '🔶',
    color: '#d99b35',
    voltage: '100 nF · 50 V',
    interfaces: [],
    pins: ['1', '2'],
    keywords: ['电容', '陶瓷电容', '瓷片电容', '100nf', '0.1uf', '104电容', '去耦电容'],
    code: {},
  },
  'electrolytic-cap-10uf': {
    id: 'electrolytic-cap-10uf',
    name: '10 µF 电解电容',
    type: 'passive',
    description: '小封装 · 25 V · 有极性',
    icon: '🔋',
    color: '#244c68',
    voltage: '10 µF · 25 V',
    interfaces: [],
    pins: ['+', '−'],
    keywords: ['电容', '电解电容', '10uf', '10µf', '10微法', '滤波电容'],
    code: {},
  },
  'electrolytic-cap-100uf': {
    id: 'electrolytic-cap-100uf',
    name: '100 µF 电解电容',
    type: 'passive',
    description: '中封装 · 25 V · 有极性',
    icon: '🔋',
    color: '#244c68',
    voltage: '100 µF · 25 V',
    interfaces: [],
    pins: ['+', '−'],
    keywords: ['电容', '电解电容', '100uf', '100µf', '100微法', '电源滤波'],
    code: {},
  },
  'electrolytic-cap-1000uf': {
    id: 'electrolytic-cap-1000uf',
    name: '1000 µF 电解电容',
    type: 'passive',
    description: '大封装 · 25 V · 有极性',
    icon: '🔋',
    color: '#244c68',
    voltage: '1000 µF · 25 V',
    interfaces: [],
    pins: ['+', '−'],
    keywords: ['电容', '电解电容', '1000uf', '1000µf', '1000微法', '大容量电容'],
    code: {},
  },

  // ============================================================
  // 实验搭建工具
  // ============================================================
  'breadboard-830': {
    id: 'breadboard-830',
    name: '830 孔面包板',
    type: 'prototyping',
    description: 'MB-102 · 630 元件孔 + 200 电源轨孔',
    icon: '▦',
    color: '#f8f7f2',
    voltage: '仅用于安全低压直流实验',
    interfaces: [],
    pins: ['A–J', '1–63', '+', '−'],
    keywords: ['面包板', '830孔', 'mb102', 'mb-102', '实验板', '插接板', 'breadboard'],
    code: {},
  },
};

/** 默认主控：AI 方案匹配到外围模组但没有主控时自动补上 */
export const DEFAULT_MCU_ID = 'esp32';
