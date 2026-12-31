import { esc, plural } from '../format';
import { csv } from '../model';
import { ui } from '../pages';
import { state } from '../store';

export function viewPreferences(): string {
  const s = state.settings;
  return `<div class="page-head"><div><h1>Preferences</h1><p class="sub">Changes apply right away and are saved in this browser.</p></div></div>
  <div class="pref-grid">
    <section class="card"><h2 style="margin-bottom:6px">Study rhythm</h2>
      <div class="pref"><label class="txt" for="p-goal">Daily task goal<small>Shown on Today.</small></label><select class="input" id="p-goal" name="goal" data-change="goal">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<option value="${n}" ${n === s.goal ? 'selected' : ''}>${plural(n, 'task')}</option>`).join('')}</select></div>
      <div class="pref"><span class="txt" id="wkL">Week starts on Monday<small>Changes the This week chart.</small></span><button class="switch" type="button" role="switch" aria-checked="${s.weekStartsMonday}" aria-labelledby="wkL" data-act="weekStart"></button></div>
    </section>
    <section class="card"><h2 style="margin-bottom:6px">Your data</h2>
      <div class="pref"><span class="txt">Export<small>Every topic with its status and review dates.</small></span><button class="btn small" type="button" data-act="exportCsv">${ui.exportOpen ? 'Hide CSV' : 'Show CSV'}</button></div>
      ${ui.exportOpen ? `<div class="field" style="margin-bottom:12px"><textarea class="input csv" id="csvOut" readonly aria-label="CSV export">${esc(csv())}</textarea><div class="actions"><button class="btn small primary" type="button" data-act="copyCsv">Copy CSV</button></div></div>` : ''}
      <div class="pref">${ui.confirm === 'reset' ? `<span class="txt">Replace everything with the demo data?</span><div class="actions" data-return="askReset"><button class="btn small danger solid" type="button" data-act="reset">Reset</button><button class="btn small" type="button" data-act="cancelConfirm">Cancel</button></div>`
        : `<span class="txt">Reset demo data<small>Puts back the sample subjects and plan.</small></span><button class="btn small danger" type="button" data-act="askReset">Reset</button>`}</div>
    </section>
  </div>`;
}
