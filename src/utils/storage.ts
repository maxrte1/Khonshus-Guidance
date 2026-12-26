import {
  fields,
  goals,
  initial,
  iso,
  parseDay,
  textGoal,
  today,
  validRange,
  type Metric,
  type Plan,
} from "../data/plan";
export const key = "khonshu.plan.v1";
function object(value: unknown): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    !Object.hasOwn(value, "__proto__")
  );
}
function valid(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
export function decode(raw: string): Plan {
  const data: unknown = JSON.parse(raw);
  valid(
    object(data) &&
      object(data.days) &&
      typeof data.start === "number" &&
      Number.isInteger(data.start) &&
      data.start >= parseDay("1000-01-01") &&
      data.start <= parseDay("9990-12-31"),
    "Invalid plan or start date.",
  );
  valid(
    data.version === undefined || data.version === 4,
    "Unsupported backup version.",
  );
  for (const [day, item] of Object.entries(data.days)) {
    valid(
      Number.isFinite(parseDay(day)) &&
        object(item) &&
        object(item.checks) &&
        object(item.log),
      "Invalid date or record.",
    );
    valid(
      Object.values(item.checks).every((v) => typeof v === "boolean"),
      "Invalid habit status.",
    );
    for (const [k, v] of Object.entries(item.log)) {
      if (k === "notes") {
        valid(typeof v === "string", "Invalid notes.");
        continue;
      }
      valid(
        Object.hasOwn(fields, k) &&
          (typeof v === "number" || typeof v === "string") &&
          (v === "" ||
            (String(v).trim() !== "" &&
              Number.isFinite(+v) &&
              +v >= (k === "energy" ? 1 : 0) &&
              +v <= fields[k as Metric][2])),
        "Invalid measurement on " + day,
      );
    }
  }
  // Legacy records already use calendar-day keys. Only supply missing metadata in memory.
  const p = initial();
  if (data.version === 4) {
    valid(
      typeof data.duration === "number" &&
        Number.isInteger(data.duration) &&
        data.duration >= 1 &&
        data.duration <= 3650,
      "Invalid duration.",
    );
    valid(object(data.prefs) && object(data.targets), "Incomplete settings.");
    const a = data.prefs;
    valid(
      typeof a.name === "string" &&
        a.name.trim() &&
        typeof a.age === "number" &&
        Number.isInteger(a.age) &&
        a.age > 0 &&
        a.age <= 125 &&
        typeof a.height === "number" &&
        a.height > 0 &&
        a.height <= 300 &&
        typeof a.starting === "string" &&
        validRange(a.starting, "weight", "metric"),
      "Invalid profile.",
    );
    valid(
      typeof a.reduced === "boolean" &&
        typeof a.compact === "boolean" &&
        ["light", "dark", "system"].some((t) => a.theme === t) &&
        ["metric", "imperial"].some((u) => a.units === u) &&
        ["either", "tennis", "footwork"].some((c) => a.court === c),
      "Invalid preferences.",
    );
    for (const k of goals) {
      const v = data.targets[k];
      valid(
        typeof v === "string" &&
          v.trim() &&
          (textGoal(k) || validRange(v, k, "metric")) &&
          (k !== "sessions" || /^[1-7]$/.test(v)),
        "Invalid target for " + k,
      );
      p.targets[k] = v;
    }
    p.duration = data.duration;
    p.prefs = a as Plan["prefs"];
  } else
    valid(
      data.prefs === undefined &&
        data.targets === undefined &&
        data.duration === undefined,
      "Missing backup version.",
    );
  p.start = data.start;
  p.days = data.days as Plan["days"];
  return p;
}
export function encode(p: Plan) {
  return JSON.stringify(p);
}
export function read(storage: Pick<Storage, "getItem">) {
  const raw = storage.getItem(key);
  return { raw, plan: raw === null ? initial() : decode(raw) };
}
export function write(
  storage: Storage,
  plan: Plan | null,
  last: string | null,
) {
  if (storage.getItem(key) !== last)
    throw new Error("Records changed elsewhere. Reload before editing.");
  const raw = plan === null ? null : encode(plan);
  // Ensure newly stored data can always be read back by this build.
  if (raw !== null) decode(raw);
  if (raw === null) storage.removeItem(key);
  else storage.setItem(key, raw);
  return raw;
}
export function download(p: Plan, raw?: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([raw ?? encode(p)], { type: "application/json" }),
  );
  link.download = "khonshu-" + iso(today()) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
