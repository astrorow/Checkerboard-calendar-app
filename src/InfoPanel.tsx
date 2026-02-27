/**
 * InfoPanel：基于 ExplainPointResult 的纯展示三层结构组件。
 * 不调用任何 calendarMapping / spiral 函数，仅通过 props 接收数据。
 * 类型唯一来源于 explainPoint，禁止在此处重定义。
 */

import React from "react";
import "./InfoPanel.css";
import type { ExplainPointResult } from "./explainPoint";
import type { FiveElement, YinYang } from "./visualSystem";
import {
  getFiveElementColor,
  getFiveElementBackground,
  getYinYangStyle,
  getResonanceBorderWidth,
  getResonanceGlowColor,
  getNeutralBackground,
  getMutedTextColor,
  getSubtleBackground,
  getTagBackground,
  getTagBorderColor,
} from "./visualSystem";

const FIVE_ELEMENTS: FiveElement[] = ["木", "火", "土", "金", "水"];

// ============================================================================
// 验证函数（入口调用，无效数据不渲染）
// ============================================================================

export function validateInfoPanelData(data: ExplainPointResult): boolean {
  if (data == null || typeof data !== "object") {
    console.error("validateInfoPanelData: data 不存在或非对象");
    return false;
  }

  const has = (v: unknown) => v != null && v !== "";

  const dl = data.dateLayer;
  if (!dl || typeof dl !== "object") {
    console.error("validateInfoPanelData: dateLayer 缺失");
    return false;
  }
  if (!has(dl.gregorianDate)) {
    console.error("validateInfoPanelData: dateLayer.gregorianDate 缺失");
    return false;
  }
  if (!has(dl.ganzhi)) {
    console.error("validateInfoPanelData: dateLayer.ganzhi 缺失");
    return false;
  }
  if (typeof dl.lunarDate !== "string") {
    console.error("validateInfoPanelData: dateLayer.lunarDate 应为 string");
    return false;
  }
  if (typeof dl.isAdjustmentDay !== "boolean") {
    console.error("validateInfoPanelData: dateLayer.isAdjustmentDay 应为 boolean");
    return false;
  }

  const st = data.solarTermLayer;
  if (!st || typeof st !== "object") {
    console.error("validateInfoPanelData: solarTermLayer 缺失");
    return false;
  }
  if (st.solarTerm !== null && typeof st.solarTerm !== "string") {
    console.error("validateInfoPanelData: solarTermLayer.solarTerm 应为 string | null");
    return false;
  }
  if (st.solarTermIndex !== null && (typeof st.solarTermIndex !== "number" || st.solarTermIndex < 0 || st.solarTermIndex > 23)) {
    console.error("validateInfoPanelData: solarTermLayer.solarTermIndex 应为 0–23 或 null");
    return false;
  }
  const tp = st.termPosition;
  if (typeof tp !== "number" || tp < 0 || tp > 2) {
    console.error("validateInfoPanelData: solarTermLayer.termPosition 应为 0、1 或 2");
    return false;
  }

  const fe = data.fiveElementLayer;
  if (!fe || typeof fe !== "object") {
    console.error("validateInfoPanelData: fiveElementLayer 缺失");
    return false;
  }
  if (!FIVE_ELEMENTS.includes(fe.timePrimary)) {
    console.error("validateInfoPanelData: fiveElementLayer.timePrimary 不在五行范围内");
    return false;
  }
  if (!FIVE_ELEMENTS.includes(fe.timeSecondary)) {
    console.error("validateInfoPanelData: fiveElementLayer.timeSecondary 不在五行范围内");
    return false;
  }
  if (fe.yinYang !== "阳" && fe.yinYang !== "阴") {
    console.error("validateInfoPanelData: fiveElementLayer.yinYang 应为 阳 或 阴");
    return false;
  }
  if (!FIVE_ELEMENTS.includes(fe.spatialElement)) {
    console.error("validateInfoPanelData: fiveElementLayer.spatialElement 不在五行范围内");
    return false;
  }
  if (typeof fe.isResonant !== "boolean") {
    console.error("validateInfoPanelData: fiveElementLayer.isResonant 应为 boolean");
    return false;
  }

  return true;
}

// ============================================================================
// 第一层：日期层
// ============================================================================

export interface DateLayerProps {
  gregorianDate: string;
  ganzhi: string;
  lunarDate: string;
  isAdjustmentDay: boolean;
}

export const DateLayer = React.memo(function DateLayer({
  gregorianDate,
  ganzhi,
  lunarDate,
  isAdjustmentDay,
}: DateLayerProps): React.ReactElement {
  const neutralBg = getNeutralBackground();
  const mutedColor = getMutedTextColor();
  const tagBg = getTagBackground();

  return (
    <section
      className="layer-date"
      style={{ backgroundColor: neutralBg }}
    >
      <div className="date-gregorian">{gregorianDate}</div>
      <div className="date-ganzhi">{ganzhi}</div>
      <div className="date-lunar" style={{ color: mutedColor }}>
        {lunarDate}
      </div>
      {isAdjustmentDay && (
        <div
          className="date-adjustment"
          style={{ backgroundColor: tagBg }}
        >
          调节日
        </div>
      )}
    </section>
  );
});

