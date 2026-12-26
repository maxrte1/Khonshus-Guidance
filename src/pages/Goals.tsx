import {
  date,
  end,
  goalName,
  goals,
  display,
  parts,
  records,
  iso,
  parseDay,
  has,
  status,
  textGoal,
  week,
  type Goal,
} from "../data/plan";
import { weekStats } from "../data/workouts";
import { usePlan } from "../utils/usePlan";
function Trend({
  points,
  label,
}: {
  points: [number, number][];
  label: string;
}) {
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]),
    min = Math.min(...ys),
    range = Math.max(...ys) - min;
  return (
    <svg role="img" aria-label={label} viewBox="0 0 112 32" className="trend">
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        points={points
          .map(([x, y]) =>
            [
              2 + ((x - xs[0]) / (xs.at(-1)! - xs[0])) * 108,
              range ? 29 - (26 * (y - min)) / range : 16,
            ].join(","),
          )
          .join(" ")}
      />
    </svg>
  );
}
const starts: Partial<Record<Goal, string>> = {
  push: "10–15",
  pull: "2",
  plank: "Untested",
  run: "Untested",
  sleep: "Inconsistent",
  sessions: "Rebuilding",
  body: "Higher body fat",
};
export default function Goals() {
  const { plan, now } = usePlan(),
    { prefs, targets } = plan,
    u = prefs.units;
  const { focus, remaining, before, label } = status(plan, now);
  const dates = records(plan)
    .filter((s) => s <= iso(now))
    .reverse();
  const stats = weekStats(plan, focus);
  return (
    <>
      <div className="row">
        <h2>
          {before
            ? label
            : remaining
              ? remaining + " days left including today"
              : "Plan complete"}
        </h2>
        <a className="outline" href="./settings.html#plan">
          Edit targets
        </a>
      </div>
      <p>
        {plan.duration} days ending {date(end(plan))}. Trends show dated journal
        entries through today.
      </p>
      <div className="goal-table">
        <div className="goal-head">
          <span>Measure</span>
          <span>Starting point</span>
          <span>Latest</span>
          <span>Target</span>
          <span>Trend</span>
        </div>
        {goals.map((k) => {
          const points = dates
            .filter((s) => has(plan.days[s].log[k]))
            .map(
              (s) =>
                [parseDay(s), Number(plan.days[s].log[k])] as [number, number],
            );
          const last = points.at(-1),
            first = points[0];
          const start =
            k === "weight" ? prefs.starting : (starts[k] ?? "Unmeasured");
          const format = (n: number) => display(n, k, u);
          const progress =
            k !== "sessions" && !textGoal(k) && last ? parts(targets[k]) : null;
          const ratio =
            progress &&
            last &&
            [
              "push",
              "pull",
              "plank",
              "run",
              "steps",
              "protein",
              "sleep",
            ].includes(k)
              ? Math.min(last[1] / progress[0], 1)
              : null;
          const diff =
            progress && last
              ? last[1] < progress[0]
                ? progress[0] - last[1]
                : last[1] > progress.at(-1)! &&
                    (progress.length > 1 || k === "weight")
                  ? last[1] - progress.at(-1)!
                  : 0
              : null;
          return (
            <div className="goal-row" key={k}>
              <b>{goalName(k)}</b>
              <div data-label="Start">
                {/^\d/.test(start) ? display(start, k, u) : start}
              </div>
              <div data-label="Latest">
                {k === "sessions"
                  ? stats.sessions + " in week " + week(plan, focus)
                  : last
                    ? format(last[1])
                    : "—"}
                {last && <small>{date(last[0])}</small>}
              </div>
              <div data-label="Target">
                {textGoal(k) ? targets[k] : display(targets[k], k, u)}
                {ratio !== null && (
                  <progress
                    className="target-progress"
                    aria-label={goalName(k) + " relative to lower target"}
                    value={ratio}
                    max={1}
                  />
                )}
                {diff !== null && (
                  <small className="accent">
                    {diff === 0
                      ? "Target met"
                      : format(diff) +
                        " " +
                        (progress && last && last[1] > progress[0]
                          ? "above"
                          : "below") +
                        " target"}
                  </small>
                )}
              </div>
              <div data-label="Trend">
                {points.length >= 2 ? (
                  <Trend
                    points={points}
                    label={
                      goalName(k) +
                      " from " +
                      format(first[1]) +
                      " on " +
                      date(first[0]) +
                      " to " +
                      format(last![1]) +
                      " on " +
                      date(last![0])
                    }
                  />
                ) : (
                  "—"
                )}
              </div>
            </div>
          );
        })}
      </div>
      <p>
        Weight is a flexible target. Review the weekly average alongside
        strength, energy and recovery. Step targets apply to active days.
      </p>
    </>
  );
}
