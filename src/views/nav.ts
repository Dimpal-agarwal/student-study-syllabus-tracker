/** Header tabs, phone tab bar and the date chip. */
import { TODAY, dayShort } from '../dates';
import { dueList } from '../model';
import { TAB_HREF, tabFor, ui, type Tab } from '../pages';
import { ICONS } from './icons';

const TABS: [Tab, string][] = [['today', 'Today'], ['subjects', 'Subjects'], ['revise', 'Revise'], ['preferences', 'Preferences']];

export function renderNav(): void {
  const due = dueList().length, current = tabFor(ui.page);
  const html = (withIcons: boolean) => TABS.map(([id, name]) =>
    `<a class="tab" href="${TAB_HREF[id]}" ${current === id ? 'aria-current="page"' : ''}>${withIcons ? ICONS[id] : ''}<span>${name}</span>${id === 'revise' ? `<span class="badge num" ${due ? '' : 'hidden'} aria-label="${due} due">${due}</span>` : ''}</a>`).join('');
  const top = document.getElementById('topTabs'), bottom = document.getElementById('bottomTabs'), chip = document.getElementById('todayChip');
  if (top) top.innerHTML = html(false);
  if (bottom) bottom.innerHTML = html(true);
  if (chip) chip.textContent = dayShort(TODAY);
}
