/**
 * 365 日 → 361 点日历映射系统（四立剔除法）
 *
 * 规则：
 * - 棋盘 361 点只映射 361 天
 * - 全年 365 日剔除 立春、立夏、立秋、立冬 四日，得 361 日
 * - 按顺序映射：index 0 → filteredDays[0]，index 360 → filteredDays[360]
 * - 四角点固定显示节气名：左上 0→立冬，右上 18→立春，左下 342→立秋，右下 360→立夏
 */

import { coordToIndex, indexToCoord } from './spiral';

// ============================================================================
// 常量定义
// ============================================================================

const N = 19;
const TOTAL_POINTS = N * N; // 361
const TOTAL_DAYS = 365;
const SI_LI_COUNT = 4; // 立春、立夏、立秋、立冬

// 四角点（1-based boardIndex）：只显示节气，不显示公历日期
const CORNER_BOARD_INDEX_TO_TERM: Record<number, string> = {
  1: "立冬",   // 左上
  19: "立春",  // 右上
  343: "立秋", // 左下
  361: "立夏", // 右下
};

// 外圈（ring=0）的周长
const OUTER_RING_PERIMETER = 4 * (N - 1); // 72

// 24 节气数组
const SOLAR_TERMS = [
  "立春", "雨水", "惊蛰", "春分", "清明", "谷雨",
  "立夏", "小满", "芒种", "夏至", "小暑", "大暑",
  "立秋", "处暑", "白露", "秋分", "寒露", "霜降",
  "立冬", "小雪", "大雪", "冬至", "小寒", "大寒"
] as const;

const POINTS_PER_TERM = OUTER_RING_PERIMETER / SOLAR_TERMS.length; // 72 / 24 = 3

// ============================================================================
// 六十甲子（日干支）系统
// ============================================================================

const HEAVENLY_STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const EARTHLY_BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];

const JIAZI_CYCLE_LENGTH = 60;

/**
 * 六十甲子表：由天干地支组合生成，不得手写 60 项。
 * 规则：对 i = 0..59，stem = i % 10，branch = i % 12，组合成干支。
 */
const JIAZI: readonly string[] = (() => {
  const arr: string[] = [];
  for (let i = 0; i < JIAZI_CYCLE_LENGTH; i++) {
    const stem = HEAVENLY_STEMS[i % 10];
    const branch = EARTHLY_BRANCHES[i % 12];
    arr.push(stem + branch);
  }
  return arr;
})();

/**
 * 基准甲子日：2000-01-07 为甲子日（常用历法基准）。
 * 用于基于公历日期计算真实日干支。
 */
const GANZHI_BASE_DATE = new Date(2000, 0, 7); // 2000-01-07, 甲子日 (index 0)

/**
 * 将公历日期归一化到 UTC 午夜，避免时区导致日界漂移
 */
