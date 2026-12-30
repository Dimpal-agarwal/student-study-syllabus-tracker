/** StudyTrack: makes the static pages interactive. Loaded at the end of every page's <body>. */
import { bindEvents } from './actions';
import { isIsoDate } from './dates';
import { detectPage, ui } from './pages';
import { render } from './render';
import { STORAGE_KEY, load, restore, save, setState } from './store';
import { showFlash, toast } from './toast';

function reloadFromStorage(): void {
  setState(load());
  render();
}

function boot(): void {
  const { page, subjectId } = detectPage();
  ui.page = page;
  ui.subjectId = subjectId;
  if (page === 'today') {
    const day = new URLSearchParams(location.search).get('day');
    if (day && isIsoDate(day)) ui.day = day;
  }

  render();
  if (page === 'addSubject') document.getElementById('f-sname')?.focus();
  bindEvents();
  showFlash(snap => { restore(snap); save(); render(); toast('Undone'); });

  // Coming back with the browser's Back button can show a cached copy of the page: redraw it from saved data.
  window.addEventListener('pageshow', e => { if (e.persisted) reloadFromStorage(); });
  // Keep pages open in other tabs in step.
  window.addEventListener('storage', e => { if (e.key === STORAGE_KEY) reloadFromStorage(); });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
