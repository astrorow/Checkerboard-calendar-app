import React, { useMemo, useState, useEffect } from "react";
import { Board } from "./Board";
import { InfoPanel } from "./InfoPanel";
import { DayDetailPanel } from "./DayDetailPanel";
import { useCalendarState } from "./useCalendarState";
import { buildBoard, type BoardCell } from "./boardBuilder";
import { getDayInfo } from "./utils/getDayInfo";

const GRID_SIZE = 19;

function getMappedDate(cell: BoardCell | null): Date | null {
  if (!cell) return null;
  if (cell.type === "normal" || cell.type === "solarTerm") return cell.date;
  if (cell.type === "leap") return cell.mainDate ?? cell.extraDate ?? null;
  return null;
}

function getJieqi(cell: BoardCell | null): string | null {
  return cell?.type === "solarTerm" ? cell.name : null;
}

const CalendarLayout = React.memo(function CalendarLayout(): React.ReactElement {
  const { selectedIndex, setSelectedIndex, selectedExplainResult } =
    useCalendarState();

  const [selectedCell, setSelectedCell] = useState<BoardCell | null>(null);

  const board = useMemo(
    () => buildBoard(new Date().getFullYear()),
    []
  );

  useEffect(() => {
    if (selectedCell == null && board.length > 0) {
      const r = Math.floor(selectedIndex / GRID_SIZE);
      const c = selectedIndex % GRID_SIZE;
      setSelectedCell(board[r]?.[c] ?? null);
    }
  }, [board, selectedIndex, selectedCell]);

  const mappedDate = useMemo(() => getMappedDate(selectedCell), [selectedCell]);
  const jieqi = useMemo(() => getJieqi(selectedCell), [selectedCell]);

  console.log("当前 selectedCell:", selectedCell);
  console.log("mappedDate:", mappedDate);
  console.log("jieqi:", jieqi);
  const dayInfo = useMemo(
    () => (mappedDate ? getDayInfo(mappedDate, jieqi) : null),
    [mappedDate, jieqi]
  );

  const infoPanelData = useMemo(() => {
    if (mappedDate == null) return selectedExplainResult;
    const d = mappedDate;
    const gregorianDate = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
    return {
      ...selectedExplainResult,
      dateLayer: {
        ...selectedExplainResult.dateLayer,
        gregorianDate,
        jieqi: jieqi ?? undefined,
      },
    };
  }, [selectedExplainResult, mappedDate, jieqi]);

  const handleSelect = (index: number, cell: BoardCell) => {
    setSelectedIndex(index);
    setSelectedCell(cell);
  };

  return (
    <>
      <Board selectedIndex={selectedIndex} onSelect={handleSelect} />
      <InfoPanel data={infoPanelData} />
      <DayDetailPanel dayInfo={dayInfo} />
    </>
  );
});

export default CalendarLayout;