function toUtcMidnight(date: Date): Date {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

/**
 * 计算两个日期之间的整数天数差（以 UTC 午夜为日界）
 */
function daysBetween(from: Date, to: Date): number {
  const fromUtc = toUtcMidnight(from);
  const toUtc = toUtcMidnight(to);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((toUtc.getTime() - fromUtc.getTime()) / msPerDay);
}

/**
 * 根据年份和“年中第几天”(1–365) 得到公历日期。
 * 闰年时第 365 日为 12 月 30 日。
 */
function dateFromDayOfYear(year: number, dayOfYear: number): Date {
  const d = new Date(year, 0, 1);
  d.setDate(d.getDate() + (dayOfYear - 1));
  return d;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** 将 (月, 日) 转为该年的第几天 (1–365)，考虑闰年 */
function dayOfYearFromMonthDay(year: number, month: number, day: number): number {
  const d = new Date(year, month - 1, day);
  const start = new Date(year, 0, 1);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.floor((d.getTime() - start.getTime()) / msPerDay) + 1;
}

/**
 * 四立节气在该年的公历日序（1–365）。
 * 近似：立春 2/4，立夏 5/6，立秋 8/8，立冬 11/8。
 */
function getSiLiDayOfYear(year: number): [number, number, number, number] {
  const 立春 = dayOfYearFromMonthDay(year, 2, 4);
  const 立夏 = dayOfYearFromMonthDay(year, 5, 6);
  const 立秋 = dayOfYearFromMonthDay(year, 8, 8);
  const 立冬 = dayOfYearFromMonthDay(year, 11, 8);
  return [立春, 立夏, 立秋, 立冬];
}

/** 全年 365 日的日序数组 [1, 2, ..., 365] */
function yearDays(year: number): number[] {
  return Array.from({ length: TOTAL_DAYS }, (_, i) => i + 1);
}

/** 从全年 365 日中剔除四立，得到 361 日；并输出校验日志（仅首次调用当年时打印） */
let _lastLoggedYear: number | null = null;

function getFilteredDayOfYears(year: number): number[] {
  const yearDaysArr = yearDays(year);
  const [立春, 立夏, 立秋, 立冬] = getSiLiDayOfYear(year);
  const excludeSet = new Set([立春, 立夏, 立秋, 立冬]);
  const filtered = yearDaysArr.filter((d) => !excludeSet.has(d));

  if (_lastLoggedYear !== year) {
    _lastLoggedYear = year;
    console.log("总年日数：" + yearDaysArr.length);
    console.log("被剔除节气数：" + SI_LI_COUNT);
    console.log("映射日数：" + filtered.length);
    console.log("是否等于361：" + (filtered.length === 361));
  }

  return filtered;
}

/**
 * 根据公历日期计算真实日干支。
 * 步骤：1) 计算 date 与基准日 2000-01-07 的天数差；2) 对 60 取模得甲子序数；3) 返回干支。
 * 负数取模：使用 ((diff % 60) + 60) % 60 保证结果在 [0, 59]。
 */
export function getGanzhiFromGregorian(date: Date): { ganzhi: string; ganzhiIndex: number } {
  const diff = daysBetween(GANZHI_BASE_DATE, date);
  const index = ((diff % JIAZI_CYCLE_LENGTH) + JIAZI_CYCLE_LENGTH) % JIAZI_CYCLE_LENGTH;
  return {
    ganzhi: JIAZI[index],
    ganzhiIndex: index,
  };
}

// ============================================================================
// 五行叠加层
// ============================================================================

export type FiveElement = "木" | "火" | "土" | "金" | "水";
export type YinYang = "阳" | "阴";

/** 天干属性：五行 + 阴阳（对象字典，不可硬编码函数逻辑） */
export const STEM_PROPERTIES: Record<string, { element: FiveElement; yinYang: YinYang }> = {
  "甲": { element: "木", yinYang: "阳" },
  "乙": { element: "木", yinYang: "阴" },
  "丙": { element: "火", yinYang: "阳" },
  "丁": { element: "火", yinYang: "阴" },
  "戊": { element: "土", yinYang: "阳" },
  "己": { element: "土", yinYang: "阴" },
  "庚": { element: "金", yinYang: "阳" },
  "辛": { element: "金", yinYang: "阴" },
  "壬": { element: "水", yinYang: "阳" },
  "癸": { element: "水", yinYang: "阴" },
};

/** 地支属性：五行 + 方位（对象字典）。方向统一为：东/南/西/北、东北/东南/西南/西北。 */
export const BRANCH_PROPERTIES: Record<string, { element: FiveElement; direction: string }> = {
  "子": { element: "水", direction: "北" },
  "丑": { element: "土", direction: "东北" },
  "寅": { element: "木", direction: "东北" },
  "卯": { element: "木", direction: "东" },
  "辰": { element: "土", direction: "东南" },
  "巳": { element: "火", direction: "东南" },
  "午": { element: "火", direction: "南" },
  "未": { element: "土", direction: "西南" },
  "申": { element: "金", direction: "西南" },
  "酉": { element: "金", direction: "西" },
  "戌": { element: "土", direction: "西北" },
  "亥": { element: "水", direction: "西北" },
};

export interface GanzhiDetail {
  stem: string;
  branch: string;
  primaryElement: FiveElement;
  secondaryElement: FiveElement;
  yinYang: YinYang;
  direction: string;
}

/**
 * 由甲子序数取干、取支，查字典得五行与方位。
 * primaryElement = 干.element，secondaryElement = 支.element，yinYang = 干.yinYang，direction = 支.direction。
 */
export function getGanzhiDetail(ganzhiIndex: number): GanzhiDetail {
  const i = ((ganzhiIndex % JIAZI_CYCLE_LENGTH) + JIAZI_CYCLE_LENGTH) % JIAZI_CYCLE_LENGTH;
  const stem = HEAVENLY_STEMS[i % 10];
  const branch = EARTHLY_BRANCHES[i % 12];
  const stemProp = STEM_PROPERTIES[stem];
  const branchProp = BRANCH_PROPERTIES[branch];
  if (!stemProp || !branchProp) {
    throw new Error(`干支属性缺失: stem=${stem} branch=${branch}`);
  }
  return {
    stem,
    branch,
    primaryElement: stemProp.element,
    secondaryElement: branchProp.element,
    yinYang: stemProp.yinYang,
    direction: branchProp.direction,
  };
}

// ============================================================================
// 空间五行场
// ============================================================================

const BOARD_CENTER = 9; // 19×19 中心点 (9, 9)
const SPATIAL_EARTH_RADIUS = 3; // 中宫土半径阈值 sqrt(dx²+dy²) ≤ 3

/**
 * 按角度区间映射五行，符合标准数学坐标系与五行方位：
 * dx = x-9, dy = 9-y → 0° 东、90° 北、180° 西、270° 南。
 * 东木、南火、西金、北水。
 */
function angleToElement(deg: number): FiveElement {
  const d = ((deg % 360) + 360) % 360;
  if (d >= 315 || d < 45) return "木";   // 东
  if (d >= 45 && d < 135) return "水";   // 北
  if (d >= 135 && d < 225) return "金";  // 西
  return "火";                            // 南
}

/**
 * 空间五行场：根据坐标 (x,y) 返回该点的五行。
 * 中心 (9,9)，dx = x - 9，dy = 9 - y；
 * 若 sqrt(dx² + dy²) ≤ 3 返回「土」；否则用 atan2(dy, dx) 转为 0–360° 按区间映射五行。
 */
export function getSpatialElement(x: number, y: number): FiveElement {
  const dx = x - BOARD_CENTER;
  const dy = BOARD_CENTER - y;
  const r = Math.sqrt(dx * dx + dy * dy);
  if (r <= SPATIAL_EARTH_RADIUS) {
    return "土";
  }
  const rad = Math.atan2(dy, dx);
  let deg = (rad * 180) / Math.PI;
  if (deg < 0) deg += 360;
  return angleToElement(deg);
}

/**
 * 验证空间五行场：361 点全赋值、五行之和 361、中宫土>1、对称点五行一致、(x,y) 与 (y,x) 旋转周期正确。
 */
export function validateSpatialField(): boolean {
  const count: Record<FiveElement, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  let assigned = 0;

  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) {
      const el = getSpatialElement(x, y);
      count[el]++;
      assigned++;
    }
  }

  if (assigned !== TOTAL_POINTS) {
    console.error(`空间场点数应为 ${TOTAL_POINTS}，实际 ${assigned}`);
    return false;
  }

  const sum = count["木"] + count["火"] + count["土"] + count["金"] + count["水"];
  if (sum !== TOTAL_POINTS) {
    console.error(`五行总数应为 ${TOTAL_POINTS}，实际 ${sum}`);
    return false;
  }

  if (count["土"] <= 1) {
    console.error(`中宫土数量应 > 1，实际 ${count["土"]}`);
    return false;
  }

  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) {
      const symX = 18 - x;
      const symY = 18 - y;
      if (getSpatialElement(x, y) !== getSpatialElement(symX, symY)) {
        console.error(`对称点五行不一致: (${x},${y}) vs (${symX},${symY})`);
        return false;
      }
    }
  }

  // (x,y)→(y,x) 为绕中心顺时针 90°；当 x≠y 时 (y,x) 的五行应为 (x,y) 在 木→火→金→水 中的前一项；对角线 (x=y) 不校验
  const prevEl: Record<FiveElement, FiveElement> = { 木: "水", 火: "木", 金: "火", 水: "金", 土: "土" };
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) {
      if (x === y) continue;
      const el = getSpatialElement(x, y);
      const elRot = getSpatialElement(y, x);
      if (el === "土") {
        if (elRot !== "土") {
          console.error(`中宫土旋转对称: (${x},${y}) 土 与 (${y},${x}) ${elRot} 不一致`);
          return false;
        }
      } else {
        if (elRot !== prevEl[el]) {
          console.error(`旋转 90° 周期: (${x},${y}) ${el} 与 (${y},${x}) ${elRot}，期望 ${prevEl[el]}`);
          return false;
        }
      }
    }
  }

  console.log("✓ 空间五行场验证通过");
  console.log(`  - 361 点全部赋值，五行之和 = 361`);
  console.log(`  - 中宫土数量 = ${count["土"]} > 1`);
  console.log(`  - 对称点 (x,y) 与 (18-x,18-y) 五行一致`);
  console.log(`  - (x,y) 与 (y,x) 旋转 90° 周期正确`);
  return true;
}

