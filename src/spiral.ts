/**
 * N×N 棋盘螺旋编号系统（完全泛化版本）
 * 
 * 坐标系：
 * - 左下角 (0, 0)
 * - 右上角 (N-1, N-1)
 * - 天元 (CENTER, CENTER)，其中 CENTER = floor(N/2)
 * 
 * 编号规则：
 * - 从西北角 (0, N-1) 开始为 index=1
 * - 顺时针方向
 * - 外圈优先，向内螺旋递进
 * - 天元必须为 index = N²
 * 
 * 要求：N 必须为奇数
 */

// ============================================================================
// 常量定义
// ============================================================================

const N = 19;
const CENTER = Math.floor(N / 2);
const MAX_INDEX = N * N;
const MAX_COORD = N - 1;

// ============================================================================
// 数学推导：ring 起始索引的闭式公式
// ============================================================================

/**
 * 数学推导过程：
 * 
 * 设第 k 圈的周长为 perimeter(k) = 4 * (N - 2k - 1) = 4N - 8k - 4
 * 
 * 第 r 圈的起始索引为：
 *   startIndex(r) = 1 + ∑_{k=0}^{r-1} perimeter(k)
 *                 = 1 + ∑_{k=0}^{r-1} (4N - 8k - 4)
 *                 = 1 + ∑_{k=0}^{r-1} 4N - ∑_{k=0}^{r-1} 8k - ∑_{k=0}^{r-1} 4
 *                 = 1 + 4Nr - 8 * (r-1)r/2 - 4r
 *                 = 1 + 4Nr - 4r(r-1) - 4r
 *                 = 1 + 4Nr - 4r² + 4r - 4r
 *                 = 1 + 4Nr - 4r²
 *                 = 1 + 4r(N - r)
 * 
 * 验证：
 *   - r=0: startIndex(0) = 1 + 0 = 1 ✓
 *   - r=1: startIndex(1) = 1 + 4(N-1) = 4N - 3 ✓
 *   - r=CENTER: startIndex(CENTER) = 1 + 4*CENTER*(N-CENTER) = N² (天元) ✓
 * 
 * 时间复杂度：O(1)
 */

/**
 * 计算指定圈数的周长
 * @param ring 圈数（0 为最外圈）
 * @param n 棋盘大小（默认使用常量 N）
 * @returns 该圈的周长
 * 
 * 时间复杂度：O(1)
 */
function getRingPerimeter(ring: number, n: number = N): number {
  const center = Math.floor(n / 2);
  if (ring === center) {
    // 最内圈（天元）只有 1 个点
    return 1;
  }
  return 4 * (n - 2 * ring - 1);
}

/**
 * 计算第 ring 圈的起始索引（闭式公式，O(1)）
 * @param ring 圈数（0 为最外圈）
 * @param n 棋盘大小（默认使用常量 N）
 * @returns 该圈的起始索引
 * 
 * 公式：startIndex(r) = 1 + 4r(N - r)
 * 
 * 时间复杂度：O(1)
 */
function getRingStartIndex(ring: number, n: number = N): number {
  if (ring === 0) {
    return 1;
  }
  const center = Math.floor(n / 2);
  const maxIndex = n * n;
  if (ring === center) {
    return maxIndex;
  }
  return 1 + 4 * ring * (n - ring);
}

/**
 * 判断坐标所在的圈数（完全泛化）
 * @param x 横坐标
 * @param y 纵坐标
 * @param n 棋盘大小（默认使用常量 N）
 * @returns 圈数（0 为最外圈，floor(n/2) 为天元）
 * 
 * 时间复杂度：O(1)
 */
function getRing(x: number, y: number, n: number = N): number {
  const maxCoord = n - 1;
  const distToTop = y;
  const distToRight = maxCoord - x;
  const distToBottom = maxCoord - y;
  const distToLeft = x;
  
  return Math.min(distToTop, distToRight, distToBottom, distToLeft);
}

/**
 * 将坐标转换为索引
 * @param x 横坐标 (0 到 n-1)
 * @param y 纵坐标 (0 到 n-1)
 * @param n 棋盘大小（默认使用常量 N，必须为奇数）
 * @returns 索引 (1 到 n²)
 * 
 * 时间复杂度：O(1)
 * - getRing: O(1)
 * - getRingStartIndex: O(1)
 * - 其余计算：O(1)
 */
