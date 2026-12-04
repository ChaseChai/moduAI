import type { HardwareModule } from '../types';

/**
 * ModuAI 标准化模组目录。
 * 每个模组自带：自然语言关键词（AI 匹配）+ 固件代码模板（代码生成）。
 * 新增模组只需在此登记，搜索、AI 解析、3D 场景、代码生成全部自动生效。
 *
 * 引脚分配约定（ESP32-WROOM）：
 *   DHT11 DATA → GPIO4    HC-SR04 TRIG → GPIO5  ECHO → GPIO18
 *   SG90 PWM   → GPIO13   OLED SDA → GPIO21  SCL → GPIO22（I2C 默认）
 *   RELAY IN   → GPIO23   BUZZER   → GPIO25   PIR OUT  → GPIO27
 */
export const HARDWARE_CATALOG: Record<string, HardwareModule> = {
  esp32: {
    id: 'esp32',
    name: 'ESP32-WROOM',
    type: 'mcu',
    description: 'Wi-Fi / BLE 主控',
    icon: '🧠',
    color: '#1a1a1a',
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

  dht11: {
    id: 'dht11',
    name: 'DHT11',
    type: 'sensor',
    description: '温湿度传感器',
    icon: '🌡️',
    color: '#3b82f6',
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

  'hc-sr04': {
    id: 'hc-sr04',
    name: 'HC-SR04',
    type: 'sensor',
    description: '超声波测距',
    icon: '📡',
    color: '#eab308',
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

  sg90: {
    id: 'sg90',
    name: 'SG90',
    type: 'actuator',
    description: '微型舵机',
    icon: '⚙️',
    color: '#8b5cf6',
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
    pins: ['VCC', 'I/O', 'GND'],
    keywords: ['蜂鸣器', '报警', '警报', '提醒', '声音', 'buzzer', '响'],
    code: {
      globals: ['#define BUZZER_PIN 25'],
      setup: ['pinMode(BUZZER_PIN, OUTPUT);', 'digitalWrite(BUZZER_PIN, LOW);'],
      loop: ['// digitalWrite(BUZZER_PIN, HIGH);  // 触发报警时置高'],
    },
  },

  oled: {
    id: 'oled',
    name: '0.96" OLED',
    type: 'display',
    description: 'I2C 显示屏',
    icon: '📺',
    color: '#2b4c7e',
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

  relay: {
    id: 'relay',
    name: '继电器模块',
    type: 'module',
    description: '单路强电开关',
    icon: '⚡',
    color: '#ef4444',
    pins: ['VCC', 'GND', 'IN'],
    keywords: ['继电器', '浇水', '水泵', '灌溉', '电器', '插座', '灯', '风扇', '加热', '强电', '开关控制'],
    code: {
      globals: ['#define RELAY_PIN 23'],
      setup: ['pinMode(RELAY_PIN, OUTPUT);', 'digitalWrite(RELAY_PIN, LOW);'],
      loop: ['// digitalWrite(RELAY_PIN, HIGH);  // 满足条件时接通负载'],
    },
  },
};

/** 默认主控：AI 方案匹配到外围模组但没有主控时自动补上 */
export const DEFAULT_MCU_ID = 'esp32';