// ============================================================================
// 数学结构说明
// ============================================================================

/**
 * ============================================================================
 * 数学结构说明：为什么是顺时针四时结构？
 * ============================================================================
 * 
 * 一、为什么外圈 72 点？
 * 
 * 外圈（ring=0）的周长计算：
 *   perimeter(0) = 4 * (N - 2*0 - 1) = 4 * (19 - 1) = 4 * 18 = 72
 * 
 * 这 72 个点形成一个完整的正方形外框，按顺时针方向分布：
 * - 上边（北）：18 个点（index 1-18，不包括东北角）
 * - 东北角：1 个点（index 19）
 * - 右边（东）：18 个点（index 20-37，不包括东南角）
 * - 东南角：1 个点（index 38）
 * - 下边（南）：18 个点（index 39-56，不包括西南角）
 * - 西南角：1 个点（index 57）
 * - 左边（西）：18 个点（index 58-72，不包括西北角）
 * - 西北角：1 个点（index 1，起始点）
 * 
 * 注意：实际上，由于螺旋编号从西北角开始，四隅的实际位置是：
 * - 西北角：index 1（起始点）
 * - 东北角：index 19（上边 18 个点后）
 * - 东南角：index 37（上边 18 + 右边 18 = 36 后）
 * - 西南角：index 55（上边 18 + 右边 18 + 下边 18 = 54 后）
 * 
 * 每边 18 点的原因：
 * - 外圈是 N×N 棋盘的最外层
 * - 每边有 N-1 = 18 个非角点
 * - 加上 4 个角点，总周长 = 4×18 = 72
 * 
 * 二、为什么 72 = 24 × 3？
 * 
 * 24 节气需要均匀分布在外圈 72 点上。
 * 72 ÷ 24 = 3，因此每个节气占 3 个连续的点。
 * 这提供了足够的粒度来表示每个节气的时间区间。
 * 
 * 三、为什么 6 节气一象限？
 * 
 * 外圈 72 点被四隅分为四个象限，每个象限 18 点：
 * - 第一象限（西北→东北）：index 1-18（18 点）
 * - 第二象限（东北→东南）：index 19-36（18 点）
 * - 第三象限（东南→西南）：index 37-54（18 点）
 * - 第四象限（西南→西北）：index 55-72（18 点）
 * 
 * 每个象限 18 点，每个节气 3 点，因此：
 * 18 ÷ 3 = 6 节气/象限
 * 
 * 这完美对应四季，每季 6 个节气：
 * - 冬季：立冬、小雪、大雪、冬至、小寒、大寒（6 个）
 * - 春季：立春、雨水、惊蛰、春分、清明、谷雨（6 个）
 * - 夏季：立夏、小满、芒种、夏至、小暑、大暑（6 个）
 * - 秋季：立秋、处暑、白露、秋分、寒露、霜降（6 个）
 * 
 * 四、为什么是顺时针四时结构？
 * 
 * 从西北角（index 1）开始，顺时针排列：
 * 
 * 第一象限（西北→东北，index 1-18）：
 *   - 立冬（index 1-3）
 *   - 小雪（index 4-6）
 *   - 大雪（index 7-9）
 *   - 冬至（index 10-12）
 *   - 小寒（index 13-15）
 *   - 大寒（index 16-18）
 * 
 * 第二象限（东北→东南，index 19-36）：
 *   - 立春（index 19-21）← 东北角
 *   - 雨水（index 22-24）
 *   - 惊蛰（index 25-27）
 *   - 春分（index 28-30）
 *   - 清明（index 31-33）
 *   - 谷雨（index 34-36）
 * 
 * 第三象限（东南→西南，index 37-54）：
 *   - 立夏（index 37-39）← 东南角
 *   - 小满（index 40-42）
 *   - 芒种（index 43-45）
 *   - 夏至（index 46-48）
 *   - 小暑（index 49-51）
 *   - 大暑（index 52-54）
 * 
 * 第四象限（西南→西北，index 55-72）：
 *   - 立秋（index 55-57）← 西南角
 *   - 处暑（index 58-60）
 *   - 白露（index 61-63）
 *   - 秋分（index 64-66）
 *   - 寒露（index 67-69）
 *   - 霜降（index 70-72）
 * 
 * 这种结构符合自然界的季节循环：
 * - 从冬季（西北）开始
 * - 顺时针经过春季（东北）、夏季（东南）、秋季（西南）
 * - 回到冬季，形成完整的循环
 * 
 * 五、4 调节日如何对应闰日逻辑？
 * 
 * 365 天 = 361 主日 + 4 调节日
 * 
 * 这 4 个调节日不对应任何棋盘点，而是作为"节气补偿日"，
 * 嵌入在四个季节转换的关键位置：
 * - 第 362 日：立春后（春季调节）
 * - 第 363 日：立夏后（夏季调节）
 * - 第 364 日：立秋后（秋季调节）
 * - 第 365 日：立冬后（冬季调节）
 * 
 * 这种设计模拟了闰年的概念，但以更均匀的方式分布。
 */

