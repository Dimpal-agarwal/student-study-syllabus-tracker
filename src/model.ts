/** Queries and updates on the data. Kept free of DOM code. */
import { TODAY, LADDER, addDays, diff, relShort, weekday } from './dates';
import { plural } from './format';
import { state } from './store';
import type { Exam, Subject, Task, Topic, TopicProgress, TopicRef } from './types';

export function findTopic(id: string): TopicRef | null {
  for (const s of state.subjects) for (const c of s.chapters) for (const t of c.topics) if (t.id === id) return { t, c, s };
  return null;
}

export const findSubject = (id: string | null): Subject | undefined => state.subjects.find(s => s.id === id);

export const allTopics = (): TopicRef[] => state.subjects.flatMap(s => s.chapters.flatMap(c => c.topics.map(t => ({ t, c, s }))));

export interface Stats { total: number; done: number; left: number; pct: number }
export function stats(topics: Topic[]): Stats {
  const total = topics.length, done = topics.filter(t => t.done).length;
  return { total, done, left: total - done, pct: total ? Math.round(done / total * 100) : 0 };
}
export const subjectStats = (s: Subject): Stats => stats(s.chapters.flatMap(c => c.topics));
export const allStats = (): Stats => stats(allTopics().map(x => x.t));

export const tasksOn = (d: string): Task[] => state.tasks.filter(k => k.date === d).sort((a, b) => a.time.localeCompare(b.time));

export const minutesOn = (d: string): number =>
  (state.log[d] || 0) + state.tasks.filter(k => k.date === d && k.done).reduce((n, k) => n + k.minutes, 0);

const byNextReview = (a: TopicRef, b: TopicRef) => (a.t.nextReview ?? '').localeCompare(b.t.nextReview ?? '');

/** Topics whose review is due today or overdue. */
export const dueList = (): TopicRef[] =>
  allTopics().filter(x => x.t.done && x.t.nextReview !== null && x.t.nextReview <= TODAY).sort(byNextReview);

/** Topics due for review in the next 3 days. */
export const upcomingList = (): TopicRef[] =>
  allTopics().filter(x => x.t.done && x.t.nextReview !== null && x.t.nextReview > TODAY && x.t.nextReview <= addDays(TODAY, 3)).sort(byNextReview);

/** Topics reviewed in the last 3 days, newest first. */
export const recentList = (): TopicRef[] =>
  allTopics().filter(x => x.t.lastReviewed !== null && diff(x.t.lastReviewed, TODAY) <= 2)
    .sort((a, b) => (b.t.lastReviewed ?? '').localeCompare(a.t.lastReviewed ?? ''));

/** Days in a row with study time, counting back from today (or yesterday if today has none yet). */
export function streak(): number {
  let d = TODAY, n = 0;
  if (minutesOn(d) === 0) d = addDays(d, -1);
  while (minutesOn(d) > 0 && n < 400) { n++; d = addDays(d, -1); }
  return n;
}

export function weekDays(): string[] {
  const dow = weekday(TODAY), off = state.settings.weekStartsMonday ? (dow + 6) % 7 : dow, start = addDays(TODAY, -off);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export const examFor = (subjectId: string): Exam | undefined => state.exams.find(e => e.subjectId === subjectId && e.date >= TODAY);
export const nextExam = (): Exam | undefined => state.exams.filter(e => e.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date))[0];

/** How many topics a week are needed to finish a subject before its exam. */
export function pace(e: Exam): string {
  const s = findSubject(e.subjectId);
  const left = s ? subjectStats(s).left : 0, days = diff(TODAY, e.date);
  if (!left) return 'Every topic is done. Keep revising.';
  if (days >= 7) return `${plural(left, 'topic')} left. About ${Math.ceil(left / (days / 7))} a week gets you there.`;
  return `${plural(left, 'topic')} left with ${plural(days, 'day')} to go.`;
}

export type ChipKind = '' | 'accent' | 'bad' | 'warn';
/** The chip shown next to a topic: planned, not started, overdue, due today or next review date. */
export function topicStatus(t: Topic): [ChipKind, string] {
  if (!t.done || t.nextReview === null) {
    const k = state.tasks.find(k => k.topicId === t.id && k.type === 'learn' && !k.done && k.date >= TODAY);
    return k ? ['accent', 'Planned ' + relShort(k.date)] : ['', 'Not started'];
  }
  const d = diff(TODAY, t.nextReview);
  if (d < 0) return ['bad', `Overdue ${plural(-d, 'day')}`];
  if (d === 0) return ['warn', 'Review today'];
  return ['', 'Review ' + relShort(t.nextReview)];
}

/* ---------- Updates ---------- */

const progressOf = (t: Topic): TopicProgress =>
  ({ done: t.done, doneOn: t.doneOn, reviews: t.reviews, lastReviewed: t.lastReviewed, nextReview: t.nextReview });

export function learn(t: Topic, date: string): void {
  Object.assign(t, { done: true, doneOn: date, reviews: 0, lastReviewed: null, nextReview: addDays(date, LADDER[0]) });
}

export function review(t: Topic, date: string): void {
  t.reviews += 1;
  t.lastReviewed = date;
  t.nextReview = addDays(date, LADDER[Math.min(t.reviews, LADDER.length - 1)]);
}

/** Ticks a task on or off and updates its topic; ticking off restores the topic exactly. */
export function setTaskDone(k: Task, on: boolean): void {
  const f = findTopic(k.topicId);
  if (!f) return;
  const t = f.t;
  if (on && !k.done) {
    if (k.type === 'learn') {
      if (t.done) k.prev = null; else { k.prev = progressOf(t); learn(t, k.date); }
    } else {
      k.prev = progressOf(t);
      if (!t.done) learn(t, k.date);
      review(t, k.date);
    }
    k.done = true;
  } else if (!on && k.done) {
    if (k.prev) Object.assign(t, k.prev);
    k.prev = null;
    k.done = false;
  }
}

export function setTopicDone(t: Topic, on: boolean): void {
  if (on) {
    const k = state.tasks.find(k => k.topicId === t.id && k.type === 'learn' && k.date === TODAY && !k.done);
    if (k) setTaskDone(k, true); else learn(t, TODAY);
  } else {
    Object.assign(t, { done: false, doneOn: null, reviews: 0, lastReviewed: null, nextReview: null });
    state.tasks.forEach(k => { if (k.topicId === t.id && k.done) { k.done = false; k.prev = null; } });
  }
}

export function csv(): string {
  const rows: (string | number)[][] = [['Subject', 'Chapter', 'Topic', 'Status', 'Done on', 'Reviews', 'Last reviewed', 'Next review']];
  allTopics().forEach(({ t, c, s }) => rows.push([s.name, c.name, t.name, t.done ? 'Done' : 'Not started', t.doneOn || '', t.reviews, t.lastReviewed || '', t.nextReview || '']));
  return rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
}
