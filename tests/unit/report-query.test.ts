import { describe, expect, it } from "vitest";
import { askReport, changePeriod, periodDays, periodLabel, readReportQuery, reportSearch, shiftReport } from "@/lib/report-query";

const TODAY = "2026-12-25"; // a Friday
const PEOPLE = [
  { id: "r", name: "Raju" },
  { id: "a", name: "Ali Hassan" },
  { id: "b", name: "Ali Omar" },
];
const current = readReportQuery({}, TODAY);
const ask = (text: string) => {
  const { period, from, to, worker, show, q } = askReport(text, PEOPLE, TODAY, current);
  return [period, from, to, worker, show, q].join("|");
};

describe("periods", () => {
  it("covers whole weeks from Monday and whole months", () => {
    expect(periodDays("week", TODAY)).toEqual({ from: "2026-12-21", to: "2026-12-27" });
    expect(periodDays("week", "2026-12-27")).toEqual({ from: "2026-12-21", to: "2026-12-27" });
    expect(periodDays("month", "2028-02-10")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });
  it("steps back and forward", () => {
    expect(shiftReport(current, -1)).toMatchObject({ from: "2026-11-01", to: "2026-11-30" });
    expect(shiftReport(current, 1)).toMatchObject({ from: "2027-01-01", to: "2027-01-31" });
    const dates = readReportQuery({ period: "dates", from: "2026-12-10", to: "2026-12-01" }, TODAY);
    expect(dates).toMatchObject({ from: "2026-12-01", to: "2026-12-10" });
    expect(shiftReport(dates, -1)).toMatchObject({ from: "2026-11-21", to: "2026-11-30" });
  });
  it("switches to the week with today in it", () => {
    expect(changePeriod(current, "week", TODAY)).toMatchObject({ from: "2026-12-21" });
    expect(changePeriod(shiftReport(current, -1), "day", TODAY)).toMatchObject({ from: "2026-11-01", to: "2026-11-01" });
  });
  it("survives the address bar, and ignores nonsense in it", () => {
    const r = { ...current, worker: "x", show: "late" as const, q: "ac & pump" };
    expect(readReportQuery(Object.fromEntries(new URLSearchParams(reportSearch(r))), TODAY)).toEqual(r);
    expect(readReportQuery({ period: "x", from: "2026-02-31", show: "toString" }, TODAY)).toEqual(current);
    expect(periodLabel(current)).toBe("December 2026");
  });
});

describe("askReport", () => {
  it("understands days, people, kinds of job and other words", () => {
    expect(ask("show me all work done by Raju last week")).toBe("week|2026-12-14|2026-12-20|r|done|");
    expect(ask("mega mall december")).toBe("month|2026-12-01|2026-12-31||done|mega mall");
    expect(ask("late jobs from 1 to 15 dec")).toBe("dates|2026-12-01|2026-12-15||late|");
    expect(ask("What did Raju do yesterday?")).toBe("day|2026-12-24|2026-12-24|r|done|");
    expect(ask("Ali Omar's jobs last month")).toBe("month|2026-11-01|2026-11-30|b|done|");
    expect(ask("AC service 3 march to 5 april 2026")).toBe("dates|2026-03-03|2026-04-05||done|ac service");
    expect(ask("20/12")).toBe("day|2026-12-20|2026-12-20||done|");
    expect(ask("last 7 days")).toBe("dates|2026-12-19|2026-12-25||done|");
    expect(ask("monday")).toBe("day|2026-12-21|2026-12-21||done|");
    expect(ask("last friday")).toBe("day|2026-12-18|2026-12-18||done|");
    expect(ask("not finished this month")).toBe("month|2026-12-01|2026-12-31||open|");
  });
  it("takes a date without a year as the latest one gone by", () => {
    expect(ask("27 dec")).toBe("day|2025-12-27|2025-12-27||done|");
    expect(ask("august 2025")).toBe("month|2025-08-01|2025-08-31||done|");
  });
  it("doesn't guess between two people with the same first name", () => {
    expect(ask("ali this week")).toBe("week|2026-12-21|2026-12-27||done|ali");
  });
  it("keeps the days on screen when none are typed", () => {
    expect(ask("raju")).toBe("month|2026-12-01|2026-12-31|r|done|");
  });
});
