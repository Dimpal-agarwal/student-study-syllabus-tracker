/** Every button, checkbox and form on the pages. Handlers are attached once, to the document. */
import { TODAY, addDays, relPhrase, relShort } from './dates';
import { esc, plural, uid } from './format';
import { findSubject, findTopic, review, setTaskDone, setTopicDone } from './model';
import { TAB_HREF, subjectHref, ui } from './pages';
import { render } from './render';
import { restore, save, setState, snapshot, state } from './store';
import { seed } from './data';
import { flash, hideToast, toast } from './toast';
import type { Chapter, Color, TaskType, Topic } from './types';

const byId = <T extends HTMLElement>(id: string): T | null => document.getElementById(id) as T | null;
const newTopic = (name: string): Topic => ({ id: uid('t'), name, done: false, doneOn: null, reviews: 0, lastReviewed: null, nextReview: null });

function commit(): void {
  save();
  render();
}

/** Applies a change, then offers Undo, which puts every piece of data back as it was. */
function withUndo<T>(change: () => T, msg: string | ((result: T) => string)): void {
  const snap = snapshot();
  const result = change();
  commit();
  toast(typeof msg === 'function' ? msg(result) : msg, () => { restore(snap); commit(); toast('Undone'); });
}

/** Focuses a control by its action, e.g. the safe choice in a confirmation. */
const focusAct = (act: string): void => document.querySelector<HTMLElement>(`#view [data-act="${act}"]`)?.focus();

function closeForms(): void {
  ui.addTask = false;
  ui.examForm = false;
  ui.confirm = null;
  ui.errors = {};
}

/** Shows ?day=… in the address bar while Today shows another day, so reloading keeps it. */
function syncDayToUrl(): void {
  const url = ui.day === TODAY ? location.pathname : `${location.pathname}?day=${ui.day}`;
  history.replaceState(null, '', url);
}

type Handler = (data: DOMStringMap, el: HTMLElement) => void;

const clickActions: Record<string, Handler> = {
  day: d => {
    ui.day = d.n === '0' ? TODAY : addDays(ui.day, Number(d.n));
    ui.addTask = false;
    ui.errors = {};
    syncDayToUrl();
    render();
  },
  addTask: () => { ui.addTask = true; ui.errors = {}; render(); byId('f-topic')?.focus(); },
  cancelTask: () => { ui.addTask = false; ui.errors = {}; render(); },
  delTask: d => withUndo(() => {
    const k = state.tasks.find(k => k.id === d.id);
    if (k) setTaskDone(k, false);
    state.tasks = state.tasks.filter(x => x.id !== d.id);
  }, 'Task removed'),

  chapter: d => {
    const id = d.id ?? '';
    if (ui.collapsed.has(id)) ui.collapsed.delete(id); else ui.collapsed.add(id);
    render();
  },
  delTopic: d => {
    const f = findTopic(d.id ?? '');
    if (!f) return;
    withUndo(() => {
      f.c.topics = f.c.topics.filter(t => t.id !== f.t.id);
      state.tasks = state.tasks.filter(k => k.topicId !== f.t.id);
    }, `${f.t.name} deleted`);
  },
  editExam: () => { ui.examForm = true; ui.errors = {}; render(); byId('f-edate')?.focus(); },
  cancelExam: () => { ui.examForm = false; ui.errors = {}; render(); },
  removeExam: () => withUndo(() => { state.exams = state.exams.filter(e => e.subjectId !== ui.subjectId); }, 'Exam removed'),
  askDeleteSubject: () => { ui.confirm = 'subject'; render(); focusAct('cancelConfirm'); },
  cancelConfirm: () => { ui.confirm = null; render(); },
  deleteSubject: () => {
    const s = findSubject(ui.subjectId);
    if (!s) return;
    const snap = snapshot();
    const ids = new Set(s.chapters.flatMap(c => c.topics.map(t => t.id)));
    state.subjects = state.subjects.filter(x => x.id !== s.id);
    state.tasks = state.tasks.filter(k => !ids.has(k.topicId));
    state.exams = state.exams.filter(e => e.subjectId !== s.id);
    save();
    flash(`${s.name} deleted`, snap);
    location.href = TAB_HREF.subjects;
  },

  revise: d => {
    const f = findTopic(d.id ?? '');
    if (!f) return;
    withUndo(() => {
      const k = state.tasks.find(k => k.date === TODAY && k.topicId === f.t.id && k.type === 'review' && !k.done);
      if (k) setTaskDone(k, true); else review(f.t, TODAY);
    }, () => `${f.t.name} revised. Next review ${f.t.nextReview ? relPhrase(f.t.nextReview) : 'soon'}.`);
  },

  weekStart: () => { state.settings.weekStartsMonday = !state.settings.weekStartsMonday; commit(); },
  exportCsv: () => { ui.exportOpen = !ui.exportOpen; render(); },
  copyCsv: () => {
    const ta = byId<HTMLTextAreaElement>('csvOut');
    if (!ta) return;
    const selectInstead = () => { ta.focus(); ta.select(); toast('Text selected. Press Ctrl+C or ⌘C to copy.'); };
    if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(() => toast('CSV copied'), selectInstead);
    else selectInstead();
  },
  askReset: () => { ui.confirm = 'reset'; render(); focusAct('cancelConfirm'); },
  reset: () => {
    setState(seed());
    Object.assign(ui, { day: TODAY, confirm: null, addTask: false, exportOpen: false, examForm: false, errors: {} });
    ui.collapsed.clear();
    commit();
    toast('Demo data restored');
  },
};

