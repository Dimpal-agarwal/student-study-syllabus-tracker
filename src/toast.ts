/** The status bar at the bottom of the screen, with an optional Undo. */
const FLASH_KEY = 'studytrack-flash';

let timer: number | undefined;

const el = (id: string): HTMLElement => {
  const e = document.getElementById(id);
  if (!e) throw new Error(`#${id} is missing from the page`);
  return e;
};

export function hideToast(): void {
  el('toast').classList.remove('show');
}

export function toast(msg: string, undo?: () => void): void {
  const button = el('toastUndo') as HTMLButtonElement;
  el('toastMsg').textContent = msg;
  button.hidden = !undo;
  button.onclick = undo ? () => { undo(); hideToast(); } : null;
  el('toast').classList.add('show');
  window.clearTimeout(timer);
  timer = window.setTimeout(hideToast, undo ? 6000 : 2600);
}

interface Flash { msg: string; undo?: string }

/** Queues a message for the next page, for actions that move to another page. `undo` is a data snapshot. */
export function flash(msg: string, undo?: string): void {
  try { sessionStorage.setItem(FLASH_KEY, JSON.stringify({ msg, undo } satisfies Flash)); } catch { /* no session storage: skip the message */ }
}

/** Shows a queued message, if any. `onUndo` gets the snapshot back when Undo is pressed. */
export function showFlash(onUndo: (snapshot: string) => void): void {
  let f: Flash | null = null;
  try {
    const raw = sessionStorage.getItem(FLASH_KEY);
    sessionStorage.removeItem(FLASH_KEY);
    if (raw) f = JSON.parse(raw) as Flash;
  } catch { /* nothing to show */ }
  if (!f) return;
  const snap = f.undo;
  toast(f.msg, snap ? () => onUndo(snap) : undefined);
}
