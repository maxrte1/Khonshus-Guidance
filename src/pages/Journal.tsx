import { useState } from "react";
import { Dates, Backup, useDay } from "../components/Common";
import {
  changeDay,
  date,
  display,
  empty,
  end,
  factor,
  fields,
  has,
  iso,
  metrics,
  parseDay,
  records,
  round,
  unit,
} from "../data/plan";
import { weekStats } from "../data/workouts";
import { usePlan } from "../utils/usePlan";
function Log({ d }: { d: number }) {
  const { plan, save, blocked } = usePlan(),
    u = plan.prefs.units;
  const e = plan.days[iso(d)] ?? empty();
  const [message, setMessage] = useState(
    "Changes save automatically on this device.",
  );
  const stats = d >= plan.start && d <= end(plan) ? weekStats(plan, d) : null;
  function update(k: string, value: string) {
    setMessage(
      save(changeDay(plan, d, { ...e, log: { ...e.log, [k]: value } }))
        ? "Saved on this device"
        : "Changes could not be saved",
    );
  }
  return (
    <>
      <div className="row">
        <h2>{date(d, { weekday: "long", day: "numeric", month: "long" })}</h2>
        <small role="status">{message}</small>
      </div>
      <fieldset className="fields" disabled={blocked}>
        {metrics.map((k) => {
          const [label, , max] = fields[k],
            f = factor(k, u);
          return (
            <label key={k}>
              {label} ({k === "energy" ? "1–5" : unit(k, u)})
              <input
                type="number"
                placeholder="—"
                min={k === "energy" ? 1 : 0}
                step={["weight", "run", "sleep"].includes(k) ? 0.01 : 1}
                max={round(max * f)}
                defaultValue={
                  has(e.log[k]) ? display(e.log[k], k, u, false) : ""
                }
                onChange={(ev) => {
                  const input = ev.currentTarget;
                  if (!input.validity.valid) {
                    setMessage(
                      "Check " +
                        label.toLowerCase() +
                        ". Invalid values are not saved.",
                    );
                    return;
                  }
                  update(
                    k,
                    input.value === "" ? "" : String(round(+input.value / f)),
                  );
                }}
              />
            </label>
          );
        })}
        <label className="full">
          Notes
          <textarea
            rows={4}
            placeholder="How did today feel?"
            defaultValue={e.log.notes ?? ""}
            onChange={(ev) => update("notes", ev.target.value)}
          />
        </label>
      </fieldset>
      {stats && (
        <section className="block-section">
          <h3>Weekly averages</h3>
          <dl className="stats">
            {(["weight", "sleep", "energy"] as const).map((k) => (
              <div key={k}>
                <dt>{fields[k][0]}</dt>
                <dd>{display(stats[k], k, u)}</dd>
              </div>
            ))}
            <div>
              <dt>Training sessions</dt>
              <dd>
                {stats.sessions} of {plan.targets.sessions}
              </dd>
            </div>
          </dl>
        </section>
      )}
    </>
  );
}
export default function Journal() {
  const { plan } = usePlan(),
    state = useDay(true),
    { d, select } = state;
  const [query, setQuery] = useState("");
  const all = records(plan);
  const filtered = all.filter((s) =>
    [
      date(parseDay(s)),
      s,
      plan.days[s].log.notes,
      ...metrics
        .filter((k) => has(plan.days[s].log[k]))
        .map((k) => fields[k][0]),
    ]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="row">
        <Dates state={state} />
        <Backup />
      </div>
      <Log key={iso(d) + plan.prefs.units} d={d} />
      <section className="block-section">
        <div className="row">
          <h2>History</h2>
          {all.length >= 3 && (
            <input
              type="search"
              className="search"
              aria-label="Search history"
              placeholder="Date, metric or notes"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
        </div>
        {!filtered.length && (
          <p>
            {all.length
              ? "No entries match your search."
              : "Your saved days will appear here."}
          </p>
        )}
        {filtered.map((s) => {
          const e = plan.days[s];
          return (
            <button
              key={s}
              className="history"
              aria-pressed={iso(d) === s}
              onClick={() => {
                select(parseDay(s));
                window.scrollTo(0, 0);
                document
                  .querySelector<HTMLInputElement>("fieldset input")
                  ?.focus({ preventScroll: true });
              }}
            >
              <b>{date(parseDay(s))}</b>
              <span>
                {metrics
                  .filter((k) => has(e.log[k]))
                  .map(
                    (k) =>
                      fields[k][0] +
                      " " +
                      display(e.log[k], k, plan.prefs.units),
                  )
                  .join(", ") ||
                  Object.values(e.checks).filter(Boolean).length +
                    " tasks completed"}
              </span>
              <small className="truncate">{e.log.notes}</small>
            </button>
          );
        })}
      </section>
    </>
  );
}
