/* Rehearsal mode (feature 1 after Phase 4, "Timeline" report chosen 25 Nov 2026).
   presenter.js opens the presenter screen on this screen alone and calls timing.begin / mark / end;
   this file measures each slide and draws the report:
   - two strips, the plan and this rehearsal, each slide as wide as its time (one scale for both);
   - "Where the time went": the slides furthest over the plan, and any far under it;
   - "Your rehearsals": the last runs of this deck next to the plan.
   The plan per slide comes from presenter.js (its notes: 140 words a minute, plus 10%, at least 15 s;
   20 s without notes; no plan when the deck has no notes at all).
   Runs are kept in this browser or the desktop app (localStorage "ph-rehearsals-v1"), the last 12 per
   deck. They are not part of the deck file or of "Back up all". */
import { $ } from './util.js';
import { ui } from './store.js';

const KEY = 'ph-rehearsals-v1', KEEP = 12, MIN_TOTAL = 10;
const LONG = 1.25, LONG_S = 10, SHORT = 0.6;   /* too long: 25% and 10 s over; too short: under 60% */

/* ---- Timing ---- */
let times = null, cur = 0, since = 0;
export const timing = {
  begin: function(n, at){ times = new Array(n).fill(0); cur = at; since = performance.now(); },
  /* Called after every slide change: the time since the last change goes to the slide that was shown. */
  mark: function(at){ if (!times) return; const now = performance.now(); times[cur] += (now - since) / 1000; since = now; cur = at; },
  cancel: function(){ times = null; },
  /* The finished run, or null when it was too short to keep. Saved here. */
  end: function(deck, plan){
    if (!times) return null;
    timing.mark(cur);
    const t = times.map(function(s){ return Math.round(s * 10) / 10; }); times = null;
    const total = t.reduce(function(a, b){ return a + b; }, 0);
    if (total < MIN_TOTAL) return null;
    const runs = load(deck.id), last = runs[runs.length - 1];
    const run = { n: last ? last.n + 1 : 1, at: Date.now(), times: t,
      plan: plan ? plan.map(function(p){ return Math.round((p.end - p.start) * 10) / 10; }) : null };
    runs.push(run); save(deck.id, runs.slice(-KEEP));
    return run;
  }
};
function loadAll(){ try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch(e) { return {}; } }
function load(id){ const v = loadAll()[id]; return Array.isArray(v) ? v.filter(function(r){ return r && Array.isArray(r.times) && typeof r.n === 'number'; }) : []; }
function save(id, runs){ const all = loadAll(); all[id] = runs; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch(e) { ui.toast('Could not keep this rehearsal (storage is full)'); } }

