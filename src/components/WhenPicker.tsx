"use client";

import { useState } from "react";
import { dateToLocalInput } from "@/lib/time";
import { inputClass } from "./ui";

// Date and start time as two simple choices. (A datetime-local box won't submit until every
// part is typed, AM/PM included, and people get stuck there.) Writes `scheduled_at` as
// "YYYY-MM-DDTHH:MM" in the company timezone, or "" for no time.
const DEFAULT_TIME = "09:00";

function timeLabel(value: string): string {
  const [h, m] = value.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

const TIMES = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`);

export function WhenPicker({ defaultValue, timezone }: { defaultValue: string; timezone: string }) {
  const [date, setDate] = useState(defaultValue.slice(0, 10));
  const [time, setTime] = useState(defaultValue.slice(11, 16));
  const times = !time || TIMES.includes(time) ? TIMES : [...TIMES, time].sort();
  const day = (offset: number) => dateToLocalInput(new Date(Date.now() + offset * 86_400_000), timezone).slice(0, 10);

  function pickDate(value: string) {
    setDate(value);
    if (value && !time) setTime(DEFAULT_TIME);
    if (!value) setTime("");
  }
  function pickTime(value: string) {
    setTime(value);
    if (value && !date) setDate(day(0));
    if (!value) setDate("");
  }

  const chip = "rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50";
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[1.2fr_1fr] gap-2">
        <input
          id="job-date"
          type="date"
          aria-label="Date"
          value={date}
          onChange={(e) => pickDate(e.target.value)}
          className={inputClass}
        />
        <select aria-label="Start time" value={time} onChange={(e) => pickTime(e.target.value)} className={inputClass}>
          <option value="">No time</option>
          {times.map((t) => (
            <option key={t} value={t}>
              {timeLabel(t)}
            </option>
          ))}
        </select>
      </div>
      <div className="flex gap-2">
        <button type="button" className={chip} onClick={() => pickDate(day(0))}>
          Today
        </button>
        <button type="button" className={chip} onClick={() => pickDate(day(1))}>
          Tomorrow
        </button>
        {date && (
          <button type="button" className={chip} onClick={() => pickDate("")}>
            Clear
          </button>
        )}
      </div>
      <input type="hidden" name="scheduled_at" value={date && time ? `${date}T${time}` : ""} />
    </div>
  );
}
