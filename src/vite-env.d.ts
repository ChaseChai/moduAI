/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** OpenAI 兼容 API 密钥（不配置则使用本地规则引擎） */
  readonly VITE_LLM_API_KEY?: string;
  /** OpenAI 兼容端点，默认 https://api.moonshot.cn/v1 */
  readonly VITE_LLM_BASE_URL?: string;
  /** 模型名，默认 moonshot-v1-8k */
  readonly VITE_LLM_MODEL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
