import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { initial, today, type Plan } from "../data/plan";
import { decode, download, key, write } from "./storage";
function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return {
      raw,
      plan: initial(),
      error: "Storage is unavailable. Export changes before leaving this page.",
      blocked: false,
    };
  }
  try {
    return {
      raw,
      plan: raw === null ? initial() : decode(raw),
      error: "",
      blocked: false,
    };
  } catch {
    return {
      raw,
      plan: initial(),
      error:
        "The saved plan could not be read. Download the original data before restoring a backup in Settings.",
      blocked: true,
    };
  }
}
function useStore() {
  const [state, set] = useState(load),
    ref = useRef(state);
  const [now, setNow] = useState(() => today());
  useEffect(() => {
    const refresh = () => {
      setNow(today());
      const next = load();
      if (!ref.current.error && next.raw !== ref.current.raw)
        set((ref.current = next));
    };
    const clock = setInterval(() => setNow(today()), 30000);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      clearInterval(clock);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const { theme, compact, reduced } = state.plan.prefs;
    root.dataset.theme = theme;
    root.dataset.compact = String(compact);
    root.dataset.reduced = String(reduced);
  }, [state.plan.prefs]);
  function save(p: Plan | null, replace = false) {
    const prev = ref.current;
    if (prev.blocked && !replace) return false;
    try {
      const raw = write(localStorage, p, prev.raw);
      set(
        (ref.current = {
          raw,
          plan: p ?? initial(),
          error: "",
          blocked: false,
        }),
      );
      return true;
    } catch {
      set(
        (ref.current = {
          ...prev,
          plan: p && !replace ? p : prev.plan,
          error:
            "Could not save. Check storage or other tabs. Export your changes before leaving.",
        }),
      );
      return false;
    }
  }
  return {
    ...state,
    now,
    save,
    backup: () =>
      download(
        state.plan,
        state.blocked ? (state.raw ?? undefined) : undefined,
      ),
  };
}
const Context = createContext<ReturnType<typeof useStore> | null>(null);
export function Provider({ children }: { children: ReactNode }) {
  const value = useStore();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function usePlan() {
  const ctx = useContext(Context);
  if (!ctx) throw Error("Missing plan");
  return ctx;
}
