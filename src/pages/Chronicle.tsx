import { date, end, iso, status, week } from "../data/plan";
import { schedule } from "../data/workouts";
import { usePlan } from "../utils/usePlan";
import { href } from "../components/Common";
export default function Chronicle() {
  const { plan, now } = usePlan(),
    { duration, start } = plan;
  const checkpoints = new Map([
    [1, "Record your baseline"],
    [30, "Review form and sleep"],
    [60, "Retest running and pull-ups"],
    [duration, "Compare strength, energy and endurance with week one"],
  ]);
  const stages = [
    [1, 14],
    [15, 42],
    [43, 56],
    [57, duration],
  ];
  const names = [
    "Start with short run–walk intervals",
    "Extend the jogging intervals",
    "Run easily for 25–30 minutes",
    "Build toward a continuous run",
  ];
  return (
    <>
      <div className="row">
        <h2>{status(plan, now).label}</h2>
        <span>
          {date(start)} – {date(end(plan))}
        </span>
      </div>
      <div className="columns">
        <section>
          <h2>Milestones</h2>
          <ol className="timeline">
            {[...checkpoints]
              .filter(([n]) => n <= duration)
              .sort(([a], [b]) => a - b)
              .map(([n, text]) => {
                const d = start + n - 1;
                return (
                  <li key={n} data-reached={d <= now}>
                    <small>
                      Day {n} / {date(d)}
                    </small>
                    <h3>{text}</h3>
                    <a className="text-link" href={href("journal", d)}>
                      {plan.days[iso(d)]
                        ? "View record"
                        : d > now
                          ? "Preview journal"
                          : "Log check-in"}
                    </a>
                  </li>
                );
              })}
          </ol>
        </section>
        <section>
          <h2>Training phases</h2>
          {stages.map(([a, b], i) => {
            if (a > duration) return null;
            const first = start + a - 1,
              last = Math.min(start + b - 1, end(plan));
            let count = 0;
            for (let day = first; day <= Math.min(last, now); day++) {
              if (!plan.days[iso(day)]) continue;
              const s = schedule(plan, day);
              if (s.active && s.groups[0].tasks.every((t) => t.done)) count++;
            }
            return (
              <div className="phase" key={a}>
                <small>
                  {date(first)} – {date(last)}
                </small>
                <h3>{names[i]}</h3>
                <p>
                  {now < first
                    ? "Upcoming"
                    : now > last
                      ? "Ended"
                      : "In progress"}
                  {now >= first ? " / " + count + " sessions completed" : ""}
                </p>
                <a href={href("routine", first)} className="text-link">
                  View week {week(plan, first)}
                </a>
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}
