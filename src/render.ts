import { findSubject } from './model';
import { TAB_HREF, ui } from './pages';
import { renderNav } from './views/nav';
import { viewPreferences } from './views/preferences';
import { viewRevise } from './views/revise';
import { viewSubject } from './views/subject';
import { viewSubjects } from './views/subjects';
import { viewToday } from './views/today';

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** A stable key for an element, so focus can be put back after the view is redrawn. */
function focusKey(el: HTMLElement): string | null {
  const d = el.dataset;
  return el.id || d.fk || (d.act ? d.act + (d.id || d.n || '') : null);
}

/**
 * Redraws the page body from the current data and screen state.
 * Text typed into form fields and keyboard focus survive the redraw.
 */
export function render(): void {
  const view = document.getElementById('view');
  if (!view) return;

  let html: string;
  switch (ui.page) {
    case 'today': html = viewToday(); break;
    case 'subjects':
    case 'addSubject': html = viewSubjects(); break;
    case 'revise': html = viewRevise(); break;
    case 'preferences': html = viewPreferences(); break;
    case 'subject': {
      const s = findSubject(ui.subjectId);
      if (!s) { location.replace(TAB_HREF.subjects); return; }
      document.title = `${s.name} · StudyTrack`;
      html = viewSubject(s);
      break;
    }
  }

  const active = document.activeElement instanceof HTMLElement && view.contains(document.activeElement) ? document.activeElement : null;
  const fk = active ? focusKey(active) : null;
  // Where focus goes if the focused control is gone after the redraw: the button that opened its form,
  // else the next control that is still there (after a delete), else the one before it.
  const returnTo = active?.closest<HTMLElement>('[data-return]')?.dataset.return ?? null;
  const keys = active ? [...view.querySelectorAll<HTMLElement>('[data-fk],input[id],select[id],textarea[id]')].map(focusKey) : [];
  const at = active ? keys.indexOf(fk) : -1;
  const drafts: Record<string, string> = {};
  view.querySelectorAll<Field>('input[id],select[id],textarea[id]').forEach(el => {
    if ((el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) || (el instanceof HTMLTextAreaElement && el.readOnly) || el.dataset.change) return;
    drafts[el.id] = el.value;
  });

  view.innerHTML = html;

  for (const [id, value] of Object.entries(drafts)) {
    const el = document.getElementById(id) as Field | null;
    if (!el) continue;
    if (el instanceof HTMLSelectElement && ![...el.options].some(o => o.value === value)) continue;
    el.value = value;
  }
  view.querySelectorAll<HTMLElement>('[data-act]').forEach(el => { el.dataset.fk = focusKey(el) ?? ''; });
  if (active) {
    const find = (k: string | null): HTMLElement | null =>
      k ? document.getElementById(k) ?? view.querySelector<HTMLElement>(`[data-fk="${CSS.escape(k)}"]`) : null;
    // Never fall back onto a text field: it would show a focus ring even after a mouse click.
    const typing = (x: HTMLElement | null): boolean =>
      x instanceof HTMLTextAreaElement || (x instanceof HTMLInputElement && x.type !== 'checkbox' && x.type !== 'radio');
    const nearby = at < 0 ? [] : [...keys.slice(at + 1), ...keys.slice(0, at).reverse()];
    const el = find(fk) ?? find(returnTo) ?? nearby.map(find).find(x => x && !typing(x)) ?? null;
    el?.focus({ preventScroll: true });
  }
  renderNav();
}
