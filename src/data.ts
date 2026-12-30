import { SAMPLE_DAY, TODAY, addDays, diff } from './dates';
import type { State, Topic, TopicProgress } from './types';

const blank: TopicProgress = { done: false, doneOn: null, reviews: 0, lastReviewed: null, nextReview: null };
const T = (id: string, name: string, o: Partial<TopicProgress> = {}): Topic => ({ id, name, ...blank, ...o });
const D = (doneOn: string, reviews: number, lastReviewed: string, nextReview: string): Partial<TopicProgress> =>
  ({ done: true, doneOn, reviews, lastReviewed, nextReview });

/** The sample subjects and plan from the final mockup, moved so that the mockup's day falls on today. */
export function seed(): State {
  return shiftDates(sampleData(), diff(SAMPLE_DAY, TODAY));
}

/** Moves every date in the data by n days. */
function shiftDates(s: State, n: number): State {
  if (n === 0) return s;
  const m = (d: string | null | undefined) => (d ? addDays(d, n) : d);
  const progress = (p: Partial<TopicProgress>) => {
    if (p.doneOn) p.doneOn = m(p.doneOn);
    if (p.lastReviewed) p.lastReviewed = m(p.lastReviewed);
    if (p.nextReview) p.nextReview = m(p.nextReview);
  };
  for (const sub of s.subjects) for (const c of sub.chapters) for (const t of c.topics) progress(t);
  for (const e of s.exams) e.date = addDays(e.date, n);
  for (const k of s.tasks) { k.date = addDays(k.date, n); if (k.prev) progress(k.prev); }
  s.log = Object.fromEntries(Object.entries(s.log).map(([d, v]) => [addDays(d, n), v]));
  return s;
}

function sampleData(): State {
  return {
    settings: { goal: 4, weekStartsMonday: true },
    subjects: [
      { id: 'math', name: 'Mathematics', color: 'c1', chapters: [
        { id: 'ch-alg', name: 'Algebra', topics: [T('t-lin', 'Linear equations', D('2026-10-21', 1, '2026-10-25', '2026-10-28')), T('t-quad', 'Quadratic equations', D('2026-10-14', 2, '2026-10-28', '2026-11-04')), T('t-poly', 'Polynomials', D('2026-09-28', 3, '2026-10-20', '2026-11-03')), T('t-mat', 'Matrices', D('2026-10-19', 1, '2026-10-23', '2026-10-26')), T('t-det', 'Determinants')] },
        { id: 'ch-geo', name: 'Geometry', topics: [T('t-tri', 'Triangles', D('2026-09-26', 3, '2026-10-18', '2026-11-01')), T('t-cir', 'Circles', D('2026-10-10', 2, '2026-10-24', '2026-10-31')), T('t-coo', 'Coordinate geometry', D('2026-09-10', 4, '2026-10-10', '2026-11-09')), T('t-con', 'Constructions')] },
        { id: 'ch-trig', name: 'Trigonometry', topics: [T('t-trat', 'Trigonometric ratios', D('2026-10-26', 1, '2026-10-27', '2026-10-30')), T('t-tid', 'Trigonometric identities', D('2026-10-11', 2, '2026-10-22', '2026-10-29')), T('t-hd', 'Heights and distances')] }] },
      { id: 'phys', name: 'Physics', color: 'c2', chapters: [
        { id: 'ch-mech', name: 'Mechanics', topics: [T('t-mot', 'Motion and speed', D('2026-10-17', 2, '2026-10-27', '2026-11-03')), T('t-newt', 'Newton’s laws', { done: true, doneOn: '2026-10-28', nextReview: '2026-10-29' }), T('t-work', 'Work and energy', D('2026-09-27', 3, '2026-10-19', '2026-11-02')), T('t-mom', 'Momentum')] },
        { id: 'ch-wave', name: 'Waves and light', topics: [T('t-wav', 'Wave properties', D('2026-10-11', 2, '2026-10-21', '2026-10-28')), T('t-snd', 'Sound'), T('t-ref', 'Reflection')] },
        { id: 'ch-elec', name: 'Electricity', topics: [T('t-cur', 'Electric current', D('2026-09-01', 4, '2026-10-05', '2026-11-04')), T('t-circ', 'Circuits'), T('t-mag', 'Magnetism')] }] },
      { id: 'chem', name: 'Chemistry', color: 'c3', chapters: [
        { id: 'ch-atom', name: 'Atomic structure', topics: [T('t-iso', 'Atoms and isotopes', D('2026-08-29', 4, '2026-10-03', '2026-11-02')), T('t-per', 'Periodic table', D('2026-09-26', 3, '2026-10-18', '2026-11-01')), T('t-es', 'Electron shells')] },
        { id: 'ch-bond', name: 'Chemical bonding', topics: [T('t-ion', 'Ionic bonds', D('2026-10-09', 2, '2026-10-19', '2026-10-26')), T('t-cov', 'Covalent bonds', { done: true, doneOn: '2026-10-28', nextReview: '2026-10-29' }), T('t-shp', 'Molecular shapes')] },
        { id: 'ch-rx', name: 'Reactions', topics: [T('t-bal', 'Balancing equations', D('2026-10-16', 2, '2026-10-26', '2026-11-02')), T('t-acid', 'Acids and bases')] }] },
    ],
    exams: [{ id: 'e1', subjectId: 'phys', name: 'Physics mid-term', date: '2026-11-15' }],
    tasks: [
      { id: 'k1', date: '2026-10-27', time: '17:00', topicId: 't-mot', type: 'review', minutes: 15, done: true, prev: { reviews: 1, lastReviewed: '2026-10-24', nextReview: '2026-10-27' } },
      { id: 'k2', date: '2026-10-27', time: '18:00', topicId: 't-trat', type: 'review', minutes: 15, done: true, prev: { reviews: 0, lastReviewed: null, nextReview: '2026-10-27' } },
      { id: 'k3', date: '2026-10-28', time: '09:00', topicId: 't-quad', type: 'review', minutes: 20, done: true, prev: { reviews: 1, lastReviewed: '2026-10-25', nextReview: '2026-10-28' } },
      { id: 'k4', date: '2026-10-28', time: '10:30', topicId: 't-newt', type: 'learn', minutes: 25, done: true, prev: { ...blank } },
      { id: 'k5', date: '2026-10-28', time: '14:00', topicId: 't-cov', type: 'learn', minutes: 15, done: true, prev: { ...blank } },
      { id: 'k6', date: '2026-10-28', time: '16:00', topicId: 't-hd', type: 'learn', minutes: 15, done: false, prev: null },
      { id: 'k7', date: '2026-10-29', time: '09:00', topicId: 't-newt', type: 'review', minutes: 15, done: false, prev: null },
      { id: 'k8', date: '2026-10-29', time: '17:00', topicId: 't-mom', type: 'learn', minutes: 25, done: false, prev: null },
      { id: 'k9', date: '2026-10-30', time: '16:00', topicId: 't-es', type: 'learn', minutes: 20, done: false, prev: null },
    ],
    log: { '2026-10-23': 40, '2026-10-24': 25, '2026-10-25': 30, '2026-10-26': 45, '2026-10-27': 25 },
  };
}
