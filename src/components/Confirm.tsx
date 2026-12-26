import { useEffect, useRef, useState } from "react";
import { Backup } from "./Common";
export type Action = { title: string; details: string; apply: () => boolean };
export default function Confirm({
  action,
  close,
}: {
  action: Action;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    timer = useRef<number>(undefined);
  const [holding, set] = useState(false),
    [failed, fail] = useState(false);
  function cancel() {
    window.clearTimeout(timer.current);
    set(false);
  }
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    window.addEventListener("blur", cancel);
    return () => {
      dialog.close();
      clearTimeout(timer.current);
      window.removeEventListener("blur", cancel);
    };
  }, []);
  function commit() {
    cancel();
    if (action.apply()) close();
    else fail(true);
  }
  return (
    <dialog ref={ref} aria-labelledby="confirmation" onCancel={close}>
      <h2 id="confirmation">{action.title}?</h2>
      <p>{action.details}</p>
      <Backup />
      <p>
        Hold for one second to confirm. Release to cancel. With a keyboard,
        focus the confirmation button and press Enter.
      </p>
      {failed && (
        <p role="alert">Changes could not be saved. Check browser storage.</p>
      )}
      <div className="row">
        <button autoFocus className="outline" onClick={close}>
          Cancel
        </button>
        <button
          className={"hold danger " + (holding ? "holding" : "")}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            cancel();
            set(true);
            timer.current = window.setTimeout(commit, 1000);
          }}
          onPointerUp={cancel}
          onPointerLeave={cancel}
          onPointerCancel={cancel}
          onBlur={cancel}
          onClick={(e) => {
            if (e.detail === 0) commit();
          }}
        >
          Hold to confirm
        </button>
      </div>
    </dialog>
  );
}
