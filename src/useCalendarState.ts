// -----------------------------------------------------------------------------
// imports
// -----------------------------------------------------------------------------

import { useState, useMemo } from "react";
import { explainPointByIndex, type ExplainPointResult } from "./explainPoint";

// -----------------------------------------------------------------------------
// hook definition
// -----------------------------------------------------------------------------

export function useCalendarState(): {
  selectedIndex: number;
  setSelectedIndex: (value: number) => void;
  selectedExplainResult: ExplainPointResult;
} {
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  const selectedExplainResult = useMemo<ExplainPointResult>(() => {
    return explainPointByIndex(selectedIndex);
  }, [selectedIndex]);

  // -----------------------------------------------------------------------------
  // return
  // -----------------------------------------------------------------------------

  return {
    selectedIndex,
    setSelectedIndex,
    selectedExplainResult,
  };
}