/* ---- The report ---- */
const fmt = function(s){ s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const sum = function(a){ return a.reduce(function(x, y){ return x + y; }, 0); };
function el(tag, cls, text){ const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
/* A slide's name for the report: its title, else its first text, else "Slide n". */
export function titleOf(s, i){
  let t = s.content && s.content.title;
  if (!t && Array.isArray(s.items)){ const it = s.items.find(function(x){ return x.type === 'text' && x.props && x.props.text; }); t = it && it.props.text; }
  if (!t && s.html){ const d = document.createElement('div'); d.innerHTML = s.html; const h = d.querySelector('h1,h2,h3'); t = h && h.textContent; }
  return String(t || ('Slide ' + (i + 1))).replace(/\s+/g, ' ').trim();
}
function kindOf(a, p){ if (p == null) return ''; if (a > p * LONG && a - p >= LONG_S) return 'long'; if (a < p * SHORT) return 'short'; return ''; }

let open = false, lastFocus = null;
export function reportOpen(){ return open; }
export function closeReport(){
  if (!open) return;
  open = false; $('rh').hidden = true; $('rh').textContent = '';
  try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch(e) {}
}
export function showReport(deck, run, again){
  const box = $('rh'); box.textContent = '';
  const t = run.times, plan = run.plan && run.plan.length === t.length ? run.plan : null;
  const A = sum(t), P = plan ? sum(plan) : 0, scale = Math.max(A, P) || 1;
  const names = deck.slides.map(titleOf);
  const when = new Date(run.at);

  const wrap = el('div', 'rh-wrap');
  const head = el('div', 'rh-head');
  head.appendChild(el('div', 'rh-tag', 'Rehearsal report'));
  const h = el('h2', null, 'Rehearsal ' + run.n + ' · ' + (deck.title || 'Untitled deck')); h.id = 'rh-title'; head.appendChild(h);
  head.appendChild(el('div', 'rh-sub', when.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }) + ', ' +
    when.toTimeString().slice(0, 5) + (plan ? ' · the plan comes from your notes (140 words a minute)' : '')));
  wrap.appendChild(head);

  const big = el('div', 'rh-big');
  const tot = el('span', 'rh-total', fmt(A));
  if (plan) tot.appendChild(el('small', null, 'planned ' + fmt(P)));
  big.appendChild(tot);
  if (plan){
    const d = Math.round(A - P);
    big.appendChild(el('span', 'rh-diff ' + (d > 0 ? 'over' : 'under'),
      Math.abs(d) < 5 ? 'right on the plan' : (d > 0 ? '+' + fmt(d) + ' over' : '-' + fmt(-d) + ' under')));
  }
  wrap.appendChild(big);

  /* The two strips, on one scale: a longer rehearsal is a longer strip. */
  function strip(label, secs, actual){
    const blk = el('div', 'rh-strip-blk');
    blk.appendChild(el('div', 'rh-strip-l', label));
    const row = el('div', 'rh-strip' + (actual ? ' actual' : ''));
    row.style.width = (sum(secs) / scale * 100) + '%';
    secs.forEach(function(s, i){
      const seg = el('div', 'rh-seg ' + (actual ? kindOf(s, plan && plan[i]) : ''), String(i + 1));
      seg.style.flexGrow = String(Math.max(s, .01));
      seg.title = (i + 1) + ' · ' + names[i] + ': ' + fmt(s) + (actual && plan ? ' (plan ' + fmt(plan[i]) + ')' : '');
      row.appendChild(seg);
    });
    blk.appendChild(row);
    return blk;
  }
  if (plan) wrap.appendChild(strip('Planned · ' + fmt(P), plan, false));
  wrap.appendChild(strip('This rehearsal · ' + fmt(A), t, true));

  const cols = el('div', 'rh-cols');
  const where = el('div', 'rh-box'); where.appendChild(el('h3', null, 'Where the time went'));
  const list = el('div', 'rh-top');
  if (!plan) list.appendChild(el('p', 'rh-none', 'Add speaker notes to your slides to get a planned time for each one.'));
  else {
    const idx = t.map(function(_, i){ return i; });
    const over = idx.filter(function(i){ return t[i] - plan[i] >= 5; }).sort(function(a, b){ return (t[b] - plan[b]) - (t[a] - plan[a]); }).slice(0, 3);
    const under = idx.filter(function(i){ return kindOf(t[i], plan[i]) === 'short'; });
    over.concat(under).forEach(function(i){
      const r = el('div', under.indexOf(i) >= 0 ? 'sh' : '');
      r.appendChild(el('span', null, (i + 1) + ' · ' + names[i]));
      const d = Math.round(t[i] - plan[i]);
      r.appendChild(el('span', null, (d > 0 ? '+' : '') + d + ' s'));
      list.appendChild(r);
    });
    if (!over.length && !under.length) list.appendChild(el('p', 'rh-none', 'Every slide was close to its plan.'));
  }
  where.appendChild(list); cols.appendChild(where);

  const hist = el('div', 'rh-box'); hist.appendChild(el('h3', null, 'Your rehearsals'));
  const bars = el('div', 'rh-hist');
  const runs = load(deck.id).slice(-4), top = Math.max.apply(null, runs.map(function(r){ return sum(r.times); }).concat(P || 1));
  runs.forEach(function(r){
    const s = sum(r.times), b = el('div', 'rh-b' + (r.n === run.n ? ' now' : ''));
    b.appendChild(el('span', null, fmt(s)));
    const bar = el('div', 'rh-bar'); bar.style.height = (s / top * 70) + 'px'; b.appendChild(bar);
    b.appendChild(el('span', null, '#' + r.n));
    bars.appendChild(b);
  });
  if (plan){
    const b = el('div', 'rh-b plan');
    b.appendChild(el('span', null, fmt(P)));
    const bar = el('div', 'rh-bar'); bar.style.height = (P / top * 70) + 'px'; b.appendChild(bar);
    b.appendChild(el('span', null, 'plan'));
    bars.appendChild(b);
  }
  hist.appendChild(bars); cols.appendChild(hist);
  wrap.appendChild(cols);

  const btns = el('div', 'rh-btns');
  const go = el('button', 'rh-btn primary', 'Rehearse again'); go.type = 'button';
  go.addEventListener('click', function(){ closeReport(); again(); });
  const back = el('button', 'rh-btn', 'Back to the deck'); back.type = 'button';
  back.addEventListener('click', closeReport);
  btns.appendChild(go); btns.appendChild(back);
  btns.appendChild(el('span', 'rh-legend', 'Pale: too long · outlined: too short · Esc closes'));
  wrap.appendChild(btns);

  box.appendChild(wrap);
  lastFocus = document.activeElement;
  box.hidden = false; open = true;
  go.focus();
}
