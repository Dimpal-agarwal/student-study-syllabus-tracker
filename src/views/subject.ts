import { TODAY, dayShort, diff } from '../dates';
import { esc, plural } from '../format';
import { examFor, pace, stats, subjectStats, topicStatus } from '../model';
import { TAB_HREF, ui } from '../pages';
import type { Subject } from '../types';
import { ICONS } from './icons';

/** One subject: progress, exam, chapters and topics. */
export function viewSubject(s: Subject): string {
  const x = subjectStats(s), e = examFor(s.id);
  const examHtml = ui.examForm ? `<form class="form" data-form="exam" data-return="editExam" novalidate style="margin:0">
      <div class="row"><label class="field"><span>Exam name</span><input class="input" id="f-ename" name="ename" value="${esc(e ? e.name : s.name + ' exam')}"></label>
      <label class="field"><span>Date</span><input class="input" type="date" id="f-edate" name="edate" min="${TODAY}" value="${e ? e.date : ''}"></label></div>
      ${ui.errors.exam ? `<p class="err" role="alert">${ui.errors.exam}</p>` : ''}
      <div class="actions"><button class="btn primary" type="submit">Save exam</button><button class="btn" type="button" data-act="cancelExam">Cancel</button></div></form>`
    : e ? `<div class="exam-line"><div class="txt"><strong>${esc(e.name)} · ${esc(dayShort(e.date))}</strong><span style="color:var(--muted)">${plural(diff(TODAY, e.date), 'day')} to go. ${pace(e)}</span></div><div class="actions"><button class="btn small" type="button" data-act="editExam">Edit</button><button class="btn small danger" type="button" data-act="removeExam">Remove</button></div></div>`
    : `<div class="exam-line"><div class="txt"><strong>No exam date</strong><span style="color:var(--muted)">Add one to see how many topics a week you need.</span></div><button class="btn small" type="button" data-act="editExam">＋ Add exam</button></div>`;

  const chapters = s.chapters.map(c => {
    const cx = stats(c.topics), open = !ui.collapsed.has(c.id), cid = esc(c.id);
    return `<section class="card chapter" style="--c:var(--${s.color})">
      <button class="chapter-head" type="button" data-act="chapter" data-id="${cid}" aria-expanded="${open}" aria-controls="tl-${cid}">${ICONS.chev}<h3 aria-level="2">${esc(c.name)}</h3><span class="count num">${cx.done}/${cx.total}</span><span class="progress"><span style="width:${cx.pct}%"></span></span></button>
      <div id="tl-${cid}" ${open ? '' : 'hidden'}>
        ${c.topics.length ? `<ul class="topics">${c.topics.map(t => {
          const [k, txt] = topicStatus(t), tid = esc(t.id);
          return `<li class="topic ${t.done ? 'done' : ''}">
          <label class="topic-label" for="tp-${tid}"><input type="checkbox" class="check" id="tp-${tid}" name="tp-${tid}" data-change="topic" data-id="${tid}" ${t.done ? 'checked' : ''}><span class="topic-name">${esc(t.name)}</span></label>
          <span class="topic-end"><span class="chip ${k}">${txt}</span><button class="icon-btn" type="button" data-act="delTopic" data-id="${tid}" aria-label="Delete ${esc(t.name)}">×</button></span></li>`;
        }).join('')}</ul>` : '<p class="empty">No topics in this chapter yet.</p>'}
        <form class="add-inline-wrap" data-form="addTopic" data-ch="${cid}" novalidate><div class="add-inline"><input class="input" id="nt-${cid}" name="nt-${cid}" placeholder="Add a topic to ${esc(c.name)}" aria-label="New topic in ${esc(c.name)}" autocomplete="off"><button class="btn" type="submit">Add</button></div>
        ${ui.errors['nt-' + c.id] ? `<p class="err" role="alert">${ui.errors['nt-' + c.id]}</p>` : ''}</form>
      </div></section>`;
  }).join('');

  const confirm = ui.confirm === 'subject';
  return `<a class="link back" href="${TAB_HREF.subjects}">← All subjects</a>
    <div class="detail-head" style="--c:var(--${s.color})">
      <div class="detail-title"><i class="dot"></i><h1>${esc(s.name)}</h1></div>
      <div class="detail-stats"><span class="big-pct num" style="color:var(--ink)">${x.pct}%</span><span class="num">${x.done} of ${x.total} topics · ${plural(s.chapters.length, 'chapter')}</span></div>
      <div class="progress"><span style="width:${x.pct}%"></span></div>
    </div>
    <div class="card" style="margin-bottom:12px">${examHtml}</div>
    <div class="stack">${chapters}
      <form class="card" data-form="addChapter" novalidate style="padding:0"><div class="add-inline" style="border:0"><input class="input" id="f-chapter" name="chapter" placeholder="New chapter name" aria-label="New chapter name" autocomplete="off"><button class="btn" type="submit">＋ Chapter</button></div>
      ${ui.errors.chapter ? `<p class="err" role="alert" style="padding:0 14px 12px">${ui.errors.chapter}</p>` : ''}</form>
    </div>
    <div class="danger-zone">${confirm ? `<p>Delete ${esc(s.name)} and its ${plural(x.total, 'topic')}? Its tasks and exam go too.</p><div class="actions" data-return="askDeleteSubject"><button class="btn danger solid" type="button" data-act="deleteSubject">Delete subject</button><button class="btn" type="button" data-act="cancelConfirm">Keep it</button></div>`
      : `<p>Remove this subject and everything in it.</p><button class="btn danger" type="button" data-act="askDeleteSubject">Delete subject</button>`}</div>`;
}
