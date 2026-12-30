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
  if (fk) {
    const el = document.getElementById(fk) ?? view.querySelector<HTMLElement>(`[data-fk="${CSS.escape(fk)}"]`);
    el?.focus({ preventScroll: true });
  }
  renderNav();
}
