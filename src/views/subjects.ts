import { TODAY, diff } from '../dates';
import { esc, plural } from '../format';
import { allStats, examFor, subjectStats } from '../model';
import { ADD_SUBJECT_HREF, TAB_HREF, subjectHref, ui } from '../pages';
import { state } from '../store';
import { COLORS } from '../types';

/** Subjects list. On the Add subject page the New subject form sits above it. */
export function viewSubjects(): string {
  const all = allStats(), adding = ui.page === 'addSubject';
  return `<div class="page-head"><div><h1>Subjects</h1><p class="sub">${plural(state.subjects.length, 'subject')} · ${all.done} of ${all.total} topics done</p></div>
    ${adding ? '' : `<a class="btn primary" href="${ADD_SUBJECT_HREF}">＋ Add subject</a>`}</div>
    ${adding ? addSubjectForm() : ''}
    <div class="subject-list">${state.subjects.length ? state.subjects.map(s => {
      const x = subjectStats(s), e = examFor(s.id);
      return `<a class="card subject-row" href="${esc(subjectHref(s.id))}" style="--c:var(--${s.color})"><i class="dot"></i><h2>${esc(s.name)}</h2><span class="pct num">${x.pct}%</span>
        <span class="meta"><span class="num">${x.done} of ${x.total} topics</span>${e ? `<span class="chip accent">Exam in ${plural(diff(TODAY, e.date), 'day')}</span>` : ''}</span>
        <span class="progress"><span style="width:${x.pct}%"></span></span></a>`;
    }).join('')
      : '<div class="card empty">No subjects yet. Add your first subject and paste in its topics.</div>'}</div>`;
}

function addSubjectForm(): string {
  const used = state.subjects.map(s => s.color);
  const color = ui.newColor || COLORS.find(c => !used.includes(c)) || 'c1';
  ui.newColor = color;
  return `<form class="card form" data-form="addSubject" novalidate style="margin:0 0 12px">
    <h2>New subject</h2>
    <label class="field"><span>Name</span><input class="input" id="f-sname" name="sname" maxlength="60" placeholder="e.g. Biology" autocomplete="off"></label>
    <div class="field"><span id="scL">Colour</span><div class="swatches" role="radiogroup" aria-labelledby="scL">${COLORS.map((c, i) => `<input type="radio" name="scolor" id="sc-${c}" value="${c}" data-change="scolor" ${c === color ? 'checked' : ''}><label for="sc-${c}" style="--c:var(--${c})" title="Colour ${i + 1}"><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Colour ${i + 1}</span></label>`).join('')}</div></div>
    <label class="field"><span>Topics (optional)</span><textarea class="input" id="f-slist" name="slist" placeholder="# Cells&#10;Cell structure&#10;Cell division&#10;# Genetics&#10;DNA and genes"></textarea><small>One topic per line. Start a line with # to begin a chapter.</small></label>
    ${ui.errors.subject ? `<p class="err" role="alert">${ui.errors.subject}</p>` : ''}
    <div class="actions"><button class="btn primary" type="submit">Create subject</button><a class="btn" href="${TAB_HREF.subjects}">Cancel</a></div>
  </form>`;
}