export function coordToIndex(x: number, y: number, n: number = N): number {
  if (n % 2 === 0) {
    throw new Error(`N 必须为奇数: ${n}`);
  }
  const maxCoord = n - 1;
  if (x < 0 || x > maxCoord || y < 0 || y > maxCoord) {
    throw new Error(`坐标超出范围: (${x}, ${y}), N=${n}`);
  }
  
  const ring = getRing(x, y, n);
  const center = Math.floor(n / 2);
  const maxIndex = n * n;
  
  // 天元是最内圈，只有 1 个点
  if (ring === center) {
    return maxIndex;
  }
  
  // 计算该圈的起始索引（O(1)）
  const startIndex = getRingStartIndex(ring, n);
  
  // 计算在该圈中的相对位置
  const ringSize = n - 2 * ring;
  const maxRingCoord = maxCoord - ring;
  let offset = 0;
  
  // 判断点在圈的哪一边
  if (y === maxRingCoord && x >= ring && x < maxRingCoord) {
    // 上边（不包括右上角）
    offset = x - ring;
  } else if (x === maxRingCoord && y >= ring && y < maxRingCoord) {
    // 右边（不包括右下角）
    offset = (ringSize - 1) + (maxRingCoord - y);
  } else if (y === ring && x > ring && x <= maxRingCoord) {
    // 下边（不包括左下角）
    offset = 2 * (ringSize - 1) + (maxRingCoord - x);
  } else if (x === ring && y > ring && y <= maxRingCoord) {
    // 左边（不包括左上角）
    offset = 3 * (ringSize - 1) + (y - ring - 1);
  } else {
    // 四个角点
    if (x === ring && y === maxRingCoord) {
      // 左上角（起始点）
      offset = 0;
    } else if (x === maxRingCoord && y === maxRingCoord) {
      // 右上角
      offset = ringSize - 1;
    } else if (x === maxRingCoord && y === ring) {
      // 右下角
      offset = 2 * (ringSize - 1);
    } else if (x === ring && y === ring) {
      // 左下角
      offset = 3 * (ringSize - 1);
    }
  }
  
  return startIndex + offset;
}

/**
 * 将索引转换为坐标
 * @param index 索引 (1 到 n²)
 * @param n 棋盘大小（默认使用常量 N，必须为奇数）
 * @returns 坐标 {x, y}
 * 
 * 时间复杂度：O(N)
 * - 最坏情况：需要遍历所有圈找到目标圈，最多 floor(n/2) ≈ n/2 次
 * - 平均情况：O(N)
 * - 可以使用二分搜索优化到 O(log N)，但 O(N) 已满足要求
 */
export function indexToCoord(index: number, n: number = N): { x: number; y: number } {
  if (n % 2 === 0) {
    throw new Error(`N 必须为奇数: ${n}`);
  }
  const maxIndex = n * n;
  if (index < 1 || index > maxIndex) {
    throw new Error(`索引超出范围: ${index}, N=${n}, 期望范围 1-${maxIndex}`);
  }
  
  const center = Math.floor(n / 2);
  const maxCoord = n - 1;
  
  // 天元是最后一个
  if (index === maxIndex) {
    return { x: center, y: center };
  }
  
  // 找到索引所在的圈（线性搜索，O(N)）
  // 可以使用二分搜索优化到 O(log N)，但 O(N) 已满足要求
  let ring = 0;
  let startIndex = getRingStartIndex(ring, n);
  let nextStartIndex = getRingStartIndex(ring + 1, n);
  
  while (index >= nextStartIndex) {
    ring++;
    startIndex = nextStartIndex;
    nextStartIndex = getRingStartIndex(ring + 1, n);
  }
  
  // 计算在该圈中的偏移
  const offset = index - startIndex;
  const ringSize = n - 2 * ring;
  const maxRingCoord = maxCoord - ring;
  
  let x: number, y: number;
  
  if (offset < ringSize - 1) {
    // 上边（不包括右上角）
    x = ring + offset;
    y = maxRingCoord;
  } else if (offset < 2 * (ringSize - 1)) {
    // 右边（不包括右下角）
    x = maxRingCoord;
    y = maxRingCoord - (offset - (ringSize - 1));
  } else if (offset < 3 * (ringSize - 1)) {
    // 下边（不包括左下角）
    x = maxRingCoord - (offset - 2 * (ringSize - 1));
    y = ring;
  } else {
    // 左边（不包括左上角）
    x = ring;
    y = ring + 1 + (offset - 3 * (ringSize - 1));
  }
  
  return { x, y };
}

/**
 * 验证映射的双射性和互逆性
 * @param testN 可选的测试棋盘大小（默认使用常量 N）
 * @returns 验证是否通过
 * 
 * 时间复杂度：O(N³)
 * - 遍历所有坐标: O(N²)
 * - 每个坐标调用 coordToIndex: O(1)
 * - 每个索引调用 indexToCoord: O(N)
 * - 总体：O(N²) + O(N²) * O(N) = O(N³)
 */
