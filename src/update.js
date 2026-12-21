/* "Check for updates" (22 Dec 2026), desktop app only: the link in the hub footer and its window.
   This side only shows things and asks; the work and every safety check are in electron/updater.cjs.
   The web version has no such link: opening the page always gives the newest version. */
import { version as APP_VERSION } from '../package.json';
import { esc } from './store.js';
const desk = typeof window !== 'undefined' && window.desktop && window.desktop.update ? window.desktop.update : null;
export const UPDATE_ON = !!desk;
const AUTO_KEY = 'ph-update-auto', $ = function(id){ return document.getElementById(id); };
/* step: ask, checking, latest, found, loading, ready, installing, error */
let st = { step: 'ask' };
const auto = function(){ try { return localStorage.getItem(AUTO_KEY) === '1'; } catch (e) { return false; } };
const WHY = {
  offline: 'GitHub could not be reached. Check your internet connection and try again.',
  busy: 'GitHub is receiving too many questions from your network. Try again in an hour.',
  answer: 'GitHub gave an answer the app does not understand. Try again later.',
  download: 'The download stopped. Check your connection and try again.',
  check: 'The downloaded file is not the one published, so it was thrown away. Nothing was installed. Try again, and if it happens twice, report it.',
  start: 'Windows did not start the installer. You can download it from the page instead.',
  cancelled: '', nothing: 'Check for updates again first.', running: 'A download is already running.'
};
const btn = function(act, text, main){ return '<button type="button" class="btn ' + (main ? 'btn-primary' : 'btn-ghost') + '" data-act="' + act + '">' + text + '</button>'; };
const mb = function(n){ return Math.round(n / 1048576) + ' MB'; };
/* The release notes are written on GitHub in Markdown: shown as plain text, without its signs. */
function notesHTML(t){
  const lines = String(t || '').split(/\r?\n/).map(function(l){ return l.replace(/^#+\s*/, '').replace(/\*\*/g, '').replace(/`/g, '').trim(); }).filter(function(l){ return l && !/^What is new in/i.test(l) && !/^(Portable|Setup):/i.test(l); });
  return lines.length ? '<div class="up-notes">' + lines.map(function(l){ return /^[-*]\s/.test(l) ? '<p class="up-li">' + esc(l.slice(2)) + '</p>' : '<p>' + esc(l) + '</p>'; }).join('') + '</div>' : '';
}
function body(){
  const r = st.r || {}, foot = function(b){ return '<div class="actions">' + b + '</div>'; };
  if (st.step === 'checking') return '<p>Asking GitHub for the latest version...</p>' + foot(btn('dlg-close', 'Close'));
  if (st.step === 'latest') return '<p><b>You have the latest version</b>, ' + esc(APP_VERSION) + '.</p>' + foot(btn('up-check', 'Check again') + btn('dlg-close', 'Close', true));
  if (st.step === 'found') return '<p><b>Version ' + esc(r.latest) + ' is available.</b> You have ' + esc(APP_VERSION) + '.</p>' + notesHTML(r.notes) +
    (r.canInstall ? '<p>Your decks and settings stay as they are. The app closes for about a minute, then opens again.</p>' + foot(btn('dlg-close', 'Later') + btn('up-get', 'Download (' + mb(r.size) + ')', true)) :
      '<p>' + (r.mode === 'portable' ? 'This is the portable version: download the new file and use it instead of this one. Your decks are kept.' : (r.mode === 'private' ? 'This copy is a private build, so it is not replaced by the public one.' : 'Download it from the page.')) + '</p>' + foot(btn('dlg-close', 'Later') + btn('up-page', 'Open the download page', true)));
  if (st.step === 'loading') return '<p>Downloading version ' + esc(r.latest) + '...</p><div class="up-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + (st.pc || 0) + '"><i style="width:' + (st.pc || 0) + '%"></i></div><p class="hint" id="up-pc">' + (st.pc || 0) + '% of ' + mb(r.size) + '</p>' + foot(btn('up-cancel', 'Cancel'));
  if (st.step === 'ready') return '<p><b>Version ' + esc(r.latest) + ' is downloaded and checked.</b> The app will close, update, and open again.</p>' + foot(btn('dlg-close', 'Later') + btn('up-install', 'Update now', true));
  if (st.step === 'installing') return '<p>Closing the app to update it. It opens again by itself in about a minute.</p>';
  if (st.step === 'error') return '<p>' + esc(WHY[st.error] || 'Something went wrong. Try again.') + '</p>' + foot(btn('up-page', 'Open the download page') + btn('up-check', 'Try again', true));
  return '';
}
function paint(){
  const el = $('up-body'); if (el) el.innerHTML = body();
  const f = document.querySelector('.foot [data-act="update"]'); if (f) f.textContent = footText();
}
export function footText(){ return st.r && st.r.newer ? 'Update to ' + st.r.latest : 'Check for updates'; }
export function updateDialogHTML(){
  return '<h3 id="dlg-title">Updates</h3><div id="up-body" aria-live="polite">' + body() + '</div>' +
    '<label class="up-auto"><input type="checkbox" id="up-auto"' + (auto() ? ' checked' : '') + '> Look for updates when the app opens</label>' +
    '<p class="hint">The app asks GitHub which version is the newest, and sends nothing about you or your decks. Nothing is downloaded or installed until you click.</p>';
}
export function openUpdates(){ if (['loading', 'ready', 'found', 'installing'].indexOf(st.step) < 0) check(); }
async function check(){
  st = { step: 'checking', r: st.r }; paint();
  let r; try { r = await desk.check(); } catch (e) { r = { ok: false, error: 'answer' }; }
  st = r.ok ? { step: r.newer ? 'found' : 'latest', r: r } : { step: 'error', error: r.error }; paint();
}
async function get(){
  st = { step: 'loading', r: st.r, pc: 0 }; paint();
  const off = desk.onProgress(function(pc){
    if (st.step !== 'loading') return; st.pc = pc;
    const b = document.querySelector('.up-bar'), t = $('up-pc'); if (b){ b.setAttribute('aria-valuenow', pc); b.firstChild.style.width = pc + '%'; } if (t) t.textContent = pc + '% of ' + mb(st.r.size);
  });
  let r; try { r = await desk.download(); } catch (e) { r = { ok: false, error: 'download' }; }
  off(); st = r.ok ? { step: 'ready', r: st.r } : (r.error === 'cancelled' ? { step: 'found', r: st.r } : { step: 'error', error: r.error, r: st.r }); paint();
}
async function install(){
  st = { step: 'installing', r: st.r }; paint();
  let r; try { r = await desk.install(); } catch (e) { r = { ok: false, error: 'start' }; }
  if (!r.ok){ st = { step: 'error', error: r.error, r: st.r }; paint(); }
}
export function updateAct(act){
  if (!desk) return;
  if (act === 'up-check') check(); else if (act === 'up-get') get(); else if (act === 'up-cancel') desk.cancel(); else if (act === 'up-install') install(); else if (act === 'up-page') desk.page();
}
/* When the box is ticked: one quiet question a few seconds after the start. A new version only changes the
   words of the footer link; an error says nothing. */
export function startUpdates(){
  if (!desk) return;
  document.addEventListener('change', function(e){ if (e.target.id === 'up-auto') try { if (e.target.checked) localStorage.setItem(AUTO_KEY, '1'); else localStorage.removeItem(AUTO_KEY); } catch (x) {} });
  if (auto()) setTimeout(async function(){ if (st.step !== 'ask') return; let r = null; try { r = await desk.check(); } catch (e) {} if (r && r.ok && st.step === 'ask'){ st = { step: r.newer ? 'found' : 'ask', r: r }; paint(); } }, 5000);
}
