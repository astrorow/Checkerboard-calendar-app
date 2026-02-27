/**
 * explainPoint：将棋盘索引 + 年份 聚合成三层展示数据结构。
 * 唯一数据源，UI 仅 import 类型与调用此函数，不重复定义结构。
 */

import type { FiveElement, YinYang } from "../calendarMapping";
import {
  getDateFromIndex,
  getFullGanzhiForBoardIndex,
  getDayDataFromBoardIndex,
  getSpatialElement,
} from "./calendarMapping";
import { indexToCoord } from "./spiral";

// ============================================================================
// 三层结构类型（UI 必须使用此类型，禁止扁平化重定义）
// ============================================================================

export interface ExplainPointResult {
  dateLayer: {
    gregorianDate: string;
    ganzhi: string;
    lunarDate: string;
    isAdjustmentDay: boolean;
  };
  solarTermLayer: {
    solarTerm: string | null;
    solarTermIndex: number | null;
    termPosition: number;
  };
  fiveElementLayer: {
    timePrimary: FiveElement;
    timeSecondary: FiveElement;
    yinYang: YinYang;
    spatialElement: FiveElement;
    isResonant: boolean;
  };
}

function formatGregorian(date: Date): string {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return `${y}年${m}月${d}日`;
}

/** 农历占位（无真实农历实现时由调用方或后续模块提供） */
function formatLunarPlaceholder(_date: Date): string {
  return "—";
}

/**
 * 根据棋盘索引与年份生成三层展示数据。
 */
export function explainPoint(boardIndex: number, year: number): ExplainPointResult {
  const full = getFullGanzhiForBoardIndex(boardIndex, year);
  const dayData = getDayDataFromBoardIndex(boardIndex);
  const coord = indexToCoord(boardIndex);
  const spatialElement = getSpatialElement(coord.x, coord.y);
  const isResonant = full.fiveElementPrimary === spatialElement;

  const termPosition =
    boardIndex <= 72 ? (boardIndex - 1) % 3 : 0;

  return {
    dateLayer: {
      gregorianDate: formatGregorian(full.date),
      ganzhi: full.ganzhi,
      lunarDate: formatLunarPlaceholder(full.date),
      isAdjustmentDay: dayData.isAdjustmentDay,
    },
    solarTermLayer: {
      solarTerm: dayData.solarTerm,
      solarTermIndex: dayData.solarTermIndex,
      termPosition,
    },
    fiveElementLayer: {
      timePrimary: full.fiveElementPrimary,
      timeSecondary: full.fiveElementSecondary,
      yinYang: full.yinYang,
      spatialElement,
      isResonant,
    },
  };
}

/**
 * 由选中索引直接得到三层展示数据。
 * 内部：1) getDateFromIndex(index) 获取 { boardIndex, year }；
 *       2) explainPoint(boardIndex, year)；
 *       3) 返回结果。
 * 不向调用方暴露 boardIndex、year 等内部参数；返回类型严格为 ExplainPointResult。
 */
export function explainPointByIndex(index: number): ExplainPointResult {
  const date = getDateFromIndex(index);
  return explainPoint(date.boardIndex, date.year);
}