// ============================================================================
// 四隅位置计算
// ============================================================================

/**
 * 计算四隅的索引位置
 */
function getCornerIndices(): {
  northwest: number; // 西北（立冬）
  northeast: number; // 东北（立春）
  southeast: number; // 东南（立夏）
  southwest: number; // 西南（立秋）
} {
  // 外圈周长 = 72
  // 每边（不包括角点）= 18
  const sideLength = N - 1; // 18
  
  return {
    northwest: 1, // 起始点
    northeast: 1 + sideLength, // 1 + 18 = 19
    southeast: 1 + 2 * sideLength, // 1 + 36 = 37
    southwest: 1 + 3 * sideLength, // 1 + 54 = 55
  };
}

/**
 * 获取四隅对应的节气索引（在 SOLAR_TERMS 数组中的位置）
 */
function getCornerTermIndices(): {
  northwest: number; // 立冬
  northeast: number; // 立春
  southeast: number; // 立夏
  southwest: number; // 立秋
} {
  return {
    northwest: SOLAR_TERMS.indexOf("立冬"), // 18
    northeast: SOLAR_TERMS.indexOf("立春"), // 0
    southeast: SOLAR_TERMS.indexOf("立夏"), // 6
    southwest: SOLAR_TERMS.indexOf("立秋"), // 12
  };
}

// ============================================================================
// 节气映射计算
// ============================================================================

/**
 * 计算外圈索引对应的节气（严格的顺时针四时模型）
 * 
 * 映射策略：
 * 1. 立冬必须在西北角（index 1），这是起始点
 * 2. 从立冬开始，按节气顺序顺时针排列 24 个节气
 * 3. 每个节气占 3 个连续的点
 * 4. 四隅位置严格对齐到对应的"立"：
 *    - 西北角（index 1）→ 立冬
 *    - 东北角（index 19）→ 立春
 *    - 东南角（index 37）→ 立夏
 *    - 西南角（index 55）→ 立秋
 * 
 * 从立冬（SOLAR_TERMS 索引 18）开始，顺时针排列：
 * - 第一象限（index 1-18）：立冬、小雪、大雪、冬至、小寒、大寒
 * - 第二象限（index 19-36）：立春、雨水、惊蛰、春分、清明、谷雨
 * - 第三象限（index 37-54）：立夏、小满、芒种、夏至、小暑、大暑
 * - 第四象限（index 55-72）：立秋、处暑、白露、秋分、寒露、霜降
 * 
 * @param boardIndex 棋盘索引（必须在 1-72 范围内，即外圈）
 * @returns 节气信息
 */
function getSolarTermFromOuterRingIndex(boardIndex: number): {
  solarTerm: string;
  solarTermIndex: number;
  termPosition: number; // 在该节气中的位置 (0, 1, 2)
} {
  if (boardIndex < 1 || boardIndex > OUTER_RING_PERIMETER) {
    throw new Error(`外圈索引超出范围: ${boardIndex}, 期望 1-${OUTER_RING_PERIMETER}`);
  }
  
  // 将索引转换为 0-based
  const index0 = boardIndex - 1;
  
  // 计算属于哪个节气（每个节气 3 个点）
  const termOffset = Math.floor(index0 / POINTS_PER_TERM);
  const termPosition = index0 % POINTS_PER_TERM;
  
  // 立冬在 SOLAR_TERMS 中的索引是 18
  // 从立冬开始，顺时针排列
  const winterStartIndex = SOLAR_TERMS.indexOf("立冬"); // 18
  const termIndex = (winterStartIndex + termOffset) % SOLAR_TERMS.length;
  
  return {
    solarTerm: SOLAR_TERMS[termIndex],
    solarTermIndex: termIndex,
    termPosition: termPosition,
  };
}

