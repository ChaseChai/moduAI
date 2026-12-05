/**
 * 3D 资产注册表 —— 成品硬件模型库的统一入口。
 *
 * 收录成品 GLB 模型时在此登记，Scene3D 即可自动加载；
 * 未登记的模组自动回退为光影方块，不影响任何功能。
 *
 * 资产规范见 public/models/README.md：
 * - 文件放入 public/models/，glTF 二进制（.glb）；
 * - 许可必须可再分发（CC0 / CC-BY / 自制），CC-BY 需填 credit；
 * - 建议 Draco 压缩 + 合理面数（详见规范文档）。
 */
export interface ModelAsset {
  /** public/ 下的文件路径，如 /models/esp32.glb */
  file: string;
  /** 统一缩放（不同来源模型尺寸差异较大，按视觉统一调整） */
  scale?: number;
  /** 绕 Y 轴旋转（弧度），用于校正朝向 */
  rotationY?: number;
  /** 许可证：CC0 / CC-BY / CC-BY-SA / 自制 */
  license: string;
  /** 署名（CC-BY 必填） */
  credit?: string;
  /** 来源页面（Sketchfab 等），便于溯源与合规核查 */
  sourceUrl?: string;
}

export const MODEL_REGISTRY: Record<string, ModelAsset> = {
  // 收录示例（将模型文件放入 public/models/ 后按此格式登记）：
  // esp32: {
  //   file: '/models/esp32.glb',
  //   scale: 1,
  //   license: 'CC-BY',
  //   credit: '作者名',
  //   sourceUrl: 'https://sketchfab.com/...',
  // },
};

export function getModelAsset(id: string): ModelAsset | undefined {
  return MODEL_REGISTRY[id];
}
