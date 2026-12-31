import { TODAY, dayLong, dayShort, diff, fmt, relShort, wkShort } from '../dates';
import { esc, fmtMin, fmtTime, plural } from '../format';
import { allStats, dueList, findTopic, minutesOn, nextExam, pace, streak, subjectStats, tasksOn, topicStatus, weekDays } from '../model';
import { TAB_HREF, subjectHref, ui } from '../pages';
import { state } from '../store';

export function viewToday(): string {
  const day = ui.day, isToday = day === TODAY, future = day > TODAY, list = tasksOn(day), done = list.filter(k => k.done);
  const goal = state.settings.goal, dd = diff(TODAY, day);
  const title = isToday ? 'Today' : dd === 1 ? 'Tomorrow' : dd === -1 ? 'Yesterday' : fmt(day, { weekday: 'long' });

  let goalHtml: string;
  if (isToday) {
    const met = done.length >= goal;
    const note = met ? 'Daily goal reached. Anything more is a bonus.'
      : list.length < goal ? `${goal - done.length} more to reach your goal. Plan ${goal - list.length} more ${goal - list.length === 1 ? 'task' : 'tasks'} to get there.`
      : `${goal - done.length} more to reach your daily goal.`;
    goalHtml = `<div class="goal ${met ? 'met' : ''}"><div class="goal-line"><strong class="num">${done.length} of ${goal} tasks done</strong><span class="meta">Daily goal</span></div><div class="progress" role="progressbar" aria-label="Daily goal" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(done.length, goal)}"><span style="width:${Math.min(100, done.length / goal * 100)}%"></span></div><p class="goal-note">${note}</p></div>`;
  } else {
    goalHtml = `<div class="goal"><div class="goal-line"><strong class="num">${list.length ? `${done.length} of ${plural(list.length, 'task')} done` : 'No tasks yet'}</strong></div>${future ? '<p class="goal-note">You can tick tasks off on the day.</p>' : ''}</div>`;
  }

  const rows = list.map(k => {
    const f = findTopic(k.topicId);
    if (!f) return '';
    const hint = k.type === 'learn' && !k.done && f.t.done ? ' · already done' : '';
    return `<li class="task ${k.done ? 'done' : ''}">
      <label class="task-main" for="cb-${esc(k.id)}">
        <span class="task-check"><input type="checkbox" class="check" id="cb-${esc(k.id)}" name="cb-${esc(k.id)}" data-change="task" data-id="${esc(k.id)}" ${k.done ? 'checked' : ''} ${future ? 'disabled' : ''}></span>
        <span class="task-time num">${fmtTime(k.time)}</span>
        <span class="task-text"><span class="task-title">${esc(f.t.name)}</span><span class="task-meta"><i class="dot" style="--c:var(--${f.s.color})"></i>${k.type === 'learn' ? 'Learn' : 'Review'} · ${esc(f.s.name)} · ${k.minutes} min${hint}</span></span>
      </label>
      <button class="icon-btn" type="button" data-act="delTask" data-id="${esc(k.id)}" aria-label="Remove ${esc(f.t.name)} from the plan">×</button></li>`;
  }).join('');
  const doneMin = done.reduce((n, k) => n + k.minutes, 0), leftMin = list.filter(k => !k.done).reduce((n, k) => n + k.minutes, 0);
  const plan = `<section class="card" aria-labelledby="planH">
    <div class="card-head"><h2 id="planH">Plan</h2><span class="meta">${plural(list.length, 'task')}</span></div>
    ${goalHtml}
    ${list.length ? `<ul class="tasks">${rows}</ul>` : `<p class="empty">Nothing planned for ${isToday ? 'today' : esc(dayLong(day))}.</p>`}
    ${ui.addTask ? addTaskForm() : ''}
    <div class="plan-foot"><span class="num">${fmtMin(doneMin)} done${leftMin ? ` · ${fmtMin(leftMin)} left` : ''}</span>${ui.addTask ? '' : `<button class="btn small primary" type="button" data-act="addTask">＋ Add task</button>`}</div>
  </section>`;

  const days = weekDays(), vals = days.map(d => d > TODAY ? null : minutesOn(d));
  const max = Math.max(60, ...vals.filter((v): v is number => v !== null));
  const total = vals.reduce<number>((n, v) => n + (v || 0), 0), st = streak();
  const label = days.map((d, i) => `${fmt(d, { weekday: 'long' })} ${vals[i] === null ? 'not yet' : vals[i] + ' minutes'}`).join(', ');
  const week = `<section class="card" aria-labelledby="weekH">
    <div class="week-top"><h2 id="weekH">This week</h2><span class="streak num">${st}-day streak</span></div>
    <div class="bars" role="img" aria-label="Minutes studied. ${label}">${days.map((d, i) => { const v = vals[i]; return `<div class="bar-col ${d === TODAY ? 'today' : ''} ${v === null ? 'future' : ''}"><span class="bar-val num">${v === null ? '' : v}</span><div class="bar-track"><div class="bar-fill" style="height:${v === null ? 100 : Math.max(3, v / max * 100)}%"></div></div><span class="bar-day">${wkShort(d)}</span></div>`; }).join('')}</div>
    <div class="week-foot"><span>Minutes per day</span><span><strong class="num">${fmtMin(total)}</strong> this week</span></div>
  </section>`;

  const due = dueList();
  const rev = `<section class="card" aria-labelledby="revH">
    <div class="card-head"><h2 id="revH">Revision</h2><span class="meta">${due.length ? plural(due.length, 'topic') + ' due' : 'All caught up'}</span></div>
    ${due.length ? `<ul class="mini-list">${due.slice(0, 3).map(({ t, s }) => { const [k, txt] = topicStatus(t); return `<li><i class="dot" style="--c:var(--${s.color})"></i><span class="grow">${esc(t.name)}</span><span class="chip ${k}">${txt}</span></li>`; }).join('')}</ul>` : '<p class="goal-note">Topics come back here a day after you learn them.</p>'}
    <a class="link" href="${TAB_HREF.revise}">${due.length > 3 ? `See all ${due.length} in Revise` : 'Open Revise'} →</a>
  </section>`;

  const ex = nextExam();
  const exam = `<section class="card" aria-labelledby="exH"><div class="card-head"><h2 id="exH">Next exam</h2>${ex ? `<span class="meta">${esc(dayShort(ex.date))}</span>` : ''}</div>
    ${ex ? `<p><strong>${esc(ex.name)}</strong></p><div class="exam-days"><strong class="num">${diff(TODAY, ex.date)}</strong><span>days to go</span></div><p class="goal-note">${pace(ex)}</p>`
      : `<p class="goal-note">No exam dates yet. Add one from a subject page.</p>`}
  </section>`;

  const all = allStats();
  const syl = `<section class="card" aria-labelledby="syH"><div class="card-head"><h2 id="syH">Syllabus</h2><a class="link" href="${TAB_HREF.subjects}">All subjects →</a></div>
    <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:6px"><span class="big-pct num">${all.pct}%</span><span class="meta" style="color:var(--muted);font-size:14px">${all.done} of ${all.total} topics done</span></div>
    <ul class="mini-list">${state.subjects.map(s => { const x = subjectStats(s); return `<li><a class="subj-btn" href="${esc(subjectHref(s.id))}"><i class="dot" style="--c:var(--${s.color})"></i><span class="grow">${esc(s.name)}</span><span class="progress" style="--c:var(--${s.color})"><span style="width:${x.pct}%;background:var(--c)"></span></span><span class="num" style="width:40px;text-align:right">${x.pct}%</span></a></li>`; }).join('')}</ul>
  </section>`;

  return `<div class="page-head"><div><p class="eyebrow">${esc(dayLong(day))}</p><h1>${title}</h1></div>
    <div class="day-switch"><button class="btn" type="button" data-act="day" data-n="-1" aria-label="Previous day">‹</button><button class="btn" type="button" data-act="day" data-n="0" ${isToday ? 'aria-current="date"' : ''}>Today</button><button class="btn" type="button" data-act="day" data-n="1" aria-label="Next day">›</button></div></div>
    <div class="today-grid"><div class="stack">${plan}</div><div class="stack">${week}${rev}${exam}${syl}</div></div>`;
}