// ============================================================================
// 主映射函数
// ============================================================================

export interface DayData {
  boardIndex: number;
  dayOfYear: number;
  solarTerm: string | null;
  solarTermIndex: number | null;
  isAdjustmentDay: boolean;
  adjustmentDayIndex: number | null;
  /** 四角点仅显示节气名，不显示公历日期 */
  isCornerPoint?: boolean;
  /** 日干支（基于公历日期计算，需提供年份时才有） */
  ganzhi?: string;
  /** 六十甲子序数 0–59 */
  ganzhiIndex?: number;
}

/** 棋盘点：日数据 + 坐标 + 空间五行场 */
export interface BoardPoint extends DayData {
  coord: { x: number; y: number };
  spatialElement: FiveElement;
}

/**
 * 从棋盘索引获取日期数据（四立剔除法：361 日顺序映射到 361 点）
 * @param boardIndex 棋盘索引 (1-361)
 * @param year 公历年份，不传则用当前年
 */
export function getDayDataFromBoardIndex(boardIndex: number, year?: number): DayData {
  if (boardIndex < 1 || boardIndex > TOTAL_POINTS) {
    throw new Error(`棋盘索引超出范围: ${boardIndex}, 期望 1-${TOTAL_POINTS}`);
  }
  const y = year ?? new Date().getFullYear();
  const filtered = getFilteredDayOfYears(y);
  const dayOfYear = filtered[boardIndex - 1];

  const cornerTerm = CORNER_BOARD_INDEX_TO_TERM[boardIndex];
  const isCornerPoint = cornerTerm != null;
  const solarTerm = isCornerPoint ? cornerTerm : null;
  const rawTermIndex =
    solarTerm != null ? SOLAR_TERMS.indexOf(solarTerm as (typeof SOLAR_TERMS)[number]) : -1;
  const solarTermIndex = rawTermIndex >= 0 ? rawTermIndex : null;

  return {
    boardIndex,
    dayOfYear,
    solarTerm,
    solarTermIndex,
    isAdjustmentDay: false,
    adjustmentDayIndex: null,
    isCornerPoint: isCornerPoint || undefined,
  };
}

/**
 * 四立日不进入 361 点映射；若需表示“被剔除的节气日”可查此接口。
 * @param adjustmentDayIndex 1–4 对应 立春、立夏、立秋、立冬
 * @param year 公历年份
 */
export function getAdjustmentDayData(
  adjustmentDayIndex: number,
  year: number = new Date().getFullYear()
): DayData {
  if (adjustmentDayIndex < 1 || adjustmentDayIndex > SI_LI_COUNT) {
    throw new Error(`调节日索引超出范围: ${adjustmentDayIndex}, 期望 1-${SI_LI_COUNT}`);
  }
  const terms: (typeof SOLAR_TERMS)[number][] = ["立春", "立夏", "立秋", "立冬"];
  const [立春, 立夏, 立秋, 立冬] = getSiLiDayOfYear(year);
  const dayOfYears = [立春, 立夏, 立秋, 立冬];
  const dayOfYear = dayOfYears[adjustmentDayIndex - 1];
  const solarTerm = terms[adjustmentDayIndex - 1];
  return {
    boardIndex: -1,
    dayOfYear,
    solarTerm,
    solarTermIndex: SOLAR_TERMS.indexOf(solarTerm),
    isAdjustmentDay: true,
    adjustmentDayIndex,
  };
}

/**
 * 由选中索引得到对应棋盘索引与年份（供 explainPoint 等使用）。
 * selectedIndex 0–360 对应 boardIndex 1–361。
 */
export function getDateFromIndex(selectedIndex: number): { boardIndex: number; year: number } {
  const year = new Date().getFullYear();
  const boardIndex =
    selectedIndex >= 0 && selectedIndex < TOTAL_POINTS ? selectedIndex + 1 : 1;
  return { boardIndex, year };
}

/**
 * 从年份中的第几天获取日期数据（该日若为四立之一则不对应棋盘点）
 * @param dayOfYear 年份中的第几天 (1-365)
 * @param year 公历年份，不传则用当前年
 */
export function getDayDataFromDayOfYear(dayOfYear: number, year?: number): DayData {
  if (dayOfYear < 1 || dayOfYear > TOTAL_DAYS) {
    throw new Error(`日期超出范围: ${dayOfYear}, 期望 1-${TOTAL_DAYS}`);
  }
  const y = year ?? new Date().getFullYear();
  const filtered = getFilteredDayOfYears(y);
  const idx = filtered.indexOf(dayOfYear);
  if (idx >= 0) {
    return getDayDataFromBoardIndex(idx + 1, y);
  }
  const [立春, 立夏, 立秋, 立冬] = getSiLiDayOfYear(y);
  const terms: (typeof SOLAR_TERMS)[number][] = ["立春", "立夏", "立秋", "立冬"];
  const dayOfYears = [立春, 立夏, 立秋, 立冬];
  const adjIdx = dayOfYears.indexOf(dayOfYear);
  if (adjIdx >= 0) {
    return getAdjustmentDayData(adjIdx + 1, y);
  }
  return getDayDataFromBoardIndex(1, y);
}

