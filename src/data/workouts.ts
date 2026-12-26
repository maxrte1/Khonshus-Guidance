import {
  type Values,
  type Plan,
  week,
  weekStart,
  display,
  iso,
  end,
  has,
} from "./plan";
const workouts = [
  ["Rest day", "Rest without a catch-up workout"],
  [
    "Push",
    "Push-ups|4 × 6",
    "Incline push-ups|3 × 10",
    "Pike push-ups|3 × 5",
    "Shoulder taps|3 × 16",
    "Plank|3 × 30 sec",
  ],
  ["Run", "Run–walk"],
  [
    "Pull",
    "Strict pull-ups|3 × 1 if comfortable",
    "Assisted pull-ups|3 × 5",
    "Rows|3 × 8",
    "Scapular pull-ups|3 × 6",
    "Dead hangs|3 × 15 sec",
  ],
  [
    "Easy day",
    "Make time for recovery|Optional relaxed walk and gentle shoulder, ankle and hip mobility.",
  ],
  [
    "Legs",
    "Squats|3 × 15",
    "Split squats|3 × 8 per leg",
    "Bridges|3 × 15",
    "Calf raises|3 × 20",
    "Push-ups|3 × 6",
    "Side planks|2 × 20 sec per side",
  ],
  [
    "Court day",
    "Tennis or footwork|45–60 min of tennis or 4 × 2 min of skipping, shadowboxing, lateral footwork and split steps. Rest 60–90 sec between rounds. Build to 8 rounds as recovery allows.",
  ],
];
export function run(w: number, distance: string) {
  const interval = [
    [1, 2, 8],
    [2, 2, 7],
    [3, 2, 6],
    [5, 2, 4],
    [8, 2, 3],
    [12, 2, 2],
  ][w - 1];
  if (interval)
    return (
      "Run–walk|Jog " +
      interval[0] +
      " min, walk " +
      interval[1] +
      " min. Repeat " +
      interval[2] +
      " times at a conversational pace."
    );
  return w <= 8
    ? "Easy run|25–30 min. Try " + distance + " with walk breaks if ready."
    : "Continuous run|Build toward " +
        distance +
        " before increasing speed. Repeat a comfortable week as needed.";
}

export function schedule(p: Plan, d: number) {
  const weekday = new Date(d * 86400000).getUTCDay(),
    active = ![0, 4].includes(weekday);
  const [title, ...moves] = workouts[weekday];
  if (weekday === 2)
    moves[0] = run(week(p, d), display(p.targets.run, "run", p.prefs.units));
  if (active) moves.unshift("Warm-up|5 min");
  const meals = [
    "Breakfast|Poha, upma or idli with milk and fruit. Add 2–3 eggs or curd and roasted chana.",
    "Lunch|Two rotis or rice, 1–2 bowls of dal, rajma or chole, sabzi, salad and curd.",
  ];
  if (active)
    meals.push(
      "Pre-workout|Banana and roasted chana.",
      "After training|Paneer, eggs with milk or thoroughly cooked soy chunks.",
    );
  meals.push(
    "Dinner|Roti or rice with dal, vegetables and paneer or soy.",
    "Protein goal|" + display(p.targets.protein, "protein", p.prefs.units),
  );
  const recovery = [
    "Sleep|" + display(p.targets.sleep, "sleep", p.prefs.units),
    "Hydration|" + p.targets.hydration,
    "Check morning energy|Notice how rested you feel.",
  ];
  if (active)
    recovery.splice(
      1,
      0,
      "Daily steps|" + display(p.targets.steps, "steps", p.prefs.units),
    );
  if (weekday === 6 && p.prefs.court !== "either") {
    const [tennis, footwork] = moves[1].split("|")[1].split(" or ");
    moves[1] =
      "Tennis or footwork|" + (p.prefs.court === "tennis" ? tennis : footwork);
  }
  const checks = p.days[iso(d)]?.checks ?? {};
  const groups = [moves, meals, recovery].map((list, index) => {
    const tasks = list.map((raw) => {
      const [label, ...hint] = raw.split("|");
      const id = index + "-" + label;
      return { label, hint: hint.join("|"), id, done: !!checks[id] };
    });
    return {
      name: ["Training", "Nutrition", "Recovery"][index],
      tasks,
      done: tasks.filter((t) => t.done).length,
    };
  });
  return {
    groups,
    active,
    title,
    weekday,
    total: groups.reduce((a, g) => a + g.tasks.length, 0),
    done: groups.reduce((a, g) => a + g.done, 0),
  };
}
export function weekStats(p: Plan, d: number) {
  const start = weekStart(p, d);
  let sessions = 0;
  const logs: Values[] = [];
  for (let i = start; i <= Math.min(start + 6, end(p)); i++) {
    const e = p.days[iso(i)];
    if (!e) continue;
    logs.push(e.log);
    const { active, groups } = schedule(p, i);
    if (active && groups[0].tasks.every((t) => t.done)) sessions++;
  }
  function avg(k: string) {
    const values = logs
      .map((l) => l[k])
      .filter(has)
      .map(Number);
    return values.length
      ? Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(1))
      : undefined;
  }
  return {
    sessions,
    weight: avg("weight"),
    sleep: avg("sleep"),
    energy: avg("energy"),
  };
}
