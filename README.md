# ModuAI

**用一句话，把硬件创意变成看得懂、能组装、可运行的产品原型。**

**Describe it. Assemble it. Run it — the application layer for hardware.**

![Status](https://img.shields.io/badge/Status-Software_Prototype-f5d90a?style=flat-square)
![Modules](https://img.shields.io/badge/Standard_Modules-24-60a5fa?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-4f8b73?style=flat-square)

> 正如 AI 编程工具让非科班用户也能做出软件产品，ModuAI 希望让普通人也能做出硬件产品。

## 项目构想

ModuAI 是一个**开源、面向零硬件基础用户的 AI 硬件设计平台**。用户不需要先学习通信、电路、物理或单片机，也不用在编辑器里手动分配引脚、连接线路，只需描述想实现的产品功能：

> 「宿舍有人闯入时蜂鸣器报警。」

AI 根据应用层意图自动完成模组选型、引脚分配、接线与固件生成，再通过直观的 3D 组装过程解释方案，并允许用户直接控制虚拟设备。

**交付目标不是一张专业电路图，而是一个普通人能够理解并继续做成实物的产品原型。**

## 使用方式

```text
说想法                看方案                 看组装               点火用
自然语言描述     →     AI 自动选型与接线  →   3D 分步组装动画  →   固件与虚拟设备控制
「帮我做一个……」      无需手动接引脚          看懂每个模组的作用      后续接入实物烧录
```

ModuAI 不是要求用户学习专业工具的电路编辑器，也不是强调自由拖拽的 3D 建模软件。**AI 负责底层搭建，用户专注于产品构想。**

## 当前已实现

- **自然语言生成方案**：支持 OpenAI 兼容的大模型接口；未配置 API Key 时，自动使用本地规则引擎，离线也能演示。
- **24 个标准化硬件模组**：覆盖 ESP32、环境传感器、人体红外、超声波、舵机、蜂鸣器、显示器、继电器等常用器件。
- **自动引脚与接线**：根据模组规范分配 GPIO、ADC 和 I2C，检查电压、引脚及总线冲突。
- **差异化 3D 硬件模型**：主控屏蔽罩、排针、传感器罩、蜂鸣器、舵机摆臂、屏幕等均有独立外观，不再只是统一色块。
- **3D 自动组装动画**：模组依次缓动落位，曲线线缆逐条生长，配合中文步骤说明。
- **可操作的 3D 场景**：手动旋转、平移、指针缩放，支持面包板孔阵、电源轨和运行状态反馈。
- **固件自动生成**：输出包含实际分配引脚、接线表和模组代码模板的 Arduino／ESP32 固件。
- **虚拟设备控制**：通过开关、滑块和自然语言指令控制虚拟组件，并查看模拟传感器读数与控制日志。
- **浅色工作台**：暖纸底色、简洁卡片和直观的模组库，降低专业工具带来的理解门槛。

> 当前版本是软件阶段的前端原型。虚拟控制用于演示产品逻辑，并不等同于真实电路仿真；实物烧录、采购与生产履约仍在后续路线中。

## 界面与交互

设计借鉴 Schematik 的清晰、友好表达，同时保持 ModuAI 自己的产品方向：

- 用户首先看到的是产品想法与硬件模组，而不是复杂原理图。
- 3D 元件保留真实硬件辨识度，但减少无意义的模型细节。
- 自动接线强调模组之间的功能关系，不要求用户理解电气符号。
- 运行状态直接反馈到 3D 组件、设备面板和控制日志。

## 快速开始

环境要求：Node.js 与 npm。

```bash
git clone https://github.com/ChaseChai/moduAI.git
cd moduAI
npm install
npm run dev
```

打开终端显示的本地地址，默认通常为 `http://localhost:5173`。

### 可选：接入大模型

```bash
cp .env.example .env
# Windows 也可使用：copy .env.example .env
```

在 `.env` 中配置：

```dotenv
VITE_LLM_API_KEY=your_api_key
VITE_LLM_BASE_URL=https://api.moonshot.cn/v1
VITE_LLM_MODEL=moonshot-v1-8k
```

以上变量位于前端构建环境，仅适合本地演示。公开部署时应通过服务端代理保护 API Key。不配置时自动使用本地规则引擎。

### 常用命令

```bash
npm run dev      # 启动开发环境
npm run lint     # 代码规范检查
npm run build    # TypeScript 检查与生产构建
npm run preview  # 预览生产构建
```

## 技术栈

- **应用层**：React 19、TypeScript、Vite、Tailwind CSS v4、Zustand
- **3D 场景**：Three.js、React Three Fiber、Drei
- **动画**：Framer Motion 与 Three.js 帧动画
- **AI 通道**：OpenAI 兼容 API + 本地规则降级
- **方案契约**：Scheme JSON，以标准化模组白名单约束 AI 输出
- **3D 资产**：当前使用程序化硬件模型，支持通过模型注册表接入成品 GLB 资产

## 3D 资产扩展

项目支持将成品 `.glb` 模型放入 `public/models/`，并在 `src/data/modelRegistry.ts` 中显式登记模组 ID、文件路径、缩放、朝向与许可证。

未登记或加载失败的模组会自动使用内置程序化模型，不影响方案生成与组装演示。收录第三方资产时必须确认允许再分发，并保留所需署名。

## 开发路线

### 阶段一：软件工具（当前）

- [x] Scheme JSON 契约、模组白名单与大模型双通道
- [x] 24 个标准模组与自动引脚分配、兼容性校验
- [x] 3D 模组库、自动组装动画与虚拟设备控制
- [ ] BOM 器件清单生成与采购信息
- [ ] `when / then` 联动规则编译为可运行固件
- [ ] 更易懂的分步接线与防呆引导
- [ ] Web Serial 烧录、串口日志与 AI 排障
- [ ] 更完整的成品 GLB 资产库、方案保存与分享

### 阶段二：标准化模组套件

在软件生态验证后，引入标准化硬件模组和配套套件，使用户可以按方案快速完成实物搭建，减少采购、接线与组装门槛。

### 阶段三：成品生产与交付

进一步连接装配、烧录、质检和邮寄能力，让不会硬件开发的用户也能从一句产品构想获得打样级功能成品。硬件生产优先采用合作方式，不在软件验证前投入重资产。

## 文档

| 文档 | 内容 |
|------|------|
| [`docs/STRATEGY.md`](docs/STRATEGY.md) | 产品定位、竞品分析与长期构想 |
| [`docs/DEV_PLAN.md`](docs/DEV_PLAN.md) | 软件阶段开发方案与 Scheme JSON 契约 |
| [`docs/HARDWARE_SPEC.md`](docs/HARDWARE_SPEC.md) | 模组规范、电气信息与贡献流程 |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | 里程碑与迭代进度 |

## 参与贡献

可以从以下方向开始：

1. **收录硬件模组**：在 `src/data/catalog.ts` 中登记关键词、电压、接口、引脚和固件模板。
2. **补充 3D 资产**：提交许可清晰的 GLB 模型，或改进内置程序化模型。
3. **增强方案引擎**：改进引脚分配、兼容校验、BOM 与联动规则编译。
4. **优化新手体验**：让方案解释、组装引导和错误提示更容易理解。

工程约定与详细流程见 `docs/HARDWARE_SPEC.md` 和 `docs/ROADMAP.md`。

## 开源协议

软件部分遵循 [MIT License](LICENSE)。第三方硬件、模型、品牌与商标的权利归各自所有者所有；使用第三方资产时请遵循其原始许可证。
