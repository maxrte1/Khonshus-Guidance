import {
  CalendarDays,
  LayoutDashboard,
  BookOpen,
  Settings,
  Target,
  History,
  Dumbbell,
  Menu,
  X,
  Download,
} from "lucide-react";
import {
  useState,
  useRef,
  useEffect,
  type ComponentType,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import { date } from "../data/plan";
import { Provider, usePlan } from "../utils/usePlan";
import "../styles/global.css";
const pages = [
  ["Dashboard", "index", LayoutDashboard],
  ["Routine", "routine", Dumbbell],
  ["Goals", "goals", Target],
  ["Chronicle", "chronicle", History],
  ["Journal", "journal", BookOpen],
  ["Settings", "settings", Settings],
] as const;
function Layout({ name, children }: { name: string; children: ReactNode }) {
  const { plan, now, error, backup } = usePlan();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null),
    nav = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = () => {
      setOpen(false);
      trigger.current?.focus();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const outside = (e: Event) => {
      if (!nav.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <aside ref={nav} className={open ? "open" : ""}>
        <a className="brand" href="./index.html">
          <img src="./moon.svg" width="36" height="36" alt="" />
          Khonshu’s Guidance
        </a>
        <button
          className="mobile icon"
          ref={trigger}
          aria-label="Navigation"
          aria-expanded={open}
          aria-controls="nav"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav id="nav" aria-label="Main">
          {pages.map(([label, path, Icon]) => (
            <a
              key={label}
              href={"./" + path + ".html"}
              aria-current={name === label ? "page" : undefined}
            >
              <Icon />
              {label}
            </a>
          ))}
        </nav>
        <div className="user">
          <span>{Array.from(plan.prefs.name)[0]?.toUpperCase()}</span>
          <div className="truncate">
            {plan.prefs.name}
            <small>Local profile</small>
          </div>
        </div>
      </aside>
      <main id="main">
        <div className="shell">
          <header className="row">
            <h1>{name}</h1>
            <span className="today">
              <CalendarDays />
              {date(now, {
                weekday: "short",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
          </header>
          {error && (
            <div role="alert" className="notice">
              {error}{" "}
              <button onClick={backup}>
                <Download />
                Export data
              </button>
            </div>
          )}
          {children}
        </div>
      </main>
    </>
  );
}
export function mount(name: string, Page: ComponentType) {
  createRoot(document.getElementById("root")!).render(
    <Provider>
      <Layout name={name}>
        <Page />
      </Layout>
    </Provider>,
  );
}