export function validateMapping(testN?: number): boolean {
  const boardSize = testN ?? N;
  
  if (boardSize % 2 === 0) {
    console.error(`N 必须为奇数: ${boardSize}`);
    return false;
  }
  
  const allIndices = new Set<number>();
  const allCoords = new Set<string>();
  const totalPoints = boardSize * boardSize;
  const tengenRing = Math.floor(boardSize / 2);
  const maxCoord = boardSize - 1;
  
  // 验证所有坐标到索引的映射
  for (let x = 0; x < boardSize; x++) {
    for (let y = 0; y < boardSize; y++) {
      const index = coordToIndex(x, y, boardSize);
      const coordKey = `${x},${y}`;
      
      // 检查索引唯一性
      if (allIndices.has(index)) {
        console.error(`索引 ${index} 重复: 坐标 (${x}, ${y}), N=${boardSize}`);
        return false;
      }
      allIndices.add(index);
      
      // 检查坐标唯一性
      if (allCoords.has(coordKey)) {
        console.error(`坐标 (${x}, ${y}) 重复, N=${boardSize}`);
        return false;
      }
      allCoords.add(coordKey);
    }
  }
  
  // 验证索引范围
  if (allIndices.size !== totalPoints) {
    console.error(`索引总数不正确: ${allIndices.size}, 期望 ${totalPoints}, N=${boardSize}`);
    return false;
  }
  
  const minIndex = Math.min(...Array.from(allIndices));
  const maxIndex = Math.max(...Array.from(allIndices));
  if (minIndex !== 1 || maxIndex !== totalPoints) {
    console.error(`索引范围不正确: ${minIndex}-${maxIndex}, 期望 1-${totalPoints}, N=${boardSize}`);
    return false;
  }
  
  // 验证互逆性：coordToIndex -> indexToCoord
  for (let x = 0; x < boardSize; x++) {
    for (let y = 0; y < boardSize; y++) {
      const index = coordToIndex(x, y, boardSize);
      const coord = indexToCoord(index, boardSize);
      if (coord.x !== x || coord.y !== y) {
        console.error(`互逆性失败: coordToIndex(${x}, ${y}, ${boardSize}) = ${index}, 但 indexToCoord(${index}, ${boardSize}) = (${coord.x}, ${coord.y})`);
        return false;
      }
    }
  }
  
  // 验证互逆性：indexToCoord -> coordToIndex
  for (let index = 1; index <= totalPoints; index++) {
    const coord = indexToCoord(index, boardSize);
    const reverseIndex = coordToIndex(coord.x, coord.y, boardSize);
    if (reverseIndex !== index) {
      console.error(`互逆性失败: indexToCoord(${index}, ${boardSize}) = (${coord.x}, ${coord.y}), 但 coordToIndex(${coord.x}, ${coord.y}, ${boardSize}) = ${reverseIndex}`);
      return false;
    }
  }
  
  // 验证天元
  const tengenIndex = coordToIndex(tengenRing, tengenRing, boardSize);
  if (tengenIndex !== totalPoints) {
    console.error(`天元索引不正确: ${tengenIndex}, 期望 ${totalPoints}, N=${boardSize}`);
    return false;
  }
  
  const tengenCoord = indexToCoord(totalPoints, boardSize);
  if (tengenCoord.x !== tengenRing || tengenCoord.y !== tengenRing) {
    console.error(`天元坐标不正确: (${tengenCoord.x}, ${tengenCoord.y}), 期望 (${tengenRing}, ${tengenRing}), N=${boardSize}`);
    return false;
  }
  
  // 验证起始点（西北角）
  const startIndex = coordToIndex(0, maxCoord, boardSize);
  if (startIndex !== 1) {
    console.error(`起始点索引不正确: ${startIndex}, 期望 1, N=${boardSize}`);
    return false;
  }
  
  const startCoord = indexToCoord(1, boardSize);
  if (startCoord.x !== 0 || startCoord.y !== maxCoord) {
    console.error(`起始点坐标不正确: (${startCoord.x}, ${startCoord.y}), 期望 (0, ${maxCoord}), N=${boardSize}`);
    return false;
  }
  
  return true;
}

// ============================================================================
// 算法时间复杂度总结
// ============================================================================

/**
 * 时间复杂度分析：
 * 
 * 1. coordToIndex(x, y): O(1)
 *    - getRing: O(1) - 简单的 min 运算
 *    - getRingStartIndex: O(1) - 闭式公式计算
 *    - 偏移计算: O(1) - 简单的算术运算
 * 
 * 2. indexToCoord(index): O(N)
 *    - 查找 ring: O(N) - 线性搜索，最多 floor(N/2) 次
 *    - 坐标计算: O(1) - 简单的算术运算
 *    - 注：可以使用二分搜索优化到 O(log N)，但 O(N) 已满足要求
 * 
 * 3. validateMapping(N): O(N²) 或 O(N³)
 *    - 遍历所有坐标: O(N²)
 *    - 每个坐标调用 coordToIndex: O(1)
 *    - 每个索引调用 indexToCoord: O(N)
 *    - 总体：O(N²) + O(N²) * O(N) = O(N³)
 * 
 * 空间复杂度：
 * - 所有函数：O(1)（不包括 validateMapping 中的验证数据结构）
 * - validateMapping: O(N²)（用于存储映射关系）
 */