function onClick(e: MouseEvent): void {
  const el = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-act]') : null;
  if (!el || (el instanceof HTMLButtonElement && el.disabled)) return;
  const handler = clickActions[el.dataset.act ?? ''];
  if (!handler) return;
  e.preventDefault();
  handler(el.dataset, el);
}

function onChange(e: Event): void {
  const el = e.target;
  if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement)) return;
  switch (el.dataset.change) {
    case 'task': {
      const k = state.tasks.find(k => k.id === el.dataset.id);
      if (!k || k.date > TODAY || !(el instanceof HTMLInputElement)) return;
      setTaskDone(k, el.checked);
      commit();
      break;
    }
    case 'topic': {
      const f = findTopic(el.dataset.id ?? '');
      if (!f || !(el instanceof HTMLInputElement)) return;
      if (el.checked) { setTopicDone(f.t, true); commit(); }
      else withUndo(() => setTopicDone(f.t, false), `${f.t.name} moved back to not started`);
      break;
    }
    case 'taskType': ui.taskType = el.value as TaskType; render(); break;
    case 'scolor': ui.newColor = el.value as Color; break;
    case 'goal': state.settings.goal = Number(el.value); commit(); break;
  }
}

const submitActions: Record<string, (form: HTMLFormElement) => void> = {
  addTask: () => {
    const topic = byId<HTMLSelectElement>('f-topic'), time = byId<HTMLInputElement>('f-time')?.value ?? '';
    const minutes = Number(byId<HTMLInputElement>('f-min')?.value);
    if (!topic?.value) ui.errors.task = 'Choose a topic.';
    else if (!time) ui.errors.task = 'Set a start time.';
    else if (!(minutes >= 5 && minutes <= 240)) ui.errors.task = 'Use between 5 and 240 minutes.';
    const f = topic ? findTopic(topic.value) : null;
    if (ui.errors.task || !topic || !f) return render();
    state.tasks.push({ id: uid('k'), date: ui.day, time, topicId: topic.value, type: ui.taskType, minutes, done: false, prev: null });
    topic.value = '';
    ui.addTask = false;
    commit();
    toast(`${f.t.name} added to ${ui.day === TODAY ? 'today' : relShort(ui.day)}`);
  },

  addSubject: () => {
    const nameEl = byId<HTMLInputElement>('f-sname'), listEl = byId<HTMLTextAreaElement>('f-slist');
    const name = nameEl?.value.trim() ?? '';
    if (!name) ui.errors.subject = 'Give the subject a name.';
    else if (state.subjects.some(s => s.name.toLowerCase() === name.toLowerCase())) ui.errors.subject = `You already have a subject called ${esc(name)}.`;
    if (ui.errors.subject) return render();
    const chapters: Chapter[] = [];
    let current: Chapter | null = null, count = 0;
    for (const line of (listEl?.value ?? '').split('\n').map(l => l.trim()).filter(Boolean)) {
      if (line.startsWith('#')) {
        const n = line.replace(/^#+/, '').trim();
        if (n) { current = { id: uid('ch'), name: n, topics: [] }; chapters.push(current); }
        continue;
      }
      if (!current) { current = { id: uid('ch'), name: 'Topics', topics: [] }; chapters.push(current); }
      if (!current.topics.some(t => t.name.toLowerCase() === line.toLowerCase())) { current.topics.push(newTopic(line)); count++; }
    }
    if (!chapters.length) chapters.push({ id: uid('ch'), name: 'Topics', topics: [] });
    const s = { id: uid('s'), name, color: ui.newColor || 'c4', chapters };
    state.subjects.push(s);
    save();
    flash(`${name} added with ${plural(count, 'topic')}`);
    location.href = subjectHref(s.id);
  },

  addTopic: form => {
    const chId = form.dataset.ch ?? '', key = 'nt-' + chId, input = byId<HTMLInputElement>(key);
    const s = findSubject(ui.subjectId), chapter = s?.chapters.find(c => c.id === chId);
    const name = input?.value.trim() ?? '';
    if (!s || !chapter || !input) return;
    if (!name) ui.errors[key] = 'Type a topic name first.';
    else if (s.chapters.some(c => c.topics.some(t => t.name.toLowerCase() === name.toLowerCase()))) ui.errors[key] = `${esc(s.name)} already has ${esc(name)}.`;
    if (ui.errors[key]) return render();
    chapter.topics.push(newTopic(name));
    input.value = '';
    commit();
  },

  addChapter: () => {
    const input = byId<HTMLInputElement>('f-chapter'), s = findSubject(ui.subjectId);
    const name = input?.value.trim() ?? '';
    if (!s || !input) return;
    if (!name) ui.errors.chapter = 'Type a chapter name first.';
    else if (s.chapters.some(c => c.name.toLowerCase() === name.toLowerCase())) ui.errors.chapter = 'That chapter already exists.';
    if (ui.errors.chapter) return render();
    const c: Chapter = { id: uid('ch'), name, topics: [] };
    s.chapters.push(c);
    input.value = '';
    commit();
    byId('nt-' + c.id)?.focus();
  },

  exam: () => {
    const name = byId<HTMLInputElement>('f-ename')?.value.trim() ?? '', date = byId<HTMLInputElement>('f-edate')?.value ?? '';
    if (!name) ui.errors.exam = 'Give the exam a name.';
    else if (!date) ui.errors.exam = 'Pick the exam date.';
    else if (date < TODAY) ui.errors.exam = 'Pick a date from today onwards.';
    if (ui.errors.exam || !ui.subjectId) return render();
    state.exams = state.exams.filter(e => e.subjectId !== ui.subjectId);
    state.exams.push({ id: uid('e'), subjectId: ui.subjectId, name, date });
    ui.examForm = false;
    commit();
    toast('Exam saved');
  },
};

function onSubmit(e: SubmitEvent): void {
  const form = e.target;
  if (!(form instanceof HTMLFormElement)) return;
  const handler = submitActions[form.dataset.form ?? ''];
  if (!handler) return;
  e.preventDefault();
  ui.errors = {};
  handler(form);
}

function onKeydown(e: KeyboardEvent): void {
  if (e.key !== 'Escape') return;
  if (ui.page === 'addSubject') { location.href = TAB_HREF.subjects; return; }
  if (ui.addTask || ui.examForm || ui.confirm) { closeForms(); render(); }
  else hideToast();
}

export function bindEvents(): void {
  document.addEventListener('click', onClick);
  document.addEventListener('change', onChange);
  document.addEventListener('submit', onSubmit);
  document.addEventListener('keydown', onKeydown);
}
