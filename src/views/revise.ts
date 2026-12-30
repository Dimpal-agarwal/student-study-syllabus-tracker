import { LADDER, ago, monthDay, relShort } from '../dates';
import { cap, esc, ordinal, plural } from '../format';
import { allTopics, dueList, recentList, topicStatus, upcomingList, weekDays } from '../model';
import type { TopicRef } from '../types';

export function viewRevise(): string {
  const due = dueList(), up = upcomingList(), recent = recentList(), week = weekDays();
  const weekRev = allTopics().filter(x => x.t.lastReviewed !== null && week.includes(x.t.lastReviewed)).length;
  const row = ({ t, s }: TopicRef, btn: string) => {
    const [k, txt] = topicStatus(t);
    const last = t.lastReviewed ? `last reviewed ${ago(t.lastReviewed)}` : `learned ${t.doneOn ? ago(t.doneOn) : ''}`;
    return `<li class="rev"><i class="dot" style="--c:var(--${s.color})"></i><div class="rev-main"><strong>${esc(t.name)}</strong><span class="rev-meta">${esc(s.name)} · ${ordinal(t.reviews + 1)} review · ${last}${k === 'bad' ? ` <span class="chip bad">${txt}</span>` : ''}</span></div>${btn}</li>`;
  };
  const groups = new Map<string, TopicRef[]>();
  up.forEach(x => { const d = x.t.nextReview ?? ''; groups.set(d, [...(groups.get(d) ?? []), x]); });
  const reviseBtn = (x: TopicRef, label: string, primary: boolean) =>
    `<button class="btn small${primary ? ' primary' : ''}" type="button" data-act="revise" data-id="${esc(x.t.id)}">${label}</button>`;

  return `<div class="page-head"><div><h1>Revise</h1><p class="sub">Each topic comes back for a quick review, with longer gaps each time you remember it.</p>
    <div class="ladder" aria-label="Review schedule"><span class="chip">Learn</span>${LADDER.map(n => `<span class="arrow">→</span><span class="chip">${plural(n, 'day')}</span>`).join('')}</div></div></div>
    <div class="summary"><div class="card"><strong class="num">${due.length}</strong><span>Due now</span></div><div class="card"><strong class="num">${up.length}</strong><span>Next 3 days</span></div><div class="card"><strong class="num">${weekRev}</strong><span>Revised this week</span></div></div>
    <div class="stack">
      <section class="card" aria-labelledby="dueH"><div class="card-head"><h2 id="dueH">Due now</h2><span class="meta">${plural(due.length, 'topic')}</span></div>
        ${due.length ? `<ul class="rev-list">${due.map(x => row(x, reviseBtn(x, 'Mark revised', true))).join('')}</ul>` : '<p class="empty">Nothing due. Nice work.</p>'}</section>
      <section class="card" aria-labelledby="upH"><div class="card-head"><h2 id="upH">Coming up</h2><span class="meta">Next 3 days</span></div>
        ${up.length ? [...groups].map(([d, xs]) => `<p class="date-group">${esc(cap(relShort(d)))} · ${esc(monthDay(d))}</p><ul class="rev-list">${xs.map(x => row(x, reviseBtn(x, 'Review early', false))).join('')}</ul>`).join('') : '<p class="empty">Nothing scheduled in the next 3 days.</p>'}</section>
      <section class="card" aria-labelledby="reH"><div class="card-head"><h2 id="reH">Recently revised</h2><span class="meta">Last 3 days</span></div>
        ${recent.length ? `<ul class="rev-list">${recent.map(({ t, s }) => `<li class="rev"><i class="dot" style="--c:var(--${s.color})"></i><div class="rev-main"><strong>${esc(t.name)}</strong><span class="rev-meta">${esc(s.name)} · reviewed ${t.lastReviewed ? ago(t.lastReviewed) : ''}</span></div><span class="chip good">Next ${t.nextReview ? esc(relShort(t.nextReview)) : ''}</span></li>`).join('')}</ul>` : '<p class="empty">Topics you revise show up here.</p>'}</section>
    </div>`;
}
