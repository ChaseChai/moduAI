# 🧩 ModuAI：硬件开发的应用层 AI 工具
**The Application Layer for Hardware — Describe it. Build it. Use it.**

![Status](https://img.shields.io/badge/Status-Phase_1_Software-00f0ff?style=flat-square)
![AI](https://img.shields.io/badge/AI-Native-orange?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)

> **让硬件创意像做小程序一样简单。**
> 正如 AI 编程工具让非科班用户也能做出软件产品，ModuAI 要让普通人也能做出硬件产品。

## 📖 我们做什么

ModuAI 是一个**零硬件基础**的 AI 硬件开发工具：用户不需要通信、电路、物理、单片机知识，
只需用自然语言描述**应用层意图**（「我想要一个土壤干了就自动浇水的花盆」），
ModuAI 即可生成**可直接使用的硬件方案**——器件清单、防呆接线引导、固件、控制界面、联动规则，一键烧录，当场能用。

```
① 说想法          ② 看方案           ③ 照着接           ④ 点火用
对话输入        →  BOM 清单         →  分步接线引导     →  一键烧录
场景模板卡         （图/中文名/价格/      （2D 防呆图高亮）      配网向导
「帮我做个…」       购买链接）           接线错误校验         自动控制面板
                   AI 说人话讲解                            跑不通→AI 排障
```

**交付物不是工程文件，而是能用的产品**：烧录完成即得到一台已配网、带控制界面、联动规则生效的设备。

## 🚀 核心特性

* **🧠 应用层意图理解**：自然语言 → 结构化方案（Scheme JSON）。AI 生成严格约束在白名单模组库内，杜绝虚构器件与危险接法。
* **🛡️ 电气安全校验**：基于标准化模组规范（电压 / 接口总线 / I2C 地址），自动检测引脚冲突并给出改接建议。
* **🔌 防呆接线引导**：2D 接线图 + 分步高亮，每步一句话，照着接就行。
* **💻 固件自动生成**：数据驱动的代码生成器，输出包含依赖、引脚定义与联动逻辑的完整 Arduino/ESP32 固件。
* **📱 烧录即可用**（规划中）：Web Serial 一键烧录，按模组自动生成控制面板（读数卡片 / 开关 / 滑块），附 AI 排障向导。

## 🗺️ 三阶段演进

| 阶段 | 形态 | 内容 |
|------|------|------|
| **一：软件工具**（当前） | 应用层 AI 硬件工具 | 意图 → 方案 → 烧录 → 可用；BOM 导出第三方采购 |
| **二：模组套件** | 标准化模组 + 教学套件 | 合作代工轻资产；方案页一键下单配套套件 |
| **三：成品履约** | 傻瓜式成品生产与邮寄 | 按单生产（C2M），交付打样级功能成品 |

## ⚙️ 技术栈

* **前端**：React 19, TypeScript, Vite, Tailwind CSS v4, Zustand
* **3D 预览**：Three.js, @react-three/fiber, @react-three/drei（仅作方案预览，非电路编辑器）
* **AI**：OpenAI 兼容 LLM API（结构化 JSON 输出）+ 本地规则引擎降级
* **数据契约**：Scheme JSON（面向应用意图的声明式方案文件，借鉴 Wokwi diagram.json 思路）

## 🔧 快速开始

```bash
git clone https://github.com/ChaseChai/moduAI.git
cd moduAI
npm install
cp .env.example .env   # 可选：填入 LLM API Key，不填则使用内置规则引擎
npm run dev            # http://localhost:5173
```

3D 模型（可选）：将 `.glb` 文件放入 `public/models/`，以模组 id 命名（如 `esp32.glb`、`dht11.glb`、`oled.glb`），缺失时自动回退为光影方块。

## 📚 文档

| 文档 | 内容 |
|------|------|
| `docs/STRATEGY.md` | 项目论述（2026 修订）：定位、竞品矩阵、演进时间线、长期愿景 |
| `docs/DEV_PLAN.md` | 阶段一开发方案：四步动线、Scheme JSON 契约、M0–M4 里程碑 |
| `docs/HARDWARE_SPEC.md` | 模组规范与收录清单（24 个标准化模组）、引脚分配原则、贡献流程 |
| `docs/ROADMAP.md` | 迭代路线总览 |

## 🤝 贡献

新增硬件模组只需在 `src/data/catalog.ts` 按规范登记（关键词、电压、总线、代码模板），
搜索、AI 解析、代码生成自动生效。详见 `docs/HARDWARE_SPEC.md` 贡献流程。

## 👨‍💻 关于团队

**ModuAI** 由北京邮电大学本科生团队创立，致力于让硬件创新对所有人开放。

## 📄 开源协议

本项目软件部分遵循 [MIT License](LICENSE)。
第三方硬件生态（Arduino、M5Stack 等）商标权归属其各自公司所有。
