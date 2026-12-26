const ms = 86400000;
export function today(now = new Date()) {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / ms;
}
export function iso(day: number) {
  return new Date(day * ms).toISOString().slice(0, 10);
}
export function parseDay(value: string) {
  const day = Date.parse(value + "T00:00:00Z") / ms;
  return Number.isInteger(day) &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    iso(day) === value
    ? day
    : NaN;
}
export function date(
  day: number,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
) {
  return new Date(day * ms).toLocaleDateString("en-GB", {
    ...options,
    timeZone: "UTC",
  });
}
export const short = (d: number) => date(d, { day: "numeric", month: "short" });
export const weekday = (d: number) => date(d, { weekday: "long" });
export const fields = {
  weight: ["Weight", "kg", 300],
  sleep: ["Sleep", "h", 24],
  energy: ["Energy", "/5", 5],
  push: ["Clean push-ups", "reps", 1000],
  pull: ["Clean pull-ups", "reps", 1000],
  plank: ["Plank", "sec", 9999],
  run: ["Continuous run", "km", 100],
  steps: ["Steps", "steps", 200000],
  protein: ["Protein", "g", 600],
} as const;
export type Metric = keyof typeof fields;
export const metrics = Object.keys(fields) as Metric[];
export const targetDefaults = {
  weight: "70–73",
  push: "30–35",
  pull: "6–8",
  plank: "120",
  run: "5",
  sleep: "8–9",
  steps: "8000–12000",
  protein: "100–125",
  sessions: "5",
  energy: "Consistent daytime energy",
  body: "Leaner, stronger physique",
  hydration: "Drink to thirst and account for sweat loss.",
};
export type Goal = keyof typeof targetDefaults;
export const goals = Object.keys(targetDefaults) as Goal[];
export const descriptions = {
  body: "Body composition",
  hydration: "Hydration",
  sessions: "Training days per week",
};
export const goalName = (k: Goal) =>
  k in descriptions
    ? descriptions[k as keyof typeof descriptions]
    : fields[k as Metric][0];
export const textGoal = (key: Goal) =>
  ["energy", "hydration", "body"].includes(key);
export type Units = "metric" | "imperial";
export type Preferences = {
  name: string;
  age: number;
  height: number;
  starting: string;
  units: Units;
  theme: "dark" | "light" | "system";
  compact: boolean;
  reduced: boolean;
  court: "either" | "tennis" | "footwork";
};
export const defaults: Preferences = {
  name: "Max",
  age: 19,
  height: 173,
  starting: "78–80",
  units: "metric",
  theme: "dark",
  compact: false,
  reduced: false,
  court: "either",
};
export type Values = Partial<Record<Metric | string, string | number>>;
export type Entry = { checks: Record<string, boolean>; log: Values };
export type Plan = {
  start: number;
  duration: number;
  days: Record<string, Entry>;
  prefs: Preferences;
  targets: typeof targetDefaults;
  scheduleVersion: 2;
  version: 4;
};
export const initial = (): Plan => ({
  start: parseDay("2027-01-06"),
  duration: 90,
  prefs: { ...defaults },
  targets: { ...targetDefaults },
  days: {},
  version: 4,
  scheduleVersion: 2,
});
export const empty = (): Entry => ({ checks: {}, log: {} });
export const round = (n: number) => Math.round(n * 100) / 100;
export function factor(k: string, u: Units) {
  return u === "metric"
    ? 1
    : k === "weight"
      ? 2.20462262
      : k === "height"
        ? 1 / 2.54
        : k === "run"
          ? 0.62137119
          : 1;
}
export function unit(k: string, u: Units) {
  if (u === "imperial" && ["weight", "height", "run"].includes(k))
    return k === "weight" ? "lb" : k === "height" ? "in" : "mi";
  return k === "height"
    ? "cm"
    : k === "sessions"
      ? "days"
      : (fields[k as Metric]?.[1] ?? "");
}
export const has = (v: unknown) => v !== undefined && v !== "" && v !== null;
export const parts = (v: string) => v.split(/\s*[–-]\s*/).map(Number);
export function display(
  v: string | number | undefined,
  k: string,
  u: Units,
  withUnit = true,
) {
  if (!has(v)) return "—";
  const values = parts(String(v)).map((n) => round(n * factor(k, u)));
  return (
    values
      .map((n) => (withUnit ? n.toLocaleString("en-US") : String(n)))
      .join("–") + (withUnit ? " " + unit(k, u) : "")
  );
}
export const canonical = (value: string, k: string, u: Units) =>
  parts(value)
    .map((n) => round(n / factor(k, u)))
    .join("–");
export function validRange(value: string, k: string, u: Units) {
  if (!/^\d+(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?$/.test(value)) return false;
  const ns = parts(value);
  const max = k === "sessions" ? 7 : fields[k as Metric][2] * factor(k, u);
  return (
    ns[0] <= ns[ns.length - 1] &&
    ns.every(
      (n) =>
        n > 0 &&
        n <= round(max) &&
        (["weight", "sleep", "run"].includes(k) || Number.isInteger(n)),
    )
  );
}
export const end = (p: Plan) => p.start + p.duration - 1;
export const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
export function status(p: Plan, d: number) {
  const number = clamp(d - p.start + 1, 0, p.duration),
    before = d < p.start,
    after = d > end(p);
  return {
    number,
    before,
    after,
    focus: clamp(d, p.start, end(p)),
    remaining: Math.max(0, end(p) - Math.max(d, p.start) + 1),
    percent: Math.floor((number / p.duration) * 100),
    label: before
      ? "Starts in " + (p.start - d) + (p.start - d === 1 ? " day" : " days")
      : after
        ? "Plan complete"
        : "Day " + number + " of " + p.duration,
  };
}
export const week = (p: Plan, d: number) => Math.floor((d - p.start) / 7) + 1;
export const weekStart = (p: Plan, d: number) => p.start + 7 * (week(p, d) - 1);
export const records = (p: Plan) => Object.keys(p.days).sort().reverse();
export const latest = (p: Plan, k: Metric, d: number) =>
  records(p).find((s) => s <= iso(d) && has(p.days[s].log[k]));
export const isEntry = (e: Entry) =>
  Object.values(e.log).some(has) || Object.values(e.checks).some(Boolean);
export function changeDay(p: Plan, d: number, e: Entry) {
  const days = { ...p.days };
  if (isEntry(e)) days[iso(d)] = e;
  else delete days[iso(d)];
  return { ...p, days };
}
