/** Which page is open, and links between pages. */
import type { Color, TaskType } from './types';
import { TODAY } from './dates';

export type Page = 'today' | 'subjects' | 'addSubject' | 'subject' | 'revise' | 'preferences';
export type Tab = 'today' | 'subjects' | 'revise' | 'preferences';

export const TAB_HREF: Record<Tab, string> = {
  today: 'index.html',
  subjects: 'subjects.html',
  revise: 'revise.html',
  preferences: 'preferences.html',
};
export const ADD_SUBJECT_HREF = 'add-subject.html';

/** The sample subjects have their own pages; any other subject uses subject.html?id=… */
const SUBJECT_PAGES: Record<string, string> = {
  math: 'subject-mathematics.html',
  phys: 'subject-physics.html',
  chem: 'subject-chemistry.html',
};

export const subjectHref = (id: string): string => SUBJECT_PAGES[id] ?? `subject.html?id=${encodeURIComponent(id)}`;

export const tabFor = (p: Page): Tab =>
  p === 'today' || p === 'revise' || p === 'preferences' ? p : 'subjects';

export function detectPage(): { page: Page; subjectId: string | null } {
  const file = decodeURIComponent(location.pathname.split('/').pop() || '');
  const params = new URLSearchParams(location.search);
  switch (file) {
    case 'subjects.html': return { page: 'subjects', subjectId: null };
    case 'add-subject.html': return { page: 'addSubject', subjectId: null };
    case 'revise.html': return { page: 'revise', subjectId: null };
    case 'preferences.html': return { page: 'preferences', subjectId: null };
    case 'subject.html': return { page: 'subject', subjectId: params.get('id') };
  }
  const id = Object.keys(SUBJECT_PAGES).find(k => SUBJECT_PAGES[k] === file);
  if (id) return { page: 'subject', subjectId: id };
  return { page: 'today', subjectId: null };
}

/** Screen state that isn't saved: open forms, the day shown on Today, validation messages. */
export interface UI {
  page: Page;
  day: string;
  subjectId: string | null;
  collapsed: Set<string>;
  addTask: boolean;
  taskType: TaskType;
  newColor: Color | null;
  examForm: boolean;
  confirm: null | 'subject' | 'reset';
  exportOpen: boolean;
  errors: Record<string, string>;
}

export const ui: UI = {
  page: 'today',
  day: TODAY,
  subjectId: null,
  collapsed: new Set(),
  addTask: false,
  taskType: 'learn',
  newColor: null,
  examForm: false,
  confirm: null,
  exportOpen: false,
  errors: {},
};
