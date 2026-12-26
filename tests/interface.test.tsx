// @vitest-environment jsdom
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { it, beforeEach, afterEach, expect, vi } from "vitest";
import { Provider } from "../src/utils/usePlan";
import Settings from "../src/pages/Settings";
import Routine from "../src/pages/Routine";
import Journal from "../src/pages/Journal";
import Dashboard from "../src/pages/Dashboard";
import Chronicle from "../src/pages/Chronicle";
import Goals from "../src/pages/Goals";
import { read, write, key } from "../src/utils/storage";
import { initial, iso, today } from "../src/data/plan";
const show = () =>
  render(
    <Provider>
      <Settings />
    </Provider>,
  );
const button = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));
const edit = (name: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(name), { target: { value } });
const stored = () => read(localStorage).plan;
beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, "", "/");
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it("edits profile, switches appearance, saves preferences after remount", () => {
  show();
  edit("Display name", "Example");
  edit("Age", "20");
  edit(/Height/, "174");
  edit(/Starting weight/, "79");
  edit(/Current weight/, "77");
  click("Save profile");
  expect(stored().prefs).toMatchObject({
    name: "Example",
    height: 174,
    age: 20,
    starting: "79",
  });
  expect(stored().days[iso(today())].log.weight).toBe("77");
  click("Appearance");
  edit("Measurement units", "imperial");
  for (const t of ["light", "system", "dark"]) {
    click(t);
    expect(document.documentElement.dataset.theme).toBe(t);
  }
  fireEvent.click(screen.getByLabelText("Compact layout"));
  fireEvent.click(screen.getByLabelText("Reduce motion"));
  cleanup();
  show();
  expect(stored().prefs).toMatchObject({
    reduced: true,
    compact: true,
    units: "imperial",
  });
  click("Profile");
  expect(
    (screen.getByLabelText(/Current weight/) as HTMLInputElement).value,
  ).toBe("169.76");
});
it("updates dates and every goal", () => {
  show();
  click("Plan");
  edit("Start date", "2027-01-10");
  edit("Duration in days", "60");
  edit("Saturday training", "footwork");
  const inputs = Array.from(
    document.querySelectorAll<HTMLInputElement>("form input[name]"),
  );
  expect(inputs.length).toBe(12);
  for (const input of inputs)
    fireEvent.change(input, {
      target: {
        value:
          input.name === "sessions"
            ? "4"
            : ["energy", "hydration", "body"].includes(input.name)
              ? "Custom"
              : "10",
      },
    });
  click("Save plan");
  expect(stored().duration).toBe(60);
  expect(iso(stored().start)).toBe("2027-01-10");
  expect(stored().prefs.court).toBe("footwork");
  for (const v of Object.values(stored().targets))
    expect(["4", "Custom", "10"]).toContain(v);
});
it("validates files, previews a legacy backup and restores via keyboard confirmation", async () => {
  show();
  click("Data");
  const file = screen.getByLabelText("Import JSON");
  fireEvent.change(file, {
    target: { files: [{ text: async () => "invalid" }] },
  });
  await screen.findByText(/Invalid backup/);
  const raw = JSON.stringify({
    start: 20000,
    days: {
      "2024-10-04": { checks: { "0-Warm-up": true }, log: { notes: "demo" } },
    },
  });
  fireEvent.change(file, { target: { files: [{ text: async () => raw }] } });
  await screen.findByText(/1 saved dates/);
  expect(localStorage.getItem(key)).toBeNull();
  click("Hold to confirm");
  expect(stored().start).toBe(20000);
  expect(stored().days["2024-10-04"].log.notes).toBe("demo");
  const exportFile = vi.fn(() => "blob:test");
  URL.createObjectURL = exportFile;
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  click("Export JSON");
  expect(exportFile).toHaveBeenCalledOnce();
});
it("cancels destructive actions on release, resets individual preferences and removes records", async () => {
  const p = initial();
  p.prefs = {
    ...p.prefs,
    theme: "light",
    units: "imperial",
    reduced: true,
    compact: true,
    court: "tennis",
  };
  p.days["2026-12-26"] = { checks: {}, log: { weight: "78" } };
  write(localStorage, p, null);
  show();
  click("Danger zone");
  for (const k of ["theme", "units", "motion", "layout", "training"]) {
    click("Reset " + k);
    click("Hold to confirm");
  }
  expect(stored().prefs).toEqual(initial().prefs);
  click("Reset progress");
  const hold = button("Hold to confirm");
  const event = new Event("pointerdown", { bubbles: true });
  Object.assign(event, { isPrimary: true, button: 0 });
  fireEvent(hold, event);
  expect(hold.className).toContain("holding");
  fireEvent.pointerUp(hold);
  expect(hold.className).not.toContain("holding");
  click("Cancel");
  expect(Object.keys(stored().days)).toHaveLength(1);
  click("Reset progress");
  click("Hold to confirm");
  expect(stored().days).toEqual({});
  click("Delete all data");
  click("Hold to confirm");
  await waitFor(() => expect(localStorage.getItem(key)).toBeNull());
});
it("keeps journal zero values and notes after reopening", () => {
  render(
    <Provider>
      <Journal />
    </Provider>,
  );
  edit(/Steps/, "0");
  edit("Notes", "Testing");
  cleanup();
  render(
    <Provider>
      <Journal />
    </Provider>,
  );
  expect(screen.getByDisplayValue("0")).toBeTruthy();
  expect(stored().days[iso(today())].log.notes).toBe("Testing");
});
it("renders all major views and persists a checkbox across dates", () => {
  render(
    <Provider>
      <Routine />
    </Provider>,
  );
  const c = screen.getAllByRole("checkbox")[0] as HTMLInputElement;
  fireEvent.click(c);
  expect(c.checked).toBe(true);
  const next = button("Next day") as HTMLButtonElement;
  const forward = !next.disabled;
  click(forward ? "Next day" : "Previous day");
  click(forward ? "Previous day" : "Next day");
  expect((screen.getAllByRole("checkbox")[0] as HTMLInputElement).checked).toBe(
    true,
  );
  for (const Page of [Dashboard, Chronicle, Goals]) {
    cleanup();
    render(
      <Provider>
        <Page />
      </Provider>,
    );
    expect(document.body.textContent?.length).toBeGreaterThan(20);
  }
});
it("does not replace corrupt data on mount or edit", () => {
  localStorage.setItem(key, "{invalid");
  render(
    <Provider>
      <Journal />
    </Provider>,
  );
  edit("Notes", "edit");
  expect(localStorage.getItem(key)).toBe("{invalid");
});
it("keeps a selected historical date and allows blank values", () => {
  history.replaceState(null, "", "?date=2025-01-15");
  render(
    <Provider>
      <Journal />
    </Provider>,
  );
  edit(/Steps/, "0");
  edit("Notes", "history");
  edit(/Steps/, "");
  expect(stored().days["2025-01-15"].log).toMatchObject({
    steps: "",
    notes: "history",
  });
});
