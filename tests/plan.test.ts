// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import {
  initial,
  today,
  status,
  parseDay,
  end,
  iso,
  week,
  changeDay,
  empty,
  display,
  canonical,
  latest,
  validRange,
} from "../src/data/plan";
import { weekStats, schedule, run } from "../src/data/workouts";
import { decode, encode, key, read, write } from "../src/utils/storage";
const p = initial(),
  d = p.start;
describe("Local calendar", () => {
  it("uses local parts and keeps leap days", () => {
    expect(today(new Date(2027, 0, 6, 0, 5))).toBe(d);
    expect(iso(parseDay("2028-02-28") + 1)).toBe("2028-02-29");
    expect(parseDay("2027-02-29")).toBeNaN();
  });
  it("counts 90 dates including the start and last date", () => {
    expect(iso(d)).toBe("2027-01-06");
    expect(iso(end(p))).toBe("2027-04-05");
    expect(status(p, d - 1)).toMatchObject({
      number: 0,
      before: true,
      percent: 0,
      remaining: 90,
    });
    expect(status(p, d).number).toBe(1);
    expect(status(p, end(p))).toMatchObject({
      number: 90,
      after: false,
      percent: 100,
    });
    expect(status(p, d + 94)).toMatchObject({
      after: true,
      remaining: 0,
      percent: 100,
    });
    expect(week(p, d + 89)).toBe(13);
  });
  it("respects custom durations", () =>
    expect(status({ ...p, duration: 1 }, d + 1).after).toBe(true));
});
describe("Training", () => {
  it("matches all weekdays and keeps rest days free of step targets", () => {
    expect(
      Array.from({ length: 7 }, (_, i) => schedule(p, d + i).title),
    ).toEqual([
      "Pull",
      "Easy day",
      "Legs",
      "Court day",
      "Rest day",
      "Push",
      "Run",
    ]);
    for (let i = 0; i < 90; i++) {
      const s = schedule(p, d + i);
      expect(s.groups[2].tasks.some((t) => t.label === "Daily steps")).toBe(
        s.active,
      );
      expect(s.groups[0].tasks[0].label === "Warm-up").toBe(s.active);
    }
  });
  it("uses progressive intervals and two distinct final phases", () => {
    [
      [1, 2, 8],
      [2, 2, 7],
      [3, 2, 6],
      [5, 2, 4],
      [8, 2, 3],
      [12, 2, 2],
    ].forEach(([j, w, n], i) =>
      expect(schedule(p, d + 6 + i * 7).groups[0].tasks[1].hint).toContain(
        "Jog " + j + " min, walk " + w + " min. Repeat " + n,
      ),
    );
    expect(run(7, "5 km")).toContain("25–30");
    expect(run(9, "5 km")).toContain("Continuous run");
  });
  it("counts completed sessions once and preserves dates on reschedule", () => {
    const e = empty();
    for (const t of schedule(p, d).groups[0].tasks) e.checks[t.id] = true;
    e.log = { weight: 79, sleep: 0, notes: "entry" };
    const next = changeDay(p, d, e);
    expect(schedule(next, d).done).toBe(6);
    expect(weekStats(next, d)).toEqual({
      sessions: 1,
      weight: 79,
      sleep: 0,
      energy: undefined,
    });
    expect(latest({ ...next, start: d + 2 }, "weight", d + 2)).toBe(iso(d));
    expect(schedule(next, d + 1).done).toBe(0);
  });
  it("uses custom targets and Saturday choice", () => {
    const a = initial();
    a.targets.protein = "111";
    a.prefs.court = "tennis";
    expect(schedule(a, d + 3).groups[0].tasks[1].hint).not.toContain(
      "footwork",
    );
    expect(schedule(a, d).groups[1].tasks.at(-1)?.hint).toBe("111 g");
  });
  it("converts ranges and rejects reversed values", () => {
    expect(display(1, "weight", "imperial")).toBe("2.2 lb");
    expect(canonical("2.2", "weight", "imperial")).toBe("1");
    expect(validRange("40–30", "push", "metric")).toBe(false);
  });
});
describe("Storage", () => {
  beforeEach(() => localStorage.clear());
  it("loads both legacy formats without changing the source", () => {
    const days = {
      "2026-12-26": {
        checks: { "0-Warm-up": true },
        log: { notes: "old", run: "0", protein: "" },
      },
    };
    for (const scheduleVersion of [undefined, 2]) {
      const raw = JSON.stringify({ start: d - 11, scheduleVersion, days });
      localStorage.setItem(key, raw);
      const { plan } = read(localStorage);
      expect(iso(plan.start)).toBe("2026-12-26");
      expect(plan.days).toEqual(days);
      expect(localStorage.getItem(key)).toBe(raw);
      expect(schedule(plan, d - 11).done).toBe(1);
      expect(decode(encode(plan))).toEqual(plan);
    }
  });
  it("saves preferences, protects conflicting tabs and deletes only tracker data", () => {
    const a = initial();
    a.prefs.theme = "light";
    a.prefs.name = "User";
    a.targets.pull = "9";
    localStorage.setItem("other", "ok");
    const raw = write(localStorage, a, null);
    expect(read(localStorage).plan).toEqual(a);
    expect(() => write(localStorage, p, null)).toThrow();
    write(localStorage, null, raw);
    expect(localStorage.getItem(key)).toBeNull();
    expect(localStorage.getItem("other")).toBe("ok");
  });
  it.each([
    "bad",
    "{}",
    "null",
    JSON.stringify({ ...p, version: 100 }),
    JSON.stringify({ ...p, days: { "2027-02-31": empty() } }),
    JSON.stringify({
      ...p,
      days: { [iso(d)]: { checks: { a: "yes" }, log: {} } },
    }),
    JSON.stringify({
      ...p,
      days: { [iso(d)]: { checks: {}, log: { weight: -1 } } },
    }),
    JSON.stringify({ ...p, targets: {} }),
  ])("rejects broken backups without writing", (raw) => {
    localStorage.setItem(key, raw);
    expect(() => read(localStorage)).toThrow();
    expect(localStorage.getItem(key)).toBe(raw);
  });
});
