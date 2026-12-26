import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Check,
  Download,
  Footprints,
  Dumbbell,
  Armchair,
  PersonStanding,
  Activity,
  BicepsFlexed,
  Dribbble,
} from "lucide-react";
import { useState } from "react";
import {
  changeDay,
  clamp,
  date,
  empty,
  end,
  iso,
  parseDay,
  status,
  weekStart,
} from "../data/plan";
import { schedule } from "../data/workouts";
import { usePlan } from "../utils/usePlan";
export const href = (page: string, d: number) =>
  "./" + page + ".html?date=" + iso(d);
export function Backup() {
  const { backup } = usePlan();
  return (
    <button className="outline" onClick={backup}>
      <Download />
      Export JSON
    </button>
  );
}
export function SessionIcon({ day }: { day: number }) {
  const Icon = [
    Armchair,
    Dumbbell,
    Activity,
    BicepsFlexed,
    Footprints,
    PersonStanding,
    Dribbble,
  ][new Date(day * 86400000).getUTCDay()];
  return <Icon aria-hidden />;
}
export function useDay(journal = false) {
  const { plan, now } = usePlan();
  const [chosen, set] = useState(() =>
    parseDay(new URLSearchParams(location.search).get("date") ?? ""),
  );
  const fallback = journal ? now : status(plan, now).focus;
  const min = journal ? parseDay("1000-01-01") : plan.start,
    max = journal ? parseDay("9999-12-31") : end(plan);
  const d = clamp(Number.isFinite(chosen) ? chosen : fallback, min, max);
  function select(n: number) {
    if (!Number.isFinite(n) || n < min || n > max) return;
    set(n);
    history.replaceState(null, "", "?date=" + iso(n));
  }
  return { d, select, min, max, fallback };
}
export function Dates({
  state,
  weekly = false,
}: {
  state: ReturnType<typeof useDay>;
  weekly?: boolean;
}) {
  const { plan, now } = usePlan(),
    { d, select, min, max, fallback } = state;
  const start = weekStart(plan, d);
  return (
    <div className="datebox">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="calendar">
          <button
            aria-label="Previous day"
            disabled={d <= min}
            onClick={() => select(d - 1)}
          >
            <ChevronLeft />
          </button>
          <label>
            <CalendarDays />
            {date(d)}
            <input
              aria-label="Choose date"
              type="date"
              value={iso(d)}
              min={iso(min)}
              max={iso(max)}
              onChange={(e) => select(parseDay(e.target.value))}
            />
          </label>
          <button
            aria-label="Next day"
            disabled={d >= max}
            onClick={() => select(d + 1)}
          >
            <ChevronRight />
          </button>
        </div>
        <button
          className="plain"
          disabled={d === fallback}
          onClick={() => select(fallback)}
        >
          {fallback === now ? "Today" : fallback > now ? "Start" : "Last day"}
        </button>
      </div>
      {weekly && (
        <div className="week" role="group" aria-label="Plan week">
          <span data-index={d - start} />
          {Array.from({ length: 7 }, (_, i) => start + i).map((t) => (
            <button
              key={t}
              onClick={() => select(t)}
              aria-label={date(t)}
              aria-pressed={d === t}
              disabled={t > max}
            >
              {date(t, { weekday: "short" })}
              <strong>{date(t, { day: "numeric" })}</strong>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export function Tasks({ day, index }: { day: number; index: number }) {
  const { plan, save, blocked } = usePlan();
  const e = plan.days[iso(day)] ?? empty();
  return (
    <div className="tasks">
      {schedule(plan, day).groups[index].tasks.map((t) => (
        <label key={t.id}>
          <input
            type="checkbox"
            checked={t.done}
            disabled={blocked}
            onChange={() =>
              save(
                changeDay(plan, day, {
                  ...e,
                  checks: { ...e.checks, [t.id]: !t.done },
                }),
              )
            }
          />
          <span>
            <Check />
          </span>
          <b>{t.label}</b>
          <small>{t.hint}</small>
        </label>
      ))}
    </div>
  );
}
