import { describe, expect, it } from "vitest";
import { ABOUT_MAX, checklist, listedJobs, toggleJob, tradeFor, TRADES } from "@/lib/trades";

describe("trades", () => {
  it("recognises roles in the company's own words", () => {
    const id = (role: string) => tradeFor(role)?.id;
    expect(id("ELV")).toBe("elv");
    expect(id("CCTV Installer")).toBe("elv");
    expect(id("IT technician")).toBe("it");
    expect(id("Senior A/C tech")).toBe("ac");
    expect(id("HVAC Technician")).toBe("ac");
    expect(id("Fire alarm & ELV")).toBe("fire");
    expect(id("electrician")).toBe("electrical");
    expect(id("Painter")).toBe("fitout");
    expect(id("Technician")).toBeUndefined();
    expect(id("Accountant")).toBeUndefined();
    expect(id("")).toBeUndefined();
  });
  it("matches every suggested role to its own trade", () => {
    for (const t of TRADES) expect(tradeFor(t.role)).toBe(t);
  });
  it("has job titles that survive the description line and checklists that fit", () => {
    for (const t of TRADES) {
      expect(new Set(t.jobs.map((j) => j.title)).size).toBe(t.jobs.length);
      for (const j of t.jobs) {
        expect(j.title).not.toContain(",");
        expect(checklist(j).length).toBeLessThan(2000);
      }
      const all = t.jobs.reduce((about, j) => toggleJob(about, j.title), t.about);
      expect(listedJobs(all)).toEqual(t.jobs.map((j) => j.title));
      expect(all.length).toBeLessThanOrEqual(ABOUT_MAX);
    }
  });
  it("adds and removes jobs without touching the rest of the description", () => {
    const one = toggleJob("Covers Sharjah.", "Site survey");
    expect(one).toBe("Covers Sharjah.\nJobs: Site survey");
    expect(toggleJob(one, "Cable pulling")).toBe("Covers Sharjah.\nJobs: Site survey, Cable pulling");
    expect(toggleJob(one, "Site survey")).toBe("Covers Sharjah.");
    expect(toggleJob("", "Site survey")).toBe("Jobs: Site survey");
  });
});