// ============================================================================
// 日干支叠加（基于公历）
// ============================================================================

/** 棋盘/日期的完整干支与五行返回类型 */
export type FullGanzhiResult = DayData & {
  ganzhi: string;
  ganzhiIndex: number;
  date: Date;
  fiveElementPrimary: FiveElement;
  fiveElementSecondary: FiveElement;
  yinYang: YinYang;
  direction: string;
};

/**
 * 为棋盘索引在指定公历年份下计算真实日干支及五行（基于四立剔除后的 361 日映射）。
 */
export function getFullGanzhiForBoardIndex(
  boardIndex: number,
  year: number
): FullGanzhiResult {
  if (boardIndex < 1 || boardIndex > TOTAL_POINTS) {
    throw new Error(`棋盘索引超出范围: ${boardIndex}, 期望 1-${TOTAL_POINTS}`);
  }
  const filtered = getFilteredDayOfYears(year);
  const dayOfYear = filtered[boardIndex - 1];
  const date = dateFromDayOfYear(year, dayOfYear);
  const { ganzhi, ganzhiIndex } = getGanzhiFromGregorian(date);
  const detail = getGanzhiDetail(ganzhiIndex);
  const base = getDayDataFromBoardIndex(boardIndex, year);
  return {
    ...base,
    ganzhi,
    ganzhiIndex,
    date,
    fiveElementPrimary: detail.primaryElement,
    fiveElementSecondary: detail.secondaryElement,
    yinYang: detail.yinYang,
    direction: detail.direction,
  };
}

/**
 * 为任意 dayOfYear（1–365）在指定公历年份下计算真实日干支及五行。
 */
export function getFullGanzhiForDayOfYear(
  dayOfYear: number,
  year: number
): FullGanzhiResult {
  if (dayOfYear < 1 || dayOfYear > TOTAL_DAYS) {
    throw new Error(`日期超出范围: ${dayOfYear}, 期望 1-${TOTAL_DAYS}`);
  }
  const date = dateFromDayOfYear(year, dayOfYear);
  const { ganzhi, ganzhiIndex } = getGanzhiFromGregorian(date);
  const detail = getGanzhiDetail(ganzhiIndex);
  const base = getDayDataFromDayOfYear(dayOfYear, year);
  return {
    ...base,
    ganzhi,
    ganzhiIndex,
    date,
    fiveElementPrimary: detail.primaryElement,
    fiveElementSecondary: detail.secondaryElement,
    yinYang: detail.yinYang,
    direction: detail.direction,
  };
}

/**
 * 验证日干支 60 甲子周期。
 * 1) 连续 60 天必须回到同一干支；
 * 2) 任意 120 天必须经历两个完整循环；
 * 3) 与已知干支日校对（2000-01-07 甲子日）。
 */
export function validateGanzhiCycle(): boolean {
  const baseUtc = toUtcMidnight(GANZHI_BASE_DATE);

  // 1) 基准日必须为甲子（index 0）
  const baseGanzhi = getGanzhiFromGregorian(GANZHI_BASE_DATE);
  if (baseGanzhi.ganzhi !== "甲子" || baseGanzhi.ganzhiIndex !== 0) {
    console.error(`基准日 2000-01-07 应为甲子日，实际: ${baseGanzhi.ganzhi} (index ${baseGanzhi.ganzhiIndex})`);
    return false;
  }

  // 2) 连续 60 天必须回到同一干支
  for (let d = 0; d < 60; d++) {
    const date = new Date(baseUtc.getTime() + d * 24 * 60 * 60 * 1000);
    const g = getGanzhiFromGregorian(date);
    const expectedIndex = d % JIAZI_CYCLE_LENGTH;
    if (g.ganzhiIndex !== expectedIndex) {
      console.error(`第 ${d} 天应为 ${JIAZI[expectedIndex]} (index ${expectedIndex}), 实际: ${g.ganzhi} (index ${g.ganzhiIndex})`);
      return false;
    }
  }
  const day60 = new Date(baseUtc.getTime() + 60 * 24 * 60 * 60 * 1000);
  const g60 = getGanzhiFromGregorian(day60);
  if (g60.ganzhi !== "甲子" || g60.ganzhiIndex !== 0) {
    console.error(`基准+60 天应回到甲子日，实际: ${g60.ganzhi}`);
    return false;
  }

  // 3) 120 天为两个完整循环
  const day120 = new Date(baseUtc.getTime() + 120 * 24 * 60 * 60 * 1000);
  const g120 = getGanzhiFromGregorian(day120);
  if (g120.ganzhi !== "甲子" || g120.ganzhiIndex !== 0) {
    console.error(`基准+120 天应回到甲子日（两循环），实际: ${g120.ganzhi}`);
    return false;
  }

  // 4) 与已知干支日校对：2000-01-08 应为乙丑
  const known1 = new Date(2000, 0, 8);
  const g1 = getGanzhiFromGregorian(known1);
  if (g1.ganzhi !== "乙丑" || g1.ganzhiIndex !== 1) {
    console.error(`2000-01-08 应为乙丑日，实际: ${g1.ganzhi}`);
    return false;
  }

  // 5) 负数取模：基准日前一天应为癸亥 (index 59)
  const dayBefore = new Date(baseUtc.getTime() - 24 * 60 * 60 * 1000);
  const gBefore = getGanzhiFromGregorian(dayBefore);
  if (gBefore.ganzhi !== "癸亥" || gBefore.ganzhiIndex !== 59) {
    console.error(`2000-01-06 应为癸亥日，实际: ${gBefore.ganzhi} (index ${gBefore.ganzhiIndex})`);
    return false;
  }

  console.log("✓ 日干支周期验证通过");
  console.log("  - 基准日 2000-01-07 = 甲子");
  console.log("  - 连续 60 天回到甲子");
  console.log("  - 120 天两完整循环");
  console.log("  - 已知日校对及负天数取模正确");
  return true;
}