function addTaskForm(): string {
  const type = ui.taskType;
  const groups = state.subjects.map(s => {
    const opts = s.chapters.flatMap(c => c.topics.filter(t => type === 'learn' ? !t.done : t.done).map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`));
    return opts.length ? `<optgroup label="${esc(s.name)}">${opts.join('')}</optgroup>` : '';
  }).join('');
  return `<form class="form" data-form="addTask" data-return="addTask" novalidate>
    <div class="field"><span id="ttL">Type</span><div class="seg" role="radiogroup" aria-labelledby="ttL">
      <input type="radio" name="ttype" id="tt-learn" value="learn" data-change="taskType" ${type === 'learn' ? 'checked' : ''}><label for="tt-learn">Learn</label>
      <input type="radio" name="ttype" id="tt-review" value="review" data-change="taskType" ${type === 'review' ? 'checked' : ''}><label for="tt-review">Review</label></div></div>
    <label class="field"><span>Topic</span><select class="input" id="f-topic" name="topic"><option value="">Choose a topic</option>${groups}</select><small>${type === 'learn' ? 'Topics you haven’t finished yet.' : 'Topics you’ve already learned.'}</small></label>
    <div class="row"><label class="field"><span>Time</span><input class="input" type="time" id="f-time" name="time" value="17:00"></label>
      <label class="field"><span>Minutes</span><input class="input" type="number" id="f-min" name="min" value="25" min="5" max="240" step="5" inputmode="numeric"></label></div>
    ${ui.errors.task ? `<p class="err" role="alert">${ui.errors.task}</p>` : ''}
    <div class="actions"><button class="btn primary" type="submit">Add to ${ui.day === TODAY ? 'today' : esc(relShort(ui.day))}</button><button class="btn" type="button" data-act="cancelTask">Cancel</button></div>
  </form>`;
}

