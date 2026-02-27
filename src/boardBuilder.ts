/**
 * 日期分配算法：三层映射（节气 → 闰点 → 螺旋主日 → 闰点副日）
 * buildBoard(year) 严格按顺序执行，无取模、无覆盖、无重复、无遗漏。
 * 所有日期均为本地 00:00，禁止 UTC。
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

type CellType = "empty" | "solarTerm" | "leap" | "normal";

interface SolarTermCell {
  type: "solarTerm";
  name: string;
  date: Date;
}

interface LeapCell {
  type: "leap";
  mainDate: Date | null;
  extraDate: Date | null;
}

interface NormalCell {
  type: "normal";
  date: Date;
}

interface EmptyCell {
  type: "empty";
}

export type BoardCell = SolarTermCell | LeapCell | NormalCell | EmptyCell;

export type Board = BoardCell[][];

interface MarkedDay {
  date: Date;
  type: "solarTerm" | "normal";
  name?: string;
}

// ---------------------------------------------------------------------------
// 24 节气固定映射表（MM-DD -> name, row, col），1-based row/col
// ---------------------------------------------------------------------------

const SOLAR_TERM_MAP: Record<string, { name: string; row: number; col: number }> = {
  "11-07": { name: "立冬", row: 1, col: 1 },
  "11-22": { name: "小雪", row: 1, col: 4 },
  "12-07": { name: "大雪", row: 1, col: 7 },
  "12-22": { name: "冬至", row: 1, col: 10 },
  "01-05": { name: "小寒", row: 1, col: 13 },
  "01-20": { name: "大寒", row: 1, col: 16 },
  "02-04": { name: "立春", row: 1, col: 19 },
  "02-19": { name: "雨水", row: 4, col: 19 },
  "03-05": { name: "惊蛰", row: 7, col: 19 },
  "03-20": { name: "春分", row: 10, col: 19 },
  "04-05": { name: "清明", row: 13, col: 19 },
  "04-20": { name: "谷雨", row: 16, col: 19 },
  "05-06": { name: "立夏", row: 19, col: 19 },
  "05-21": { name: "小满", row: 19, col: 16 },
  "06-06": { name: "芒种", row: 19, col: 13 },
  "06-21": { name: "夏至", row: 19, col: 10 },
  "07-07": { name: "小暑", row: 19, col: 7 },
  "07-22": { name: "大暑", row: 19, col: 4 },
  "08-08": { name: "立秋", row: 19, col: 1 },
  "08-23": { name: "处暑", row: 16, col: 1 },
  "09-08": { name: "白露", row: 13, col: 1 },
  "09-23": { name: "秋分", row: 10, col: 1 },
  "10-08": { name: "寒露", row: 7, col: 1 },
  "10-23": { name: "霜降", row: 4, col: 1 },
};

const N = 19;
const CENTER = 10; // 1-based center (10,10)

/** 从已有 Date 取本地年月日并构造 00:00 本地 */
function toLocalMidnight(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

// ---------------------------------------------------------------------------
// 冬至公历日期（当年冬至作为“年起点”的参照，全年从上年冬至起算）
// ---------------------------------------------------------------------------

function getWinterSolstice(year: number): Date {
  const day = Math.floor(
    22.5 + 0.2422 * (year - 2000) - Math.floor((year - 2000) / 4)
  );
  return new Date(year, 11, day);
}

// ---------------------------------------------------------------------------
// 全年日期数组 yearDays（365 或 366）：从上年冬至起按 index 递增，均为本地 00:00
// ---------------------------------------------------------------------------

function getYearDays(year: number): Date[] {
  const start = getWinterSolstice(year - 1);
  const isLeap =
    (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const len = isLeap ? 366 : 365;
  const out: Date[] = [];
  const y = start.getFullYear();
  const m = start.getMonth();
  const d = start.getDate();
  for (let i = 0; i < len; i++) {
    out.push(new Date(y, m, d + i));
  }
  return out;
}

function dateKey(d: Date): string {
  const month = d.getMonth() + 1;
  const day = d.getDate();
  return `${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
// STEP 1：标记节气日
// ---------------------------------------------------------------------------

function markYearDays(year: number): MarkedDay[] {
  const yearDaysArr = getYearDays(year);
  const marked: MarkedDay[] = [];
  for (const date of yearDaysArr) {
    const key = dateKey(date);
    const term = SOLAR_TERM_MAP[key];
    if (term) {
      marked.push({ date: toLocalMidnight(date), type: "solarTerm", name: term.name });
    } else {
      marked.push({ date: toLocalMidnight(date), type: "normal" });
    }
  }
  return marked;
}

// ---------------------------------------------------------------------------
// STEP 2 & 3：构建 19x19，先全部 empty，再放置 24 节气
// ---------------------------------------------------------------------------

function createEmptyBoard(): Board {
  const board: Board = [];
  for (let r = 0; r < N; r++) {
    board[r] = [];
    for (let c = 0; c < N; c++) {
      board[r][c] = { type: "empty" };
    }
  }
  return board;
}

function placeSolarTerms(board: Board, year: number, marked: MarkedDay[]): void {
  const solarTermDays = marked.filter((m) => m.type === "solarTerm");
  for (const m of solarTermDays) {
    if (m.type !== "solarTerm" || !m.name) continue;
    const key = dateKey(m.date);
    const term = SOLAR_TERM_MAP[key];
    if (!term) continue;
    const r = term.row - 1;
    const c = term.col - 1;
    const index = r * N + c;
    const date = toLocalMidnight(m.date);
    console.log("gridIndex:", index, "mappedDate:", `${date.getFullYear()}-${(date.getMonth()+1).toString().padStart(2,"0")}-${date.getDate().toString().padStart(2,"0")}`);
    board[r][c] = { type: "solarTerm", name: term.name, date };
  }
}

// ---------------------------------------------------------------------------
// STEP 4：标记闰点（平年 4 个，闰年 + (10,10)）
// ---------------------------------------------------------------------------

const LEAP_POINTS_PING: [number, number][] = [
  [4, 10],
  [10, 4],
  [10, 16],
  [16, 10],
];

function placeLeapPoints(board: Board, year: number): void {
  const isLeap =
    (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const points: [number, number][] = [...LEAP_POINTS_PING];
  if (isLeap) {
    points.push([10, 10]);
  }
  for (const [row, col] of points) {
    const r = row - 1;
    const c = col - 1;
    if (board[r][c].type === "empty") {
      board[r][c] = { type: "leap", mainDate: null, extraDate: null };
    }
  }
}

// ---------------------------------------------------------------------------
// STEP 7：螺旋顺序，从 (10,10) 顺时针向外，返回 361 个坐标 [row,col] 1-based
// 从中心开始，逐环生成；每环按顺时针：右→下→左→上
// ---------------------------------------------------------------------------

function spiralOrder(n: number): [number, number][] {
  const center = Math.floor(n / 2) + 1; // 1-based (10,10)
  const out: [number, number][] = [[center, center]];

  for (let k = 1; k < center; k++) {
    const top = center - k;
    const bottom = center + k;
    const left = center - k;
    const right = center + k;
    // 本环边界顺时针：(center, right) → (bottom, right) → (bottom, left) → (top, left) → (top, right) → (center-1, right)
    for (let r = center; r <= bottom; r++) out.push([r, right]);
    for (let c = right - 1; c >= left; c--) out.push([bottom, c]);
    for (let r = bottom - 1; r >= top; r--) out.push([r, left]);
    for (let c = left + 1; c <= right; c++) out.push([top, c]);
    for (let r = top + 1; r < center; r++) out.push([r, right]);
  }

  return out;
}

// ---------------------------------------------------------------------------
// STEP 5 & 6 & 8：普通日 + 可分配点 + 按螺旋顺序填充
// ---------------------------------------------------------------------------

function fillNormalDays(board: Board, normalDays: Date[]): void {
  const order = spiralOrder(N);
  const queue = [...normalDays];
  for (const [row, col] of order) {
    const r = row - 1;
    const c = col - 1;
    const cell = board[r][c];
    if (cell.type === "solarTerm" || cell.type === "leap") continue;
    if (cell.type === "empty" && queue.length > 0) {
      const raw = queue.shift()!;
      const date = toLocalMidnight(raw);
      const index = r * N + c;
      console.log("gridIndex:", index, "mappedDate:", `${date.getFullYear()}-${(date.getMonth()+1).toString().padStart(2,"0")}-${date.getDate().toString().padStart(2,"0")}`);
      board[r][c] = { type: "normal", date };
    }
  }
}

// ---------------------------------------------------------------------------
// STEP 9：闰点双日，剩余 normalDays 按时间顺序两两分配给闰点
// ---------------------------------------------------------------------------

function fillLeapExtraDates(board: Board, remaining: Date[]): void {
  const leapPositions: [number, number][] = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (board[r][c].type === "leap") {
        leapPositions.push([r, c]);
      }
    }
  }
  remaining.sort((a, b) => a.getTime() - b.getTime());
  let idx = 0;
  for (const [r, c] of leapPositions) {
    const cell = board[r][c];
    if (cell.type !== "leap") continue;
    const mainRaw = idx < remaining.length ? remaining[idx] : null;
    idx++;
    const extraRaw = idx < remaining.length ? remaining[idx] : null;
    idx++;
    const mainDate = mainRaw ? toLocalMidnight(mainRaw) : null;
    const extraDate = extraRaw ? toLocalMidnight(extraRaw) : null;
    const index = r * N + c;
    if (mainDate) console.log("gridIndex:", index, "mappedDate:", `${mainDate.getFullYear()}-${(mainDate.getMonth()+1).toString().padStart(2,"0")}-${mainDate.getDate().toString().padStart(2,"0")}`);
    if (extraDate) console.log("gridIndex:", index, "mappedDate:", `${extraDate.getFullYear()}-${(extraDate.getMonth()+1).toString().padStart(2,"0")}-${extraDate.getDate().toString().padStart(2,"0")}`);
    board[r][c] = { type: "leap", mainDate, extraDate };
  }
}

// ---------------------------------------------------------------------------
// buildBoard(year) 主函数
// ---------------------------------------------------------------------------

export function buildBoard(year: number): Board {
  // STEP 1：标记节气日
  const marked = markYearDays(year);
  const solarTermDays = marked.filter((m) => m.type === "solarTerm");
  if (solarTermDays.length !== 24) {
    console.warn("节气日数应为 24，实际: " + solarTermDays.length);
  }
  const normalMarked = marked.filter((m) => m.type === "normal");
  const normalDays = normalMarked.map((m) => m.date);

  // STEP 2
  const board = createEmptyBoard();

  // STEP 3
  placeSolarTerms(board, year, marked);

  // STEP 4
  placeLeapPoints(board, year);

  const isLeap =
    (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const leapCount = isLeap ? 5 : 4;
  const allocatableCount = 361 - 24 - leapCount; // 333 平年, 332 闰年

  // STEP 5 已在上面：normalDays
  // STEP 6：可分配点数量 = 361 - 24 - leapCount

  // STEP 8：按螺旋顺序填充普通日（只填 empty，遇到 solarTerm/leap 跳过）
  const normalForSpiral = normalDays.slice(0, allocatableCount);
  const remaining = normalDays.slice(allocatableCount);
  fillNormalDays(board, normalForSpiral);

  // STEP 9：剩余普通日按时间顺序两两分配给闰点
  fillLeapExtraDates(board, remaining);

  // STEP 10：校验并输出
  const yearDaysArr = getYearDays(year);
  let mainDatesCount = 0;
  let leapMainCount = 0;
  let leapExtraCount = 0;
  const usedDates = new Set<number>();

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const cell = board[r][c];
      if (cell.type === "solarTerm") {
        usedDates.add(cell.date.getTime());
      } else if (cell.type === "normal") {
        mainDatesCount++;
        usedDates.add(cell.date.getTime());
      } else if (cell.type === "leap") {
        if (cell.mainDate) {
          leapMainCount++;
          usedDates.add(cell.mainDate.getTime());
        }
        if (cell.extraDate) {
          leapExtraCount++;
          usedDates.add(cell.extraDate.getTime());
        }
      }
    }
  }

  const totalUsed = usedDates.size;
  const totalDays = yearDaysArr.length;
  const allUsed = totalUsed === totalDays;

  console.log("全年总日数: " + totalDays);
  console.log("节气日数: " + solarTermDays.length);
  console.log("普通主日数: " + mainDatesCount);
  console.log("闰点数量: " + leapCount);
  console.log("闰点双日数: " + (leapMainCount + leapExtraCount));
  console.log("是否所有日期都被使用: " + allUsed);
  if (!allUsed) {
    console.warn("未使用日期数: " + (totalDays - totalUsed));
  }

  return board;
}