/**
 * 验证五行系统：60 中五行分布、阴阳 30/30、理论比例、60 后属性重复。
 */
export function validateFiveElementSystem(): boolean {
  const primaryCount: Record<FiveElement, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  const secondaryCount: Record<FiveElement, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  let yinCount = 0;
  let yangCount = 0;

  for (let i = 0; i < JIAZI_CYCLE_LENGTH; i++) {
    const d = getGanzhiDetail(i);
    primaryCount[d.primaryElement]++;
    secondaryCount[d.secondaryElement]++;
    if (d.yinYang === "阴") yinCount++;
    else yangCount++;
  }

  // 1) 五行分布 60 中均匀：primary 每元素 12 次（天干每干 6 次 × 2 干/元素 = 12）
  const expectedPrimary = 12;
  for (const el of ["木", "火", "土", "金", "水"] as FiveElement[]) {
    if (primaryCount[el] !== expectedPrimary) {
      console.error(`五行(主) ${el} 出现次数应为 ${expectedPrimary}，实际 ${primaryCount[el]}`);
      return false;
    }
  }

  // 2) 阴阳 30/30
  if (yinCount !== 30 || yangCount !== 30) {
    console.error(`阴阳分布应为 阳30 阴30，实际 阳${yangCount} 阴${yinCount}`);
    return false;
  }

  // 3) 每元素出现次数符合理论比例：secondary 木火金水各 10，土 20（寅卯/巳午/申酉/亥子各 5×2=10，辰戌丑未 4×5=20）
  const expectedSecondary: Record<FiveElement, number> = {
    木: 10,
    火: 10,
    土: 20,
    金: 10,
    水: 10,
  };
  for (const el of ["木", "火", "土", "金", "水"] as FiveElement[]) {
    if (secondaryCount[el] !== expectedSecondary[el]) {
      console.error(`五行(从) ${el} 出现次数应为 ${expectedSecondary[el]}，实际 ${secondaryCount[el]}`);
      return false;
    }
  }

  // 4) 干支循环 60 后属性重复
  const detail0 = getGanzhiDetail(0);
  const detail60 = getGanzhiDetail(60);
  if (
    detail60.stem !== detail0.stem ||
    detail60.branch !== detail0.branch ||
    detail60.primaryElement !== detail0.primaryElement ||
    detail60.secondaryElement !== detail0.secondaryElement ||
    detail60.yinYang !== detail0.yinYang ||
    detail60.direction !== detail0.direction
  ) {
    console.error("干支循环 60 后属性应重复，getGanzhiDetail(0) 与 getGanzhiDetail(60) 不一致");
    return false;
  }

  console.log("✓ 五行系统验证通过");
  console.log("  - 五行(主) 60 中均匀：每元素 12 次");
  console.log("  - 阴阳 30/30");
  console.log("  - 五行(从) 理论比例：木火金水各 10，土 20");
  console.log("  - 干支循环 60 后属性重复");
  return true;
}

// ============================================================================
// 验证函数
// ============================================================================

/**
 * 验证日历映射：361 日顺序映射、无重复、无遗漏，四角为四立。
 * @returns 验证是否通过
 */
export function validateCalendarMapping(): boolean {
  const year = new Date().getFullYear();
  const filtered = getFilteredDayOfYears(year);

  if (filtered.length !== 361) {
    console.error(`映射日数应为 361，实际 ${filtered.length}`);
    return false;
  }

  const seen = new Set<number>();
  for (let i = 0; i < filtered.length; i++) {
    const d = filtered[i];
    if (seen.has(d)) {
      console.error(`日期重复: 日序 ${d} 出现在多个位置`);
      return false;
    }
    seen.add(d);
  }

  const corners: [number, string][] = [[1, "立冬"], [19, "立春"], [343, "立秋"], [361, "立夏"]];
  for (const [boardIndex, term] of corners) {
    const data = getDayDataFromBoardIndex(boardIndex, year);
    if (data.solarTerm !== term) {
      console.error(`角点 ${boardIndex} 应为 ${term}，实际为 ${data.solarTerm}`);
      return false;
    }
    if (!data.isCornerPoint) {
      console.error(`角点 ${boardIndex} 应标记 isCornerPoint`);
      return false;
    }
  }

  console.log("✓ 日历映射验证通过");
  console.log("  - 361 点对应 361 日，无重复、无遗漏");
  console.log("  - 四角: 1→立冬, 19→立春, 343→立秋, 361→立夏");
  return true;
}

// ============================================================================
// 象限计算函数
// ============================================================================

/**
 * 获取外圈索引所属的象限
 * @param boardIndex 棋盘索引（必须在 1-72 范围内，即外圈）
 * @returns 象限标识
 * 
 * 规则：
 * - 第一象限（NW→NE）：index 1-18（上边，不包括东北角）
 * - 第二象限（NE→SE）：index 19-36（右边，不包括东南角）
 * - 第三象限（SE→SW）：index 37-54（下边，不包括西南角）
 * - 第四象限（SW→NW）：index 55-72（左边，不包括西北角）
 * 
 * 注意：四隅位置：
 * - 西北角（index 1）属于第一象限
 * - 东北角（index 19）属于第二象限
 * - 东南角（index 37）属于第三象限
 * - 西南角（index 55）属于第四象限
 */
