/* While presenting (enhancements after the 8 features, 27 Nov 2026, found by using the app):
   - G, or the "All slides" button: every slide as a picture. Click one, or move with the arrows and
     press Enter, to jump there; Esc or G closes. With presenter view it opens on the laptop only,
     and the projector moves when you jump.
   - Type a slide number and press Enter (6, Enter) to jump straight there, as in PowerPoint; a small
     chip shows the number while you type.
   Loaded before ink.js and presenter.js (main.js), so its Enter and Esc come first. */
import { $, clamp } from './util.js';
import { view } from './view.js';
import { goTo } from './deck.js';
import { slideBox } from './slide-render.js';
import { titleOf } from './rehearsal.js';
import { esc } from './store.js';

const AUD = (function(){ try { const v = new URLSearchParams(location.search).get('view'); return v === 'audience' || v === 'export'; } catch(e) { return false; } })();
let open = false, sel = 0, buf = '', bufT = 0, lastFocus = null;
const dialogOpen = function(){ return ['rh', 'remote'].some(function(id){ const e = $(id); return e && !e.hidden; }); };

/* ---- The overview ---- */
function cols(){
  const th = document.querySelectorAll('#ov .ov-th'); if (th.length < 2) return 1;
  const top = th[0].offsetTop; let n = 0; while (n < th.length && th[n].offsetTop === top) n++;
  return Math.max(1, n);
}
function mark(){
  document.querySelectorAll('#ov .ov-th').forEach(function(b, i){ b.classList.toggle('sel', i === sel); });
  const b = document.querySelectorAll('#ov .ov-th')[sel]; if (b){ b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); }
}
export function openOverview(){
  if (open || view.mode !== 'deck' || !view.cur) return;
  const d = view.cur, w = Math.max(180, Math.min(320, Math.floor((innerWidth - 64 - 3 * 18) / 4) - 20));
  const box = document.createElement('div'); box.id = 'ov'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'All slides');
  box.innerHTML = '<div class="ov-head"><b>All slides</b><span>Click a slide, or arrows and Enter · Esc closes · a number then Enter also jumps</span></div><div class="ov-grid">' +
    d.slides.map(function(s, i){
      const pic = view.user ? slideBox(d, s, w)
        : '<div class="ov-mini" style="width:' + w + 'px;height:' + Math.round(w * 9 / 16) + 'px"><div class="pv-mini" style="transform:scale(' + (w / 1920) + ')"><article class="slide is-active">' + s.html + '</article></div></div>';
      return '<button class="ov-th" type="button" data-ov-go="' + i + '"' + (i === view.idx ? ' aria-current="true"' : '') + ' aria-label="Slide ' + (i + 1) + ': ' + esc(titleOf(s, i)) + '">' + pic +
        '<span class="ov-cap"><b>' + (i + 1) + '</b> ' + esc(titleOf(s, i)) + '</span></button>';
    }).join('') + '</div>';
  document.body.appendChild(box);
  lastFocus = document.activeElement;
  open = true; sel = view.idx; mark();
}
export function closeOverview(){
  if (!open) return;
  open = false; const b = $('ov'); if (b) b.remove();
  try { if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); } catch(e) {}
}
function jump(i){ closeOverview(); i = clamp(i, 0, view.cur.slides.length - 1); if (i !== view.idx) goTo(i); }
document.addEventListener('click', function(e){
  if (!open) return;
  const b = e.target.closest('[data-ov-go]'); if (b){ jump(+b.dataset.ovGo); return; }
  if (e.target.id === 'ov') closeOverview();
});

/* ---- Typing a slide number ---- */
function chip(text){
  let c = $('ov-num');
  if (!text){ if (c) c.remove(); return; }
  if (!c){ c = document.createElement('div'); c.id = 'ov-num'; c.setAttribute('aria-live', 'polite'); document.body.appendChild(c); }
  c.textContent = text;
}
function clearBuf(){ buf = ''; clearTimeout(bufT); chip(''); }

if (!AUD){
  addEventListener('keydown', function(e){
    if (view.mode !== 'deck' || !view.cur || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target; if (t && t.closest && t.closest('input,textarea,select,[contenteditable]')) return;
    const k = e.key, n = view.cur.slides.length;
    if (open){
      if (k === 'Tab') return;
      e.preventDefault(); e.stopImmediatePropagation();
      const c = cols();
      if (k === 'Escape' || k === 'g' || k === 'G') closeOverview();
      else if (k === 'Enter' || k === ' ') jump(sel);
      else if (k === 'ArrowRight'){ sel = Math.min(n - 1, sel + 1); mark(); }
      else if (k === 'ArrowLeft'){ sel = Math.max(0, sel - 1); mark(); }
      else if (k === 'ArrowDown'){ sel = Math.min(n - 1, sel + c); mark(); }
      else if (k === 'ArrowUp'){ sel = Math.max(0, sel - c); mark(); }
      else if (k === 'Home'){ sel = 0; mark(); }
      else if (k === 'End'){ sel = n - 1; mark(); }
      return;
    }
    if (dialogOpen()) return;
    if (k === 'g' || k === 'G'){ e.preventDefault(); e.stopImmediatePropagation(); clearBuf(); openOverview(); return; }
    if (/^[0-9]$/.test(k)){
      e.preventDefault(); e.stopImmediatePropagation();
      buf = (buf + k).replace(/^0+/, '').slice(0, 3);
      clearTimeout(bufT); bufT = setTimeout(clearBuf, 2500);
      chip(buf ? 'Slide ' + buf + (+buf > n ? ' (the deck has ' + n + ')' : '') + ' · Enter' : '');
      return;
    }
    if (buf && k === 'Enter'){
      e.preventDefault(); e.stopImmediatePropagation();
      const want = +buf; clearBuf();
      if (want >= 1 && want <= n && want - 1 !== view.idx) goTo(want - 1);
      return;
    }
    if (buf && k !== 'Shift') clearBuf();
  }, true);
  const b = $('b-ov'); if (b) b.addEventListener('click', function(e){ if (e.detail > 0) e.currentTarget.blur(); openOverview(); });
}
/* Leaving the deck closes it. */
view.overviewClose = function(){ closeOverview(); clearBuf(); };
