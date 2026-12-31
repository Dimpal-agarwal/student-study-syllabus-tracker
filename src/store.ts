import { seed } from './data';
import { normalize } from './normalize';
import type { State } from './types';

/** localStorage key for the user's data. */
export const STORAGE_KEY = 'studytrack-data-v1';

/** Reads saved data, repairing it where needed, and falls back to the sample data if there is none or it can't be read. */
export function load(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = normalize(JSON.parse(raw));
      if (data) return data;
    }
  } catch { /* storage blocked or data unreadable: use the sample data */ }
  return seed();
}

/** The current data. Reassigned only through setState, so every module sees the same object. */
export let state: State = load();

export function setState(next: State): void {
  state = next;
}

export function save(): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage full or blocked: keep working in memory */ }
}

export const snapshot = (): string => JSON.stringify(state);
export const restore = (snap: string): void => setState(JSON.parse(snap) as State);