export function getQuadrant(boardIndex: number): "NW" | "NE" | "SE" | "SW" {
  if (boardIndex < 1 || boardIndex > OUTER_RING_PERIMETER) {
    throw new Error(`外圈索引超出范围: ${boardIndex}, 期望 1-${OUTER_RING_PERIMETER}`);
  }
  
  const sideLength = N - 1; // 18
  
  if (boardIndex <= sideLength) {
    // 第一象限：1-18（上边，包括西北角）
    return "NW";
  } else if (boardIndex <= 2 * sideLength) {
    // 第二象限：19-36（右边，包括东北角）
    return "NE";
  } else if (boardIndex <= 3 * sideLength) {
    // 第三象限：37-54（下边，包括东南角）
    return "SE";
  } else {
    // 第四象限：55-72（左边，包括西南角）
    return "SW";
  }
}

// ============================================================================
// 辅助函数：获取坐标信息
// ============================================================================

/**
 * 获取棋盘点完整信息（含空间五行场）
 * @param boardIndex 棋盘索引 (1-361)
 * @param year 公历年份，不传则用当前年
 */
export function getFullDayInfo(boardIndex: number, year?: number): BoardPoint {
  const dayData = getDayDataFromBoardIndex(boardIndex, year);
  const coord = indexToCoord(boardIndex);
  const spatialElement = getSpatialElement(coord.x, coord.y);
  return {
    ...dayData,
    coord,
    spatialElement,
  };
}

// ============================================================================
// 结构报告函数
// ============================================================================

/**
 * 打印季节结构报告
 * 输出每个象限的节气列表、数量验证和顺序验证
 */
export function printSeasonStructureReport(): void {
  console.log("\n" + "=".repeat(60));
  console.log("季节结构报告");
  console.log("=".repeat(60));
  
  const corners = getCornerIndices();
  const sideLength = N - 1; // 18
  const termsPerQuadrant = 6; // 每个象限 6 个节气
  
  // 定义象限信息
  const quadrants = [
    { name: "第一象限（NW→NE）", start: 1, end: sideLength, corner: "西北角", cornerTerm: "立冬" },
    { name: "第二象限（NE→SE）", start: sideLength + 1, end: 2 * sideLength, corner: "东北角", cornerTerm: "立春" },
    { name: "第三象限（SE→SW）", start: 2 * sideLength + 1, end: 3 * sideLength, corner: "东南角", cornerTerm: "立夏" },
    { name: "第四象限（SW→NW）", start: 3 * sideLength + 1, end: 4 * sideLength, corner: "西南角", cornerTerm: "立秋" },
  ];
  
  let allValid = true;
  
  for (const quad of quadrants) {
    console.log(`\n${quad.name} (index ${quad.start}-${quad.end})`);
    console.log(`  角点: ${quad.corner} (index ${quad.start}) → ${quad.cornerTerm}`);
    console.log("  节气列表:");
    
    const terms: string[] = [];
    const termIndices: number[] = [];
    
    // 收集该象限的所有节气
    for (let i = quad.start; i <= quad.end; i++) {
      const termInfo = getSolarTermFromOuterRingIndex(i);
      if (termInfo.termPosition === 0) {
        // 这是某个节气的起始点
        terms.push(termInfo.solarTerm);
        termIndices.push(termInfo.solarTermIndex);
      }
    }
    
    // 输出节气
    terms.forEach((term, idx) => {
      const startIdx = quad.start + idx * POINTS_PER_TERM;
      console.log(`    ${idx + 1}. ${term} (index ${startIdx}-${startIdx + POINTS_PER_TERM - 1})`);
    });
    
    // 验证数量
    const countValid = terms.length === termsPerQuadrant;
    if (!countValid) {
      console.error(`  ✗ 节气数量错误: ${terms.length}, 期望 ${termsPerQuadrant}`);
      allValid = false;
    } else {
      console.log(`  ✓ 节气数量: ${terms.length}/${termsPerQuadrant}`);
    }
    
    // 验证顺序连续性
    let orderValid = true;
    for (let i = 1; i < termIndices.length; i++) {
      const expectedIndex = (termIndices[i - 1] + 1) % SOLAR_TERMS.length;
      if (termIndices[i] !== expectedIndex) {
        console.error(`  ✗ 节气顺序不连续: ${terms[i - 1]} → ${terms[i]}`);
        orderValid = false;
        allValid = false;
        break;
      }
    }
    if (orderValid) {
      console.log(`  ✓ 节气顺序连续`);
    }
    
    // 验证角点对齐
    const cornerData = getDayDataFromBoardIndex(quad.start);
    const cornerValid = cornerData.solarTerm === quad.cornerTerm;
    if (!cornerValid) {
      console.error(`  ✗ 角点对齐错误: ${quad.corner} 应为 ${quad.cornerTerm}, 实际为 ${cornerData.solarTerm}`);
      allValid = false;
    } else {
      console.log(`  ✓ 角点对齐: ${quad.corner} → ${quad.cornerTerm}`);
    }
  }
  
  console.log("\n" + "=".repeat(60));
  if (allValid) {
    console.log("✓ 所有象限验证通过");
  } else {
    console.log("✗ 部分象限验证失败");
  }
  console.log("=".repeat(60) + "\n");
}
