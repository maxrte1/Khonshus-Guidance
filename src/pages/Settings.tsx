import { useState, type FormEvent } from "react";
import { Backup } from "../components/Common";
import Confirm, { type Action } from "../components/Confirm";
import {
  canonical,
  changeDay,
  date,
  defaults,
  display,
  empty,
  end,
  factor,
  goalName,
  goals,
  initial,
  iso,
  latest,
  parseDay,
  records,
  round,
  textGoal,
  unit,
  validRange,
  type Plan,
  type Preferences,
} from "../data/plan";
import { usePlan } from "../utils/usePlan";
import { decode } from "../utils/storage";
type Notify = (message: string) => void;
function Profile({ notify }: { notify: Notify }) {
  const { plan, save, now } = usePlan(),
    p = plan.prefs,
    u = p.units;
  const last = latest(plan, "weight", now),
    current = last
      ? display(plan.days[last].log.weight, "weight", u, false)
      : "";
  const start = display(p.starting, "weight", u, false),
    height = round(p.height * factor("height", u));
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      name = String(f.get("name")).trim(),
      starting = String(f.get("starting")),
      value = String(f.get("weight"));
    if (
      !name ||
      !validRange(starting, "weight", u) ||
      !validRange(canonical(starting, "weight", u), "weight", "metric")
    )
      return notify("Add a name and a valid starting weight or range.");
    const prefs = {
      ...p,
      name,
      age: Number(f.get("age")),
      height:
        Number(f.get("height")) === height
          ? p.height
          : round(Number(f.get("height")) / factor("height", u)),
      starting:
        start === starting ? p.starting : canonical(starting, "weight", u),
    };
    let next = { ...plan, prefs };
    if (value && value !== current) {
      const entry = plan.days[iso(now)] ?? empty();
      next = changeDay(next, now, {
        ...entry,
        log: { ...entry.log, weight: canonical(value, "weight", u) },
      });
    }
    if (save(next)) notify("Profile saved");
  }
  return (
    <form onSubmit={submit}>
      <h2>Profile</h2>
      <div className="fields">
        <label>
          Display name
          <input name="name" defaultValue={p.name} required maxLength={70} />
        </label>
        <label>
          Age
          <input
            type="number"
            name="age"
            defaultValue={p.age}
            required
            min={1}
            max={125}
          />
        </label>
        <label>
          Height ({unit("height", u)})
          <input
            type="number"
            name="height"
            defaultValue={height}
            required
            min={1}
            max={round(300 * factor("height", u))}
            step="0.01"
          />
        </label>
        <label>
          Starting weight ({unit("weight", u)})
          <input name="starting" defaultValue={start} required />
        </label>
        <label>
          Current weight ({unit("weight", u)})
          <input
            name="weight"
            type="number"
            defaultValue={current}
            min="0.01"
            step="0.01"
            max={round(300 * factor("weight", u))}
            placeholder="Unrecorded"
          />
        </label>
      </div>
      <p>
        Changing your weight records it in today’s journal. To remove a
        measurement, clear it on its journal date.
      </p>
      <button className="primary">Save profile</button>
    </form>
  );
}
function Configuration({ notify }: { notify: Notify }) {
  const { plan, save } = usePlan(),
    u = plan.prefs.units;
  const [start, setStart] = useState(iso(plan.start)),
    [days, setDays] = useState(String(plan.duration));
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      targets = { ...plan.targets };
    for (const k of goals) {
      const v = String(f.get(k)).trim();
      if (
        !v ||
        (!textGoal(k) &&
          (!validRange(v, k, u) ||
            !validRange(canonical(v, k, u), k, "metric") ||
            (k === "sessions" && !/^\d$/.test(v))))
      )
        return notify("Check the target for " + goalName(k) + ".");
      if (textGoal(k)) targets[k] = v;
      else if (display(targets[k], k, u, false) !== v)
        targets[k] = canonical(v, k, u);
    }
    if (!Number.isFinite(parseDay(start)))
      return notify("Enter a valid plan date.");
    if (
      save({
        ...plan,
        targets,
        start: parseDay(start),
        duration: Number(days),
        prefs: { ...plan.prefs, court: f.get("court") as Preferences["court"] },
      })
    )
      notify("Plan saved");
  }
  return (
    <form onSubmit={submit}>
      <h2>Plan configuration</h2>
      <p>
        Dates stay attached to existing records. Changing Day 1 shifts plan
        weeks and Tuesday intervals. Older entries remain in Journal. Short
        plans end early and longer plans repeat the final running phase.
      </p>
      <div className="fields">
        <label>
          Start date
          <input
            type="date"
            min="1000-01-01"
            max="9990-12-31"
            required
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <label>
          Duration in days
          <input
            type="number"
            required
            min="1"
            max="3650"
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />
        </label>
        <label>
          Completion date
          <output>
            {Number.isInteger(parseDay(start)) &&
            Number(days) >= 1 &&
            Number(days) <= 3650
              ? date(parseDay(start) + Number(days) - 1)
              : "—"}
          </output>
        </label>
        <label>
          Saturday training
          <select name="court" defaultValue={plan.prefs.court}>
            <option value="either">Choose on the day</option>
            <option value="tennis">Tennis</option>
            <option value="footwork">Footwork circuit</option>
          </select>
        </label>
      </div>
      <h3>Fitness and habit targets</h3>
      <p>
        Enter a number or a range such as 30–35. Training days set a weekly
        comparison goal. The weekday schedule stays fixed.
      </p>
      <div className="fields">
        {goals.map((k) => (
          <label key={k} className={textGoal(k) ? "full" : ""}>
            {goalName(k)}
            {!textGoal(k) && k !== "sessions" ? " (" + unit(k, u) + ")" : ""}
            <input
              name={k}
              defaultValue={
                textGoal(k)
                  ? plan.targets[k]
                  : display(plan.targets[k], k, u, false)
              }
              required
            />
          </label>
        ))}
      </div>
      <button className="primary">Save plan</button>
    </form>
  );
}
function Appearance({ notify }: { notify: Notify }) {
  const { plan, save } = usePlan(),
    p = plan.prefs;
  function set(changes: Partial<Preferences>) {
    if (save({ ...plan, prefs: { ...p, ...changes } }))
      notify("Preference saved");
  }
  return (
    <>
      <h2>Appearance and units</h2>
      <div className="setting">
        <label htmlFor="units">Measurement units</label>
        <select
          id="units"
          value={p.units}
          onChange={(e) =>
            set({ units: e.target.value as Preferences["units"] })
          }
        >
          <option value="metric">Metric</option>
          <option value="imperial">Imperial</option>
        </select>
      </div>
      <div className="setting">
        <span>Theme</span>
        <div role="group" aria-label="Theme" className="segment">
          {(["dark", "light", "system"] as const).map((theme) => (
            <button
              key={theme}
              aria-pressed={p.theme === theme}
              onClick={() => set({ theme })}
            >
              {theme}
            </button>
          ))}
        </div>
      </div>
      {(["compact", "reduced"] as const).map((k) => (
        <label key={k} className="setting">
          {k === "compact" ? "Compact layout" : "Reduce motion"}
          <input
            type="checkbox"
            role="switch"
            checked={p[k]}
            onChange={() => set({ [k]: !p[k] })}
          />
        </label>
      ))}
      <p>
        System motion restrictions always apply. Changing units converts
        displayed weight, height and distance. Save pending profile and plan
        edits first.
      </p>
    </>
  );
}
type Ask = (action: Action) => void;
function Data({ ask, notify }: { ask: Ask; notify: Notify }) {
  const { plan, save, error } = usePlan();
  async function restore(file: File) {
    try {
      const b = decode(await file.text());
      ask({
        title: "Restore backup",
        details:
          b.prefs.name +
          " / " +
          records(b).length +
          " saved dates / " +
          date(b.start) +
          " – " +
          date(end(b)) +
          ". This replaces all local entries, targets and preferences. Export a copy first.",
        apply: () => save(b, true),
      });
    } catch {
      notify("Invalid backup. Your records have not changed.");
    }
  }
  return (
    <>
      <h2>Data and privacy</h2>
      <p>
        {error || "Local storage available"} / {records(plan).length} saved
        dates. Data stays in this browser. Export before changing browsers or
        clearing site data.
      </p>
      <div className="flex gap-3 flex-wrap">
        <Backup />
        <label className="outline upload">
          Import JSON
          <input
            type="file"
            aria-label="Import JSON"
            accept=".json,application/json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void restore(f);
            }}
          />
        </label>
      </div>
    </>
  );
}
const groups = ["Profile", "Plan", "Appearance", "Data", "Danger"];
export default function Settings() {
  const ctx = usePlan(),
    { plan, save } = ctx;
  const hash = location.hash.slice(1);
  const [section, setSection] = useState(
    groups.find((g) => g.toLowerCase() === hash) ?? "Profile",
  );
  const [action, ask] = useState<Action | null>(null),
    [message, notify] = useState("");
  function confirm(title: string, details: string, next: Plan | null) {
    ask({ title, details, apply: () => save(next, true) });
  }
  return (
    <div className="settings">
      <div
        className="section-nav"
        role="group"
        aria-label="Settings categories"
      >
        {groups.map((g) => (
          <button
            key={g}
            onClick={() => {
              setSection(g);
              notify("");
              history.replaceState(null, "", "#" + g.toLowerCase());
            }}
            aria-pressed={section === g}
          >
            {g === "Danger" ? "Danger zone" : g}
          </button>
        ))}
      </div>
      <section>
        {section === "Profile" && <Profile notify={notify} />}
        {section === "Plan" && <Configuration notify={notify} />}
        {section === "Appearance" && <Appearance notify={notify} />}
        {section === "Data" && <Data ask={ask} notify={notify} />}
        {section === "Danger" && (
          <>
            <h2>Danger zone</h2>
            <p>
              Each action requires confirmation. Export a backup if you may need
              to undo a change.
            </p>
            {!ctx.blocked && (
              <>
                {(
                  ["theme", "units", "reduced", "compact", "court"] as const
                ).map((k, i) => (
                  <div key={k} className="setting">
                    <span>
                      {
                        [
                          "Theme",
                          "Units",
                          "Motion",
                          "Layout",
                          "Saturday training",
                        ][i]
                      }
                    </span>
                    <button
                      className="outline"
                      onClick={() =>
                        confirm(
                          "Reset " + k,
                          "Only this preference will return to its default.",
                          {
                            ...plan,
                            prefs: { ...plan.prefs, [k]: defaults[k] },
                          },
                        )
                      }
                    >
                      Reset{" "}
                      {["theme", "units", "motion", "layout", "training"][i]}
                    </button>
                  </div>
                ))}
                <div className="setting">
                  <span>Keep your profile, targets and schedule</span>
                  <button
                    className="danger"
                    onClick={() =>
                      confirm(
                        "Reset progress",
                        "All journal records and checkmarks will be removed.",
                        { ...plan, days: {} },
                      )
                    }
                  >
                    Reset progress
                  </button>
                </div>
              </>
            )}
            <div className="setting">
              <span>Remove this tracker’s local data</span>
              <button
                className="danger"
                onClick={() =>
                  confirm(
                    "Delete all data",
                    "This permanently removes your profile, plan and all records from this browser. New profiles start on " +
                      date(initial().start) +
                      ".",
                    null,
                  )
                }
              >
                Delete all data
              </button>
            </div>
          </>
        )}
        <p role="status" className="feedback">
          {message}
        </p>
      </section>
      {action && (
        <Confirm
          action={action}
          close={() => {
            ask(null);
            notify("");
          }}
        />
      )}
    </div>
  );
}
