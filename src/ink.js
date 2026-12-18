/* Pointer and pen while presenting (feature 3 after Phase 4; "Glow dot" pointer, Claude's default
   of 25 Nov 2026, the author said to keep building before picking).
   L: a soft dot of light follows the mouse (the cursor is hidden). D: draw on the slide with the
   mouse, a pen or a finger. C: clear the drawing. Esc: leave the pointer or pen first.
   The drawing clears when the slide changes. Everything is kept in slide coordinates (1920 x 1080),
   so it lands in the same place on the laptop's "Now" frame and on the projector: the presenter
   window sends it to the audience window (presenter.js), which only draws it.
   Loaded before presenter.js (main.js), so its Esc is handled before a rehearsal's Esc. */
import { $ } from './util.js';
import { view } from './view.js';
import { themeIsDark } from './themes.js';

const AUD = (function(){ try { const v = new URLSearchParams(location.search).get('view'); return v === 'audience' || v === 'export'; } catch(e) { return false; } })();
const ICE = '#AEDDE8', MAX_STROKES = 200, MAX_POINTS = 3000;
const cv = $('ink'), ctx = cv.getContext('2d');
let mode = '', strokes = [], cur = null, ptr = null, remote = null, raf = 0, sendT = 0;

/* ---- Drawing ---- */
function penColor(){
  const t = view.cur && view.cur.theme;
  return view.user && t && t.accent && !themeIsDark(t) ? t.accent : ICE;
}
function fit(){ const d = devicePixelRatio || 1; cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d); redraw(); }
function redraw(){ cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }
function paint(){
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  const data = AUD ? remote : { strokes: strokes, ptr: mode === 'pointer' ? ptr : null, color: penColor() };
  if (!data || view.mode !== 'deck') return;
  const r = $('stage').getBoundingClientRect(), d = devicePixelRatio || 1, k = r.width / 1920;
  if (!(k > 0)) return;
  ctx.setTransform(d * k, 0, 0, d * k, d * r.left, d * r.top);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 1920, 1080); ctx.clip();
  const col = data.color || ICE;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 9;
  ctx.shadowColor = col; ctx.shadowBlur = 10 * k * d;
  (data.strokes || []).forEach(function(s){
    const p = s.p; if (!p || !p.length) return;
    ctx.beginPath();
    if (p.length === 1){ ctx.arc(p[0][0], p[0][1], 4.5, 0, Math.PI * 2); ctx.fill(); return; }
    ctx.moveTo(p[0][0], p[0][1]);
    /* Smooth the line through the midpoints. */
    for (let i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
    ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
    ctx.stroke();
  });
  ctx.shadowBlur = 0;
  if (data.ptr){
    const x = data.ptr[0], y = data.ptr[1], g = ctx.createRadialGradient(x, y, 0, x, y, 52);
    g.addColorStop(0, 'rgba(174,221,232,1)'); g.addColorStop(.22, 'rgba(174,221,232,.95)'); g.addColorStop(.5, 'rgba(136,170,255,.35)'); g.addColorStop(1, 'rgba(136,170,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 52, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
/* To the audience window (presenter view), at most once a frame. */
function sync(){
  redraw();
  if (AUD || !view.pv || !view.pv.ink) return;
  if (sendT) return;
  sendT = requestAnimationFrame(function(){ sendT = 0; view.pv.ink({ strokes: strokes, ptr: mode === 'pointer' ? ptr : null, color: penColor() }); });
}

/* ---- Modes ---- */
function setMode(m){
  mode = mode === m ? '' : m;
  if (mode !== 'pointer') ptr = null;
  document.body.classList.toggle('ink-pointer', mode === 'pointer');
  document.body.classList.toggle('ink-pen', mode === 'pen');
  sync();
}
export function inkMode(){ return mode; }
function clear(){ strokes = []; cur = null; sync(); }
function at(e){ const r = $('stage').getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1920), Math.round((e.clientY - r.top) / r.height * 1080)]; }
const inside = function(p){ return p[0] >= 0 && p[0] <= 1920 && p[1] >= 0 && p[1] <= 1080; };
const blocked = function(){ return !$('rh').hidden || !$('remote').hidden; };

if (!AUD){
  /* Keys, before deck.js and presenter.js: L, D, C, and Esc leaves the pointer or pen first. */
  addEventListener('keydown', function(e){
    if (view.mode !== 'deck' || e.metaKey || e.ctrlKey || e.altKey || blocked()) return;
    const t = e.target; if (t && t.closest && t.closest('input,textarea,select,[contenteditable]')) return;
    const k = e.key;
    if (k === 'l' || k === 'L'){ e.preventDefault(); setMode('pointer'); }
    else if (k === 'd' || k === 'D'){ e.preventDefault(); setMode('pen'); }
    else if ((k === 'c' || k === 'C') && strokes.length){ e.preventDefault(); clear(); }
    else if (k === 'Escape' && mode){ e.preventDefault(); e.stopImmediatePropagation(); setMode(mode); }
  }, true);
  addEventListener('pointermove', function(e){
    if (mode !== 'pointer' || view.mode !== 'deck') return;
    const p = at(e); ptr = inside(p) ? p : null; sync();
  }, { passive: true });
  /* The pen: the ink layer takes the pointer only in pen mode (styles.css). */
  cv.addEventListener('pointerdown', function(e){
    if (mode !== 'pen' || e.button > 0) return;
    const p = at(e); if (!inside(p)) return;
    e.preventDefault();
    if (strokes.length >= MAX_STROKES) strokes.shift();
    cur = { p: [p] }; strokes.push(cur);
    try { cv.setPointerCapture(e.pointerId); } catch(err) {}
    sync();
  });
  cv.addEventListener('pointermove', function(e){
    if (!cur) return;
    const p = at(e), q = cur.p[cur.p.length - 1];
    if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 3 || cur.p.length >= MAX_POINTS) return;
    cur.p.push([Math.max(0, Math.min(1920, p[0])), Math.max(0, Math.min(1080, p[1]))]);
    sync();
  });
  ['pointerup', 'pointercancel'].forEach(function(n){ cv.addEventListener(n, function(){ cur = null; }); });
  /* deck.js calls this after each slide change and when the deck is left: a new slide starts clean. */
  view.ink = function(){
    strokes = []; cur = null;
    if (view.mode !== 'deck' && mode) setMode(mode);
    sync();
  };
} else {
  /* Audience window: draws what the presenter sends. */
  view.inkRemote = function(data){ remote = data && typeof data === 'object' ? data : null; redraw(); };
}
addEventListener('resize', fit);
fit();
/* The slide box moves when the presenter view opens or closes, or full screen changes. */
addEventListener('fullscreenchange', function(){ setTimeout(redraw, 60); });
