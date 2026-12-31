/**
 * Checks saved data before the app uses it. Data from an older version, a browser glitch or a
 * hand-edited backup is repaired where possible: missing fields get their defaults, and entries
 * that can't be used (a topic with no name, a task for a topic that no longer exists) are dropped.
 */
import { isIsoDate } from './dates';
import { COLORS } from './types';
import type { Chapter, Color, Exam, Settings, State, Subject, Task, Topic, TopicProgress } from './types';

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);
const date = (v: unknown): string | null => (typeof v === 'string' && isIsoDate(v) ? v : null);
const int = (v: unknown, min: number, max: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
const list = <T>(v: unknown, f: (x: unknown) => T | null): T[] =>
  Array.isArray(v) ? v.map(f).filter((x): x is T => x !== null) : [];

function progress(o: Obj): TopicProgress {
  return {
    done: o.done === true,
    doneOn: date(o.doneOn),
    reviews: int(o.reviews, 0, 999, 0),
    lastReviewed: date(o.lastReviewed),
    nextReview: date(o.nextReview),
  };
}

/** The progress fields a task saved before it was ticked: only those it saved, so undoing restores exactly them. */
function partialProgress(o: Obj): Partial<TopicProgress> {
  const p: Partial<TopicProgress> = {};
  if (typeof o.done === 'boolean') p.done = o.done;
  if ('doneOn' in o) p.doneOn = date(o.doneOn);
  if ('reviews' in o) p.reviews = int(o.reviews, 0, 999, 0);
  if ('lastReviewed' in o) p.lastReviewed = date(o.lastReviewed);
  if ('nextReview' in o) p.nextReview = date(o.nextReview);
  return p;
}

function topic(v: unknown): Topic | null {
  if (!isObj(v)) return null;
  const id = str(v.id), name = str(v.name);
  return id && name ? { id, name, ...progress(v) } : null;
}

function chapter(v: unknown): Chapter | null {
  if (!isObj(v)) return null;
  const id = str(v.id), name = str(v.name);
  return id && name ? { id, name, topics: list(v.topics, topic) } : null;
}

function subject(v: unknown): Subject | null {
  if (!isObj(v)) return null;
  const id = str(v.id), name = str(v.name);
  const color: Color = COLORS.includes(v.color as Color) ? (v.color as Color) : 'c1';
  return id && name ? { id, name, color, chapters: list(v.chapters, chapter) } : null;
}

function exam(v: unknown): Exam | null {
  if (!isObj(v)) return null;
  const id = str(v.id), subjectId = str(v.subjectId), name = str(v.name), d = date(v.date);
  return id && subjectId && name && d ? { id, subjectId, name, date: d } : null;
}

function task(v: unknown): Task | null {
  if (!isObj(v)) return null;
  const id = str(v.id), topicId = str(v.topicId), d = date(v.date);
  const time = typeof v.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v.time) ? v.time : null;
  if (!id || !topicId || !d || !time) return null;
  const prev = isObj(v.prev) ? partialProgress(v.prev) : null;
  return {
    id, date: d, time, topicId,
    type: v.type === 'review' ? 'review' : 'learn',
    minutes: int(v.minutes, 5, 240, 30),
    done: v.done === true,
    prev,
  };
}

function settings(v: unknown): Settings {
  const o = isObj(v) ? v : {};
  return { goal: int(o.goal, 1, 8, 4), weekStartsMonday: o.weekStartsMonday !== false };
}

/** Returns usable data, or null if the value isn't StudyTrack data at all. */
export function normalize(v: unknown): State | null {
  if (!isObj(v) || !Array.isArray(v.subjects)) return null;
  const subjects = list(v.subjects, subject);
  const subjectIds = new Set(subjects.map(s => s.id));
  const topicIds = new Set(subjects.flatMap(s => s.chapters.flatMap(c => c.topics.map(t => t.id))));
  const log: Record<string, number> = {};
  if (isObj(v.log)) for (const [d, m] of Object.entries(v.log)) if (isIsoDate(d)) log[d] = int(m, 0, 1440, 0);
  return {
    settings: settings(v.settings),
    subjects,
    exams: list(v.exams, exam).filter(e => subjectIds.has(e.subjectId)),
    tasks: list(v.tasks, task).filter(k => topicIds.has(k.topicId)),
    log,
  };
}
