import { Dates, href, Tasks, useDay } from "../components/Common";
import { schedule } from "../data/workouts";
import { week, weekday } from "../data/plan";
import { usePlan } from "../utils/usePlan";
export default function Routine() {
  const { plan, now } = usePlan(),
    state = useDay(),
    { d } = state;
  const { title, groups, done, total } = schedule(plan, d);
  return (
    <>
      <Dates state={state} weekly />
      <div className="row">
        <h2>
          {weekday(d)} / {title}
        </h2>
        <a className="outline" href={href("journal", d)}>
          Open journal
        </a>
      </div>
      <p>
        {d > now ? "Preview of day " : "Day "}
        {d - plan.start + 1} of {plan.duration} / Week {week(plan, d)}
      </p>
      <div className="summary">
        <progress aria-label="Daily progress" value={done} max={total} />
        <span aria-live="polite">
          {done} of {total} completed
        </span>
      </div>
      {groups.map((g, i) => (
        <section className="block-section" key={g.name}>
          <div className="row">
            <h3>{g.name}</h3>
            <small>
              {g.done} / {g.tasks.length}
            </small>
          </div>
          <Tasks day={d} index={i} />
        </section>
      ))}
      <details>
        <summary>Training guidance and meal budget</summary>
        <p>
          Start with two sets if needed. Rest 90–120 seconds between sets,
          leaving one or two clean reps in reserve. Add one rep or reduce
          assistance when controlled. Stop for sharp pain. Get medical clearance
          first if previous restrictions still apply.
        </p>
        <p>
          Hostel meals are estimated at 2,100–2,300 kcal a day. Review hunger,
          energy, performance and weight trends after two weeks.
        </p>
        <p>
          Monthly extras include ₹200 soy, ₹200 chana, ₹500 milk, ₹200 bananas,
          ₹300 curd, ₹300 optional chicken and ₹300 reserve.
        </p>
      </details>
    </>
  );
}
