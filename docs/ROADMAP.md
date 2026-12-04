# ModuAI 开发路线（Phase 1 细化）

> 对齐 README 的三阶段愿景。本文档把 **阶段一：Web 端软硬整装模拟器** 拆解为可执行的迭代，
> 每条任务都标注了对应的代码落点。完成标准：路演可用的完整闭环 Demo。

## 当前架构（重构后）

```
src/
├── types/index.ts        # 唯一类型事实来源（HardwareModule / HardwareScheme / ModuleCodeTemplate）
├── data/catalog.ts       # 标准化模组目录：关键词 + 引脚 + 固件代码模板，新增模组只改这里
├── utils/codeGenerator.ts# 数据驱动代码生成：按 主控→传感→执行→显示 装配、去重
├── api/llmService.ts     # AI 需求解析引擎（当前=本地规则引擎，预留 LLM 替换点）
├── store/useStore.ts     # Zustand：选中模组 / AI 分析状态
└── components/           # 纯表现层：Scene3D / LeftPanel / RightPanel / AIPromptBar
```

核心链路已打通：**自然语言输入 → 规则引擎拆解 → 自动选中模组 → 3D 场景更新 → 实时生成固件代码**。

---

## M1：核心体验打磨（1~2 周，路演前必做）

| # | 任务 | 落点 | 验收标准 |
|---|------|------|----------|
| 1 | 接入真实 LLM API（Kimi / DeepSeek），规则引擎降级兜底 | `api/llmService.ts` 的 `TODO(LLM)` | 输入任意口语化需求，返回结构化 JSON 并正确选中模组 |
| 2 | 模组 3D 模型接入 `.glb`，光影方块降级兜底 | `Scene3D.tsx` + `public/models/` | esp32/dht11/oled 有真实模型，缺失时自动回退 |
| 3 | 传感器→执行器的条件联动代码生成（如 检测到人体→蜂鸣器响） | `data/catalog.ts` 模板 + `codeGenerator.ts` 增加联动规则表 | 「宿舍报警器」场景生成带 `if` 联动的完整代码，而非注释占位 |
| 4 | 代码复制/导出为 `.ino` 文件 | `RightPanel.tsx` | 一键下载 `.ino`，Arduino IDE 可直接编译 |

## M2：仿真工作台深化（2~4 周）

| # | 任务 | 落点 | 验收标准 |
|---|------|------|----------|
| 5 | 模组自由拖拽摆放（替换现在的环形自动排布） | `Scene3D.tsx` + store 增加位置状态 | 拖拽落点持久化，刷新不丢（localStorage） |
| 6 | 引脚连线可视化（磁吸/接线拓扑） | 新增 `components/Wiring.tsx`，catalog 增加引脚映射 | 选中两个模组自动画出兼容连线，冲突引脚标红 |
| 7 | 协议兼容性校验引擎（I2C 地址冲突、GPIO 占用检测） | `utils/compatibility.ts` | 两个模组抢同一 GPIO 时给出警告与改接建议 |
| 8 | bundle 代码分割（Three.js 懒加载） | `vite.config.ts` + 动态 import | 首屏 chunk < 500 kB |

## M3：平台化准备（阶段一收尾）

| # | 任务 | 说明 |
|---|------|------|
| 9 | 模组目录外置为 JSON / 远程配置 | 社区贡献模组的入口，对应阶段二的 UGC 生态 |
| 10 | 方案分享链接（状态序列化进 URL） | 路演传播利器：一条链接还原整个方案 |
| 11 | 用户系统与方案云保存（后端 API） | 可接入 kimix 后端开发能力 |
| 12 | 英文 i18n | README 已双语，UI 跟进，面向开源社区 |

## 阶段二/三（对齐 README，不展开）

- **阶段二**：高校科创教具 + 概念模组套件（合作代工）+ UGC 社区
- **阶段三**：API/SDK 开放、PCBA 敏捷打样、企业物联网对接

---

## 工程约定

- 新增模组：只在 `data/catalog.ts` 登记（关键词、引脚、代码模板），搜索/AI/3D/代码生成自动生效
- 类型一律从 `src/types/index.ts` 导入，禁止局部重复定义
- 提交信息遵循 Conventional Commits（`feat:` / `fix:` / `docs:` / `refactor:`）
