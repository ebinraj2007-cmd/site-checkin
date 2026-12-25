import { describe, expect, it } from "vitest";
import { ABOUT_MAX, checklist, knownJobs, listedJobs, toggleJob, tradeById, tradeFor, TRADES } from "@/lib/trades";

describe("trades", () => {
  it("recognises roles in the company's own words", () => {
    const id = (role: string) => tradeFor(role)?.id;
    expect(id("ELV")).toBe("elv");
    expect(id("CCTV Installer")).toBe("cctv");
    expect(id("ELV / CCTV technician")).toBe("elv");
    expect(id("Access control & intercom")).toBe("access");
    expect(id("Gate barriers")).toBe("gate");
    expect(id("Lighting control")).toBe("lighting");
    expect(id("KNX programmer")).toBe("lighting");
    expect(id("Lighting electrician")).toBe("electrical");
    expect(id("Audio video")).toBe("av");
    expect(id("AV technician")).toBe("av");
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
  it("keeps job titles and links between trades unambiguous", () => {
    const titles = TRADES.flatMap((t) => t.jobs.map((j) => j.title));
    expect(new Set(titles).size).toBe(titles.length);
    for (const id of TRADES.flatMap((t) => t.related ?? [])) expect(tradeById(id)).toBeDefined();
    expect(knownJobs("Jobs: Gate barrier installation, Site survey, Juggling").map((j) => j.title)).toEqual(["Gate barrier installation", "Site survey"]);
  });
  it("adds and removes jobs without touching the rest of the description", () => {
    const one = toggleJob("Covers Sharjah.", "Site survey");
    expect(one).toBe("Covers Sharjah.\nJobs: Site survey");
    expect(toggleJob(one, "Cable pulling")).toBe("Covers Sharjah.\nJobs: Site survey, Cable pulling");
    expect(toggleJob(one, "Site survey")).toBe("Covers Sharjah.");
    expect(toggleJob("", "Site survey")).toBe("Jobs: Site survey");
  });
});
