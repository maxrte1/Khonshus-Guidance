import { useState } from "react";
import { Plus, ClipboardList } from "lucide-react";
import {
  date,
  display,
  end,
  fields,
  iso,
  latest,
  metrics,
  parseDay,
  records,
  short,
  status,
  weekday,
} from "../data/plan";
import { schedule } from "../data/workouts";
import { usePlan } from "../utils/usePlan";
import { href, SessionIcon, Tasks } from "../components/Common";
export default function Dashboard() {
  const { plan, now } = usePlan();
  const { focus, before, after, label, percent, number } = status(plan, now);
  const { groups, total, done, title } = schedule(plan, focus);
  const [tab, setTab] = useState(0);
  const history = records(plan).filter((s) => s <= iso(now));
  const measured = metrics.filter((k) => latest(plan, k, now));
  const next = Array.from(
    { length: Math.min(end(plan) - focus, 5) },
    (_, i) => focus + i + 1,
  );
  return (
    <>
      <div className="landscape">
        <div>
          <h2>{label}</h2>
          <p>
            {date(plan.start)} – {date(end(plan))}
          </p>
        </div>
        <div className="journey">
          <div className="row">
            <span>
              {number} of {plan.duration} days
            </span>
            <span>{percent}%</span>
          </div>
          <progress
            aria-label="Plan calendar progress"
            value={number}
            max={plan.duration}
          />
        </div>
      </div>
      <div className="dash">
        <section>
          <div className="row">
            <h2>
              {before
                ? "First routine"
                : after
                  ? "Final routine"
                  : "Today’s routine"}
            </h2>
            <a className="primary" href={href("journal", now)}>
              <Plus />
              Log entry
            </a>
          </div>
          <p>
            {weekday(focus)}, {short(focus)} / {title}
          </p>
          <div className="summary">
            <progress value={done} max={total} aria-label="Daily tasks" />
            <small>
              {done} completed, {total - done} remaining
            </small>
          </div>
          <div className="tabs" role="group" aria-label="Habit group">
            {groups.map((g, i) => (
              <button
                key={g.name}
                aria-pressed={i === tab}
                onClick={() => setTab(i)}
              >
                {g.name}
                <span>
                  {g.done}/{g.tasks.length}
                </span>
              </button>
            ))}
          </div>
          <Tasks day={focus} index={tab} />
          <a className="text-link" href={href("routine", focus)}>
            <ClipboardList />
            Full routine
          </a>
        </section>
        <div className="rail">
          <section>
            <h2>Up next</h2>
            {next.length ? (
              next.map((d) => (
                <a className="next" key={d} href={href("routine", d)}>
                  <SessionIcon day={d} />
                  <span>{schedule(plan, d).title}</span>
                  <small>
                    {date(d, {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </small>
                </a>
              ))
            ) : (
              <p>There are no more sessions in this plan.</p>
            )}
          </section>
          <section>
            <h2>Latest measurements</h2>
            {measured.length ? (
              measured.map((k) => {
                const day = latest(plan, k, now)!;
                return (
                  <a
                    className="next"
                    key={k}
                    href={href("journal", parseDay(day))}
                  >
                    <span>{fields[k][0]}</span>
                    <small>{short(parseDay(day))}</small>
                    <b>{display(plan.days[day].log[k], k, plan.prefs.units)}</b>
                  </a>
                );
              })
            ) : (
              <p>
                Your journal measurements will appear here after your first
                check-in.
              </p>
            )}
          </section>
        </div>
      </div>
      {history.length > 0 && (
        <section className="block-section">
          <h2>Recent activity</h2>
          {history.slice(0, 4).map((s) => (
            <a className="next" key={s} href={href("journal", parseDay(s))}>
              <span>{date(parseDay(s))}</span>
              <small>
                {Object.values(plan.days[s].checks).filter(Boolean).length}{" "}
                tasks completed
              </small>
              <span className="truncate">{plan.days[s].log.notes}</span>
            </a>
          ))}
        </section>
      )}
    </>
  );
}
