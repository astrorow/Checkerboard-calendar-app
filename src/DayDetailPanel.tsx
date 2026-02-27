import React from "react";
import type { DayInfo } from "./utils/getDayInfo";

type Props = {
  dayInfo: DayInfo | null;
};

export function DayDetailPanel({
  dayInfo,
}: Props): React.ReactElement | null {
  if (dayInfo == null) return null;

  const jieqiDisplay =
    dayInfo.jieqi != null && dayInfo.jieqi !== ""
      ? `${dayInfo.jieqi} 第1天`
      : "无节气信息";

  return (
    <section className="day-detail-panel" aria-label="日期详情">
      <div className="day-detail-row">
        <span className="day-detail-label">公历</span>
        <span>{dayInfo.solar}</span>
      </div>
      <div className="day-detail-row">
        <span className="day-detail-label">节气</span>
        <span>{jieqiDisplay}</span>
      </div>
    </section>
  );
}

export default DayDetailPanel;