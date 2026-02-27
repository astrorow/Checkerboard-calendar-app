/**
 * 视觉系统：设计令牌、五行颜色、阴阳样式。
 * 所有 UI 颜色必须从此模块通过函数获取，不得写死颜色或直接访问令牌对象。
 */

import type { FiveElement, YinYang } from "../calendarMapping";

export type { FiveElement, YinYang };

// ============================================================================
// 设计令牌（组件仅通过下方函数访问，不直接引用）
// ============================================================================

export const DESIGN_TOKENS = {
  fiveElement: {
    primary: {
      "木": "#2E8B57",
      "火": "#D94F04",
      "土": "#C2A14A",
      "金": "#B0B0B0",
      "水": "#1E4D8F",
    } as Record<FiveElement, string>,
    background: {
      "木": "#E8F5E9",
      "火": "#FFEBEE",
      "土": "#FFF8E1",
      "金": "#FAFAFA",
      "水": "#E3F2FD",
    } as Record<FiveElement, string>,
  },
  yinYang: {
    "阳": "solid" as const,
    "阴": "outline" as const,
  } as Record<YinYang, "solid" | "outline">,
  resonance: {
    glowOpacity: 0.4,
    borderWidth: "2px",
  },
  neutral: {
    background: "#fafafa",
    mutedText: "#666666",
    subtleBackground: "#f5f5f5",
    tagBackground: "#eeeeee",
    tagBorder: "#e0e0e0",
  },
} as const;

/** 安全默认色（未知五行时使用） */
const FALLBACK_COLOR = "#999999";

/** 阴阳标记样式类型 */
export type YinYangMarkerStyle = "solid" | "outline";

/** 默认阴阳样式（未知时使用） */
const FALLBACK_YIN_YANG_STYLE: YinYangMarkerStyle = "solid";

// ============================================================================
// 对外 API（唯一允许的访问方式）
// ============================================================================

export function getFiveElementColor(element: FiveElement): string {
  _assertFiveElementExhaustive(element);
  return DESIGN_TOKENS.fiveElement.primary[element] ?? FALLBACK_COLOR;
}

export function getFiveElementBackground(element: FiveElement): string {
  _assertFiveElementExhaustive(element);
  return DESIGN_TOKENS.fiveElement.background[element] ?? FALLBACK_COLOR;
}

export function getYinYangStyle(yinYang: YinYang): YinYangMarkerStyle {
  const style = DESIGN_TOKENS.yinYang[yinYang];
  if (style !== undefined) return style;
  return FALLBACK_YIN_YANG_STYLE;
}

/** 共振高亮透明度 */
export function getResonanceGlowOpacity(): number {
  return DESIGN_TOKENS.resonance.glowOpacity;
}

/** 共振边框宽度 */
export function getResonanceBorderWidth(): string {
  return DESIGN_TOKENS.resonance.borderWidth;
}

/** 中性背景（日期层等） */
export function getNeutralBackground(): string {
  return DESIGN_TOKENS.neutral.background;
}

/** 次要文字颜色 */
export function getMutedTextColor(): string {
  return DESIGN_TOKENS.neutral.mutedText;
}

/** 节气层等浅灰背景 */
export function getSubtleBackground(): string {
  return DESIGN_TOKENS.neutral.subtleBackground;
}

/** 标签背景（如「调节日」「节气首日」） */
export function getTagBackground(): string {
  return DESIGN_TOKENS.neutral.tagBackground;
}

/** 标签边框/首日背景 */
export function getTagBorderColor(): string {
  return DESIGN_TOKENS.neutral.tagBorder;
}

/**
 * 将 hex 转为 rgba(..., alpha)，用于共振光晕等。
 * 与视觉系统联动，避免写死黑色。
 */
export function hexToRgba(hex: string, alpha: number): string {
  const n = hex.replace(/^#/, "");
  if (n.length !== 6) return `rgba(0,0,0,${alpha})`;
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/** 共振光晕颜色：使用空间五行主色 + resonance.glowOpacity */
export function getResonanceGlowColor(hexColor: string): string {
  return hexToRgba(hexColor, DESIGN_TOKENS.resonance.glowOpacity);
}

// ============================================================================
// Exhaustiveness：新增五行时此处未覆盖会报错
// ============================================================================

/** 穷举检查：若算法层新增五行而未在此处补 case，default 分支会触发 never 类型错误 */
function _assertFiveElementExhaustive(element: FiveElement): void {
  switch (element) {
    case "木":
    case "火":
    case "土":
    case "金":
    case "水":
      return;
    default: {
      const _: never = element;
      return;
    }
  }
}
