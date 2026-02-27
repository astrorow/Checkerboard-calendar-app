import React, { useMemo } from "react";
import "./Board.css";
import { buildBoard, type BoardCell } from "./boardBuilder";

// -----------------------------------------------------------------------------
// types
// -----------------------------------------------------------------------------

export interface BoardProps {
  selectedIndex: number;
  onSelect: (index: number, cell: BoardCell) => void;
}

const GRID_SIZE = 19;
const BOARD_SIZE = GRID_SIZE * GRID_SIZE;

function formatDate(d: Date): string {
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

// -----------------------------------------------------------------------------
// Board component
// -----------------------------------------------------------------------------

export const Board = React.memo(function Board({
  selectedIndex,
  onSelect,
}: BoardProps): React.ReactElement {
  const board = useMemo(() => buildBoard(new Date().getFullYear()), []);

  const cells: React.ReactNode[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const index = r * GRID_SIZE + c;
      const cell = board[r][c];
      const top = 20 + r * 40;
      const left = 20 + c * 40;
      const isSelected = index === selectedIndex;

      cells.push(
        <button
          key={index}
          type="button"
          role="gridcell"
          aria-selected={isSelected}
          data-index={index}
          className={`board-point point ${cell.type} ${isSelected ? "selected" : ""}`}
          style={{ top: `${top}px`, left: `${left}px` }}
          onClick={() => onSelect(index, cell)}
        >
          {cell.type === "solarTerm" && (
            <>
              <div className="solar-name">{cell.name}</div>
              <div className="solar-date">{formatDate(cell.date)}</div>
            </>
          )}

          {cell.type === "normal" && (
            <div className="normal-date">{formatDate(cell.date)}</div>
          )}

          {cell.type === "leap" && (
            <>
              <div className="leap-star">★</div>
              <div className="leap-main">
                {cell.mainDate != null ? formatDate(cell.mainDate) : ""}
              </div>
              <div className="leap-extra">
                {cell.extraDate != null ? formatDate(cell.extraDate) : ""}
              </div>
            </>
          )}

          {cell.type === "empty" && <div className="normal-date">—</div>}
        </button>
      );
    }
  }

  return (
    <div className="board" role="grid" aria-label="棋盘">
      {Array.from({ length: 19 }).map((_, i) => (
        <div
          key={`h-${i}`}
          className="line horizontal"
          style={{ top: `${20 + i * 40}px` }}
        />
      ))}

      {Array.from({ length: 19 }).map((_, i) => (
        <div
          key={`v-${i}`}
          className="line vertical"
          style={{ left: `${20 + i * 40}px` }}
        />
      ))}

      {cells}
    </div>
  );
});

export default Board;