// ============================================================================
// 第二层：节气层
// ============================================================================

export interface SolarTermLayerProps {
  solarTerm: string | null;
  termPosition: number;
}

export const SolarTermLayer = React.memo(function SolarTermLayer({
  solarTerm,
  termPosition,
}: SolarTermLayerProps): React.ReactElement {
  const isFirstDay = termPosition === 0;
  const subtleBg = getSubtleBackground();
  const mutedColor = getMutedTextColor();
  const tagBorder = getTagBorderColor();

  return (
    <section
      className="layer-solar-term"
      style={{ backgroundColor: subtleBg }}
    >
      <div className="solar-term-name">
        {solarTerm != null ? solarTerm : "无节气信息"}
      </div>
      {solarTerm != null && (
        <>
          <div
            className="solar-term-position"
            style={{ color: mutedColor }}
          >
            节气第 {termPosition + 1} 天
          </div>
          {isFirstDay && (
            <div
              className="solar-term-first"
              style={{ backgroundColor: tagBorder }}
            >
              节气首日
            </div>
          )}
        </>
      )}
    </section>
  );
});

// ============================================================================
// 第三层：五行层
// ============================================================================

export interface FiveElementLayerProps {
  timePrimary: FiveElement;
  timeSecondary: FiveElement;
  yinYang: YinYang;
  spatialElement: FiveElement;
  isResonant: boolean;
}

export const FiveElementLayer = React.memo(function FiveElementLayer({
  timePrimary,
  timeSecondary,
  yinYang,
  spatialElement,
  isResonant,
}: FiveElementLayerProps): React.ReactElement {
  const primaryColor = getFiveElementColor(timePrimary);
  const background = getFiveElementBackground(timePrimary);
  const yinYangStyle = getYinYangStyle(yinYang);
  const borderWidth = getResonanceBorderWidth();
  const spatialColor = getFiveElementColor(spatialElement);
  const glowColor = getResonanceGlowColor(spatialColor);
  const mutedColor = getMutedTextColor();

  const style: React.CSSProperties = {
    color: primaryColor,
    backgroundColor: background,
  };

  if (isResonant) {
    style.borderWidth = borderWidth;
    style.borderStyle = "solid";
    style.borderColor = spatialColor;
    style.boxShadow = `0 0 12px ${glowColor}`;
  }

  return (
    <section className="layer-five-element" style={style}>
      <div className="five-element-row">
        <span className="five-element-label" style={{ color: mutedColor }}>
          时间主五行
        </span>
        <span className="five-element-value" style={{ color: primaryColor }}>
          {timePrimary}
        </span>
      </div>
      <div className="five-element-row">
        <span className="five-element-label" style={{ color: mutedColor }}>
          时间副五行
        </span>
        <span
          className="five-element-value"
          style={{ color: getFiveElementColor(timeSecondary) }}
        >
          {timeSecondary}
        </span>
      </div>
      <div className="five-element-row">
        <span className="five-element-label" style={{ color: mutedColor }}>
          阴阳
        </span>
        <span
          className="five-element-yinyang"
          data-style={yinYangStyle}
          aria-label={yinYang}
        >
          {yinYang === "阳" ? "●" : "○"}
        </span>
      </div>
      <div className="five-element-row">
        <span className="five-element-label" style={{ color: mutedColor }}>
          空间五行
        </span>
        <span
          className="five-element-value"
          style={{ color: getFiveElementColor(spatialElement) }}
        >
          {spatialElement}
        </span>
      </div>
      {isResonant && (
        <div className="five-element-resonant" role="status">
          共振
        </div>
      )}
    </section>
  );
});

// ============================================================================
// 主组件
// ============================================================================

export interface InfoPanelProps {
  data: ExplainPointResult;
}

export const InfoPanel = React.memo(function InfoPanel({ data }: InfoPanelProps): React.ReactElement | null {
  if (!validateInfoPanelData(data)) {
    return null;
  }

  const { dateLayer, solarTermLayer, fiveElementLayer } = data;

  const jieqiDisplay =
    data.dateLayer?.jieqi && data.dateLayer.jieqi !== ""
      ? `${data.dateLayer.jieqi} 第1天`
      : "无节气信息";

  return (
    <div className="info-panel">
      <DateLayer
        gregorianDate={dateLayer.gregorianDate}
        ganzhi={dateLayer.ganzhi}
        lunarDate={dateLayer.lunarDate}
        isAdjustmentDay={dateLayer.isAdjustmentDay}
      />
      <SolarTermLayer
        solarTerm={jieqiDisplay !== "无节气信息" ? jieqiDisplay : null}
        termPosition={dateLayer?.jieqi && dateLayer.jieqi !== "" ? 0 : solarTermLayer.termPosition}
      />
      <FiveElementLayer
        timePrimary={fiveElementLayer.timePrimary}
        timeSecondary={fiveElementLayer.timeSecondary}
        yinYang={fiveElementLayer.yinYang}
        spatialElement={fiveElementLayer.spatialElement}
        isResonant={fiveElementLayer.isResonant}
      />
    </div>
  );
});

export default InfoPanel;
