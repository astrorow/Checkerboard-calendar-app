import { Solar } from "lunar-typescript";

export interface DayInfo {
  solar: string;
  jieqi: string | null;
}

export function getDayInfo(date: Date, jieqiFromCell?: string): DayInfo {
  console.log("🔥🔥🔥 REAL GET DAY INFO RUNNING 🔥🔥🔥");
  console.log("传入节气:", jieqiFromCell);

  const solar = Solar.fromDate(date);

  return {
    solar: `${solar.getYear()}年${solar.getMonth()}月${solar.getDay()}日`,
    jieqi: jieqiFromCell ?? null,
  };
}