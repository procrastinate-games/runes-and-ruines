import type { Locale } from '../content/localized';
import { strings } from './strings';

export const LOCALE_KEY = 'pg:runes-and-ruines:locale';
const names: Record<Locale, string> = { en: 'English', ru: 'Русский' };

function readLocale(): Locale {
 try { return localStorage.getItem(LOCALE_KEY) === 'ru' ? 'ru' : 'en'; }
 catch { return 'en'; }
}

export let locale = readLocale();

export function mountLanguage(app: HTMLElement, onChange: () => void, playing = () => false) {
 const control = document.createElement('div');
 control.className = 'language';
 control.innerHTML = `
  <button id="language-button" aria-label="Language / Язык" aria-controls="language-options" aria-expanded="false">
   <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
    <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.3" ry="10"/><path d="M2 12h20M4 6.5Q12 10 20 6.5M4 17.5Q12 14 20 17.5"/>
   </svg><span></span>
  </button>
  <div id="language-options" role="group" aria-label="Language / Язык" hidden>
   ${Object.entries(names).map(([id,name])=>`<button lang="${id}" data-locale="${id}">${name}</button>`).join('')}
  </div>`;
 app.prepend(control);
 const toggle = control.querySelector('button')!;
 const list = control.querySelector<HTMLElement>('#language-options')!;
 const options = Array.from(list.querySelectorAll('button'));
 function update() {
  const u = strings[locale];
  document.documentElement.lang = locale;
  document.title = u.title;
  document.querySelector('meta[name=description]')?.setAttribute('content',u.description);
  document.querySelector('#scene')?.setAttribute('aria-label',u.scene);
  toggle.querySelector('span')!.textContent = names[locale];
  options.forEach(b=>b.setAttribute('aria-pressed',String(b.lang===locale)));
 }
 function show(open: boolean, focus=true) {
  toggle.setAttribute('aria-expanded',String(open));
  list.hidden = !open;
  if (!open && focus && playing()) { (document.activeElement as HTMLElement)?.blur(); return; }
  if (focus) (open ? options.find(b=>b.lang===locale)! : toggle).focus({preventScroll:true});
 }
 toggle.onclick = ()=>show(Boolean(list.hidden));
 for (const option of options) option.onclick = ()=>{
  locale = option.lang as Locale;
  try { localStorage.setItem(LOCALE_KEY,locale); } catch { /* Session-only selection. */ }
  update();
  show(false);
  onChange();
 };
 document.addEventListener('pointerdown', e=>{
  if (!list.hidden && !control.contains(e.target as Node)) show(false,false);
 });
 document.addEventListener('focusin',e=>{
  if (!list.hidden && !control.contains(e.target as Node)) show(false,false);
 });
 window.addEventListener('keydown',e=>{
  if (list.hidden) return;
  e.stopImmediatePropagation();
  if (e.key==='Escape') { e.preventDefault(); show(false); }
  if (e.key.startsWith('Arrow')) {
   e.preventDefault();
   options.find(b=>b!==document.activeElement)?.focus();
  }
 });
 update();
}
