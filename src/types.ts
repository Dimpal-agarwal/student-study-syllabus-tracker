/** Data model. Dates are ISO strings (YYYY-MM-DD), times are 24-hour HH:MM. */

export type Color = 'c1' | 'c2' | 'c3' | 'c4' | 'c5';
export const COLORS: readonly Color[] = ['c1', 'c2', 'c3', 'c4', 'c5'];

export interface Topic {
  id: string;
  name: string;
  done: boolean;
  doneOn: string | null;
  reviews: number;
  lastReviewed: string | null;
  nextReview: string | null;
}

/** A topic's progress fields, saved on a task so ticking it off can be undone exactly. */
export type TopicProgress = Omit<Topic, 'id' | 'name'>;

export interface Chapter {
  id: string;
  name: string;
  topics: Topic[];
}

export interface Subject {
  id: string;
  name: string;
  color: Color;
  chapters: Chapter[];
}

export interface Exam {
  id: string;
  subjectId: string;
  name: string;
  date: string;
}

export type TaskType = 'learn' | 'review';

export interface Task {
  id: string;
  date: string;
  time: string;
  topicId: string;
  type: TaskType;
  minutes: number;
  done: boolean;
  prev: Partial<TopicProgress> | null;
}

export interface Settings {
  goal: number;
  weekStartsMonday: boolean;
}

export interface State {
  settings: Settings;
  subjects: Subject[];
  exams: Exam[];
  tasks: Task[];
  /** Minutes studied outside planned tasks, by date. */
  log: Record<string, number>;
}

export interface TopicRef {
  t: Topic;
  c: Chapter;
  s: Subject;
}
