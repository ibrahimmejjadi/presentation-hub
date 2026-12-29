/* Presenting: the 1920x1080 stage, slide changes, notes, full screen, idle chrome, hash routes
   (#hub, #<your deck id>-s2) and every deck control (keys, clicks, swipes).
   Built-in decks (none today) carry their own slide HTML and one 3D scene per slide. Your own decks
   (Phase D) are drawn by slide-render.js, and each slide's 3D objects are played live by the
   engine on top of their boxes: fresh every time the slide opens, N plays, then rest. */
import { $, clamp } from './util.js';
import { view } from './view.js';
import { layout, setScene, replay, resetParallax, showObjects, hideObjects, setPaused, isPaused, W, H } from './engine.js';
import { objectView } from './objects.js';
import { DECKS } from './content/decks.js';
import { Store } from './store.js';
import { themeD3, themeIsDark } from './themes.js';
import { renderSlide, placeTags } from './slide-render.js';
import { floatTags, clearFloats } from './tags.js';
import { REDUCED, motionCSS, playItem, playText, resetText, playTransition, groupPivot } from './motion.js';

motionCSS();
/* The slides themselves (transitions add short-lived copies, marked m-clone, which are skipped). */
function slideEls(){ return stage.querySelectorAll(':scope > .slide:not(.m-clone)'); }

const stage = $('stage'), hub = $('hub'), deck = $('deck');
let notesOpen = false;
try { notesOpen = localStorage.getItem('ph-notes') === '1'; } catch(e) {}

/* A built-in deck, or one of yours from the store. */
function findDeck(id){ return DECKS.find(function(x){ return x.id === id; }) || Store.decks[id] || null; }
function isBuiltIn(d){ return DECKS.indexOf(d) >= 0; }

export function buildDeckDOM(d){
  const user = !isBuiltIn(d);
  stage.innerHTML = d.slides.map(function(s, i){
    return '<article class="slide' + (user ? ' slide-user' : '') + '" data-i="' + i + '" aria-roledescription="slide" aria-label="' + (i + 1) + ' / ' + d.slides.length + '">' +
      (user ? renderSlide(d, s) : s.html) + '</article>';
  }).join('');
  $('bar-title').textContent = d.title;
}
export function setHash(h){ try { history.replaceState(null, '', '#' + h); } catch(e) { location.hash = h; } }

/* Your own decks: play the 3D objects of slide i. The canvas fades out, the slide changes, then
   the objects start (like the built-in decks' scene swap). The still pictures under them are
   hidden while the live objects are drawn. */
let objT = 0;
/* The 3D objects with something in front of them: a later item over their box (or a later object that
   is itself covered). They play on a canvas of their own, at their place among the items. */
function coveredObjects(items, root){
  const own = {};
  const box = function(it){
    const el = it.type === 'text' && root && root.querySelector('[data-item="' + it.id + '"]'), h = Math.max(it.h, el ? el.scrollHeight : 0);
    if (!it.rot) return [it.x, it.y, it.x + it.w, it.y + h];
    const d = Math.hypot(it.w, h) / 2, cx = it.x + it.w / 2, cy = it.y + h / 2; return [cx - d, cy - d, cx + d, cy + d];
  };
  for (let k = items.length - 1; k >= 0; k--){
    if (items[k].type !== 'object3d') continue;
    const a = box(items[k]);
    own[items[k].id] = items.slice(k + 1).some(function(j){
      if (j.type === 'object3d' && !own[j.id]) return false;
      if (j.type === 'connector') return true;
      const b = box(j); return b[0] < a[2] && b[2] > a[0] && b[1] < a[3] && b[3] > a[1];
    });
  }
  return own;
}
function ownCanvas(el){ const c = document.createElement('canvas'); c.className = 'own3d'; c.width = c.height = 1; el.insertBefore(c, el.firstChild); return c; }
function playSlideObjects(i){
  clearTimeout(objT);
  const gl = $('gl'), s = view.cur.slides[i];
  const items = s.items.filter(function(it){ return it.type === 'object3d'; });
  gl.style.opacity = 0;
  clearFloats();
  objT = setTimeout(function(){
    stage.querySelectorAll('.u-obj.is-playing').forEach(function(n){ n.classList.remove('is-playing'); });
    stage.querySelectorAll('.own3d').forEach(function(n){ n.remove(); });
    if (!items.length){ hideObjects(); return; }
    const t = view.cur.theme, own = coveredObjects(s.items, slideEls()[i]);
    showObjects(items.map(function(it){
      const sel = '.slide[data-i="' + i + '"] [data-item="' + it.id + '"]', el = stage.querySelector(sel);
      if (el) el.classList.add('is-playing');
      return { key: 'p:' + it.id, kind: it.props.kind, color: t[it.props.color] || t.accent, look: themeD3(t), dark: themeIsDark(t), plays: it.props.plays, speed: it.props.speed, view: objectView(it.props), parts: it.props.parts, forever: true, own: el && own[it.id] ? ownCanvas(el) : null,
        labels: it.props.labels, onAnchors: it.props.labels ? function(pts){ placeTags(stage.querySelector(sel), pts); } : null,
        onFrame: it.props.tags ? function(project){ floatTags(it.id, stage.querySelector(sel), it.props, it.props.tags.map(project)); } : null,
        getRect: function(){ const e = stage.querySelector(sel); return e && e.getBoundingClientRect(); } };
    }));
    gl.style.opacity = 1;
  }, 300);
}

/* ---- Motion (Phase 2) ----
   Your slides can have a transition into them, a text effect on the title, and per item an
   entrance, a text effect and a looping motion. They play every time a slide opens, and are skipped
   when the computer asks for reduced motion. */
let motion = [], transRun = null;
function stopMotion(){ motion.splice(0).forEach(function(f){ try { f(); } catch(e) {} }); }
/* ---- Shown on a click (16 Dec 2026, for exercises: the answers one by one) ----
   Items can have a click number. Next first shows the items of the next number, and moves to the next
   slide only when nothing is left to show; Back hides them again in the same order. Opening a slide
   with Next starts with them hidden; going Back to a slide shows it complete. Exports show all. */
const ALL = /[?&]view=export/.test(location.search);
view.step = 0;
function clicksOf(i){ const s = view.user && view.cur && view.cur.slides[i]; return s && s.items ? s.items.map(function(it){ return it.click || 0; }).filter(function(c, k, a){ return c && a.indexOf(c) === k; }).sort(function(a, b){ return a - b; }) : []; }
const waits = function(it, cl){ return !!it.click && !ALL && cl.indexOf(it.click) >= view.step; };
export function stepsLeft(){ return ALL ? 0 : clicksOf(view.idx).length - view.step; }
export function stepCount(){ return ALL ? 0 : clicksOf(view.idx).length; }
function paintSteps(i){
  const root = slideEls()[i], cl = clicksOf(i); if (!root || !cl.length) return;
  view.cur.slides[i].items.forEach(function(it){ if (!it.click) return; const el = root.querySelector('[data-item="' + it.id + '"]'); if (el) el.classList.toggle('u-wait', waits(it, cl)); });
}
/* Show the slide at step k; the items that just appeared play their entrance (or a short fade). */
export function setStep(k){
  const i = view.idx, cl = clicksOf(i), was = view.step; view.step = clamp(k, 0, cl.length);
  if (view.step < was) view.cur.slides[i].items.forEach(function(it){ if (it.click && cl.indexOf(it.click) >= view.step) stopOne(it.id); });
  paintSteps(i);
  if (view.step > was && !REDUCED){
    const s = view.cur.slides[i], fresh = s.items.filter(function(it){ return it.click && cl.indexOf(it.click) >= was && cl.indexOf(it.click) < view.step; });
    const first = Math.min.apply(null, fresh.map(function(it){ return (it.anim && it.anim.delay) || 0; }));
    fresh.forEach(function(it){
      const el = slideEls()[i].querySelector('[data-item="' + it.id + '"]'); if (!el) return;
      if (it.anim) playOne(el, it, s.items, first);
      else el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    });
    refreeze();
  }
  if (view.pv) view.pv.step();
}
/* While the quiz is on the screen, Next and Back belong to it; a stop after a slide opens before the next slide. */
/* On a black screen the first press only brings the slide back: nothing is shown or skipped unseen.
   With presenter view the laptop still shows the slide, so there it goes on as usual. */
function wakeBlack(){ if (!view.black || document.body.classList.contains('presenter')) return false; setBlack(false); return true; }
export function next(){
  if (wakeBlack()) return;
  if (view.quiz && view.quiz.on()){ view.quiz.next(); return; }
  if (stepsLeft() <= 0 && view.quiz && view.quiz.enter(view.idx)) return;
  if (stepsLeft() > 0) setStep(view.step + 1); else goTo(view.idx + 1);
}
export function prev(){ if (wakeBlack()) return; if (view.quiz && view.quiz.on()) view.quiz.prev(); else if (view.step > 0) setStep(view.step - 1); else if (view.idx > 0) goTo(view.idx - 1, 99); }
/* One item's motion. early: ms taken off its delay (an item shown on a click starts at once). */
function playOne(el, it, items, early){
  const gp = groupPivot(el, it, items), a = early ? Object.assign({}, it.anim, { delay: Math.max(0, (it.anim.delay || 0) - early) }) : it.anim;
  const h = playItem(el, a, gp.base || (it.rot ? 'rotate(' + it.rot + 'deg)' : ''), gp.loopAt);
  const f = function(){ h.stop(); gp.back(); }; f.item = it.id; motion.push(f);
}
/* Hidden again with Back: its motion stops, or the next click would play a second one over it. */
function stopOne(id){ motion = motion.filter(function(f){ if (f.item !== id) return true; try { f(); } catch(e) {} return false; }); }
function playSlideMotion(i){
  stopMotion();
  if (REDUCED || !view.user) return;
  const s = view.cur.slides[i], root = slideEls()[i]; if (!root || !s) return;
  if (s.titleFx){ const t = root.querySelector('.u-tfx'); if (t){ playText(t, s.titleFx, { delay: 250 }); motion.push(function(){ resetText(t); }); } }
  const cl = clicksOf(i);
  s.items.forEach(function(it){
    const el = it.anim && !waits(it, cl) && root.querySelector('[data-item="' + it.id + '"]'); if (!el) return;
    playOne(el, it, s.items, 0);
  });
}
/* Any transition still running is stopped and its copies removed (a fast double click on Next). */
function cleanTrans(){
  transRun = null;
  stage.querySelectorAll(':scope > .m-clone').forEach(function(n){ n.remove(); });
  slideEls().forEach(function(el){ el.getAnimations().forEach(function(a){ if (a.id === 'm-tr') a.cancel(); }); el._mtTok = null; el.style.visibility = ''; el.style.zIndex = ''; el.classList.remove('m-notrans'); });
}
export function replaySlideMotion(){ if (view.mode === 'deck' && view.user) playSlideMotion(view.idx); }

/* goTo(slide, step): step is how many clicks are already shown (0 by default, 99 for all). */
export function goTo(i, step){
  if (!view.cur) return;
  view.opened = null;
  if (view.quiz) view.quiz.moved();
  i = clamp(i, 0, view.cur.slides.length - 1);
  /* Next on the last slide, with nothing left to show: stay as it is. */
  if (i === view.idx && step === undefined && view.step && slideEls()[i] && slideEls()[i].classList.contains('is-active')) step = view.step;
  view.step = clamp(step || 0, 0, clicksOf(i).length); paintSteps(i);
  const els = slideEls(), from = els[view.idx], to = els[i];
  const tr = view.user && !REDUCED && from && to && from !== to && from.classList.contains('is-active') ? view.cur.slides[i].trans : '';
  cleanTrans();
  if (tr){
    /* Both slides stay shown while the transition runs; then the old one is hidden at once
       (m-notrans skips its usual fade, so it doesn't flash back). */
    els.forEach(function(el, k){ el.classList.toggle('is-active', k === i || el === from); });
    const run = transRun = {};
    playTransition(from, to, tr, { dur: view.cur.slides[i].transDur || 0 }).then(function(){
      if (transRun !== run) return;
      transRun = null;
      from.classList.add('m-notrans'); from.classList.remove('is-active');
      [from, to].forEach(function(el){ el.style.visibility = ''; el.style.zIndex = ''; });
      void from.offsetWidth;
      requestAnimationFrame(function(){ from.classList.remove('m-notrans'); });
    });
  } else els.forEach(function(el, k){ el.classList.toggle('is-active', k === i); });
  view.idx = i;
  const n = view.cur.slides.length;
  $('count').innerHTML = '<b>' + String(i + 1).padStart(2, '0') + '</b> / ' + String(n).padStart(2, '0');
  $('prog').style.width = ((i + 1) / n * 100) + '%';
  $('notes-text').textContent = view.cur.slides[i].note || '';
  setHash(view.cur.id + '-s' + (i + 1));
  /* Every time a slide opens (forward or back), its 3D animation starts fresh and plays its count. */
  if (view.user){ playSlideObjects(i); playSlideMotion(i); refreeze(); }
  else setScene(view.cur.slides[i].scene, false, false);
  /* Presenter view (presenter.js): update the laptop screen and move the projector window. */
  if (view.pv) view.pv.slide();
  /* Videos: the ones on other slides stop; this slide's start again from the top, and play now
     if they start when the slide opens. */
  if (view.user) startVideos(i);
  /* Phone remote (remote.js): send the new slide to the phone. */
  if (view.remote) view.remote();
  /* Pointer and pen (ink.js): a new slide starts with a clean drawing. */
  if (view.ink) view.ink();
}
/* ---- Videos on slides (feature 6 after Phase 4) ----
   With presenter view the laptop's copy stays muted: the sound comes from the projector window. */
function slideVideos(i){ const el = slideEls()[i]; return el ? Array.prototype.slice.call(el.querySelectorAll('.u-video video')) : []; }
function playVideo(v){
  if (document.body.classList.contains('presenter')) v.muted = true;
  const p = v.play(); if (p && p.catch) p.catch(function(){ v.muted = true; v.play().catch(function(){}); });
}
function startVideos(i){
  const mine = slideVideos(i);
  stage.querySelectorAll('.u-video video').forEach(function(v){ if (mine.indexOf(v) < 0 && !v.paused) v.pause(); });
  mine.forEach(function(v){ try { v.currentTime = 0; } catch(e) {} if (v.parentNode.dataset.start === 'open') playVideo(v); });
}
export function setVideos(on){ slideVideos(view.idx).forEach(function(v){ if (on) playVideo(v); else v.pause(); }); }
/* V or a click on a video: play or pause this slide's videos (both windows with presenter view). */
export function toggleVideos(){
  const vs = slideVideos(view.idx); if (!vs.length) return false;
  const on = vs.some(function(v){ return v.paused; });
  setVideos(on);
  if (view.pv && view.pv.video) view.pv.video(on);
  return true;
}
export let wake = null;
/* openDeck(id, slide index, full screen?, from): from is where Esc returns ('hub' or 'edit:<id>'). */
export function openDeck(id, at, full, from){
  const d = findDeck(id); if (!d) return showHub();
  if (full && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function(){});
  const user = !isBuiltIn(d);
  view.cur = d; view.mode = 'deck'; view.user = user; view.from = from || 'hub'; resetParallax();
  /* Your decks change while you edit them, so their slides are rebuilt when the deck is newer. */
  const key = user ? id + '@' + d.updatedAt : id;
  if (stage.dataset.deck !== key){ buildDeckDOM(d); stage.dataset.deck = key; }
  document.body.classList.toggle('user-deck', user);
  /* A window that is not exactly 16:9 has bands beside the slide: they take the deck's own color. */
  if (user) document.body.style.setProperty('--deck-room', d.theme.bg);
  $('b-hub').lastChild.textContent = view.from.indexOf('edit:') === 0 ? 'Editor' : 'Hub';
  $('b-hub').title = view.from.indexOf('edit:') === 0 ? 'Back to the editor (Esc)' : 'Back to the hub (Esc)';
  hub.hidden = true; deck.hidden = false; document.body.classList.add('deck-mode');
  $('notes').classList.toggle('open', notesOpen); $('b-notes').setAttribute('aria-pressed', String(notesOpen));
  layout();
  cleanTrans(); slideEls().forEach(function(el){ el.classList.remove('is-active'); });
  /* The slide number is set now, so a key pressed before the next frame (the window may be in the
     background and not drawing yet) counts from the right slide; the slide itself shows on that frame. */
  const start = clamp(at || 0, 0, d.slides.length - 1), opened = view.opened = {};
  view.idx = start; view.step = 0;
  if (view.quiz) view.quiz.opened();
  /* Skipped if a key already moved the deck (goTo clears view.opened), so it never undoes that press. */
  requestAnimationFrame(function(){ if (view.opened === opened) goTo(start); });
  /* The slide alone: the toolbar and the pointer wait for the mouse to move (27 Dec 2026). */
  clearTimeout(idleT); document.body.classList.add('idle');
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function(w){ wake = w; }).catch(function(){}); } catch(e) {}
}
/* Leave the presentation: back to the editor if it was started there, otherwise to the hub. */
function endPresentation(){
  if (view.quiz) view.quiz.closed();
  if (view.pv) view.pv.leave();
  if (view.remote) view.remote();
  if (view.overviewClose) view.overviewClose();
  if (view.ink) setTimeout(view.ink, 0);
  clearTimeout(objT); hideObjects(); stopMotion(); cleanTrans();
  stage.querySelectorAll('.u-video video').forEach(function(v){ v.pause(); });
  stage.querySelectorAll('.u-obj.is-playing').forEach(function(n){ n.classList.remove('is-playing'); });
  stage.querySelectorAll('.own3d').forEach(function(n){ n.remove(); });
  document.body.classList.remove('user-deck');
  view.user = false;
  deck.hidden = true; document.body.classList.remove('deck-mode', 'idle');
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function(){});
  if (wake){ try { wake.release(); } catch(e) {} wake = null; }
}
export function leaveDeck(){
  setPause(false); setBlack(false);
  const from = view.from || 'hub';
  if (from.indexOf('edit:') === 0 && view.openEditor && Store.decks[from.slice(5)]){
    endPresentation(); view.cur = null; view.from = 'hub';
    view.openEditor(from.slice(5));
    return;
  }
  showHub();
}
export function showHub(){
  if (view.mode === 'editor' && view.closeEditor) view.closeEditor();
  if (view.mode === 'deck') endPresentation();
  view.mode = 'hub'; view.cur = null; view.from = 'hub';
  deck.hidden = true; hub.hidden = false;
  setHash('hub'); setScene('hub');
}
export function toggleNotes(){
  notesOpen = !notesOpen; $('notes').classList.toggle('open', notesOpen); $('b-notes').setAttribute('aria-pressed', String(notesOpen));
  try { localStorage.setItem('ph-notes', notesOpen ? '1' : '0'); } catch(e) {}
}
export function toggleFS(){
  if (document.fullscreenElement){ if (document.exitFullscreen) document.exitFullscreen().catch(function(){}); }
  else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function(){});
}
export let idleT = 0;
export function poke(){ document.body.classList.remove('idle'); clearTimeout(idleT); if (view.mode === 'deck') idleT = setTimeout(function(){ if (!notesOpen) document.body.classList.add('idle'); }, 2600); }

export function route(){
  const h = (location.hash || '').slice(1);
  if (/^edit-[A-Za-z0-9_-]+$/.test(h) && view.openEditor){ view.openEditor(h.slice(5)); return; }
  const m = /^([A-Za-z0-9_-]+)-s(\d+)$/.exec(h);
  if (m && findDeck(m[1])) openDeck(m[1], +m[2] - 1);
  else if (h && h !== 'hub' && findDeck(h)) openDeck(h, 0);
  else showHub();
}

/* Build every built-in deck's slides once during loading. */
export function prebuildDecks(){ DECKS.forEach(function(d){ buildDeckDOM(d); stage.dataset.deck = d.id; }); }

/* ---- Controls ---- */
$('b-hub').addEventListener('click', leaveDeck);
$('b-notes').addEventListener('click', toggleNotes);
$('b-fs').addEventListener('click', toggleFS);
$('b-replay').addEventListener('click', function(){ setPause(false); replay(); replaySlideMotion(); if (view.pv) view.pv.replay(); });
$('b-pause').addEventListener('click', function(){ setPause(!isPaused()); });

/* ---- Pause / Play (P) ----
   Freezes the 3D clock and every looping effect on the slides; Play goes on from where it stopped.
   Entrances, text reveals and transitions still play, so a slide opened while paused is never
   blank (its 3D objects show their rest pose). The badge says it is paused, since the bar hides
   itself when the mouse is still. */
const PP = {
  pause: '<svg viewBox="0 0 16 16" fill="none"><path d="M5.5 3.5v9M10.5 3.5v9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 16 16" fill="none"><path d="M5 3.5v9l7-4.5-7-4.5z" fill="currentColor"/></svg>'
};
function freezeLoops(p){
  stage.getAnimations({ subtree: true }).forEach(function(a){
    const it = a.effect && a.effect.getTiming ? a.effect.getTiming().iterations : 1;
    if (it === Infinity){ if (p) a.pause(); else a.play(); }
  });
}
function paintPause(p){
  const b = $('b-pause');
  b.querySelector('.pp-ico').innerHTML = p ? PP.play : PP.pause;
  b.querySelector('.lbl').textContent = p ? 'Play' : 'Pause';
  b.setAttribute('aria-pressed', String(p)); b.title = (p ? 'Play the animation' : 'Pause the animation') + ' (P)';
  $('paused-badge').hidden = !p;
}
export function setPause(p){ setPaused(p); freezeLoops(!!p); paintPause(!!p); if (view.pv) view.pv.pause(); if (view.remote) view.remote(); }

/* ---- Black screen (B) ----
   Hides the slide behind black, for a question or a discussion; B again brings it back. With the
   presenter view, only the projector goes black (the laptop keeps its view and says so). */
export function setBlack(on){
  view.black = !!on;
  $('blackout').hidden = !view.black || document.body.classList.contains('presenter');
  /* The 3D is drawn above the deck, so the black screen cannot cover it: hide it (styles.css). */
  document.body.classList.toggle('blacked', !$('blackout').hidden);
  if (view.pv) view.pv.black();
  if (view.remote) view.remote();
}
/* A slide opened while paused starts its loops, then they are frozen too. */
function refreeze(){ if (!isPaused()) return; [60, 450, 1300].forEach(function(ms){ setTimeout(function(){ if (isPaused()) freezeLoops(true); }, ms); }); }
paintPause(false);
/* A mouse or touch click (detail > 0) drops focus from the toolbar, so the next Space or Enter moves the slide. */
$('bar').addEventListener('click', function(e){ const b = e.target.closest('button'); if (b && e.detail > 0) b.blur(); });
stage.addEventListener('click', function(e){
  if (e.target.closest('button,a')) return;
  if (e.target.closest('.u-video') && toggleVideos()) return;
  /* Measured on the slide itself (on the presenter screen it is a smaller box on the left). */
  const r = stage.getBoundingClientRect();
  if (e.clientX < r.left + r.width * .35) prev(); else next();
});
let sx = null;
deck.addEventListener('pointerdown', function(e){ sx = e.clientX; });
deck.addEventListener('pointerup', function(e){
  if (sx === null) return; const dx = e.clientX - sx; sx = null;
  if (e.pointerType !== 'mouse' && Math.abs(dx) > 50){ e.preventDefault(); if (dx < 0) next(); else prev(); }
});
document.addEventListener('keydown', function(e){
  if (view.mode !== 'deck' || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  /* Enter and Space on a focused control belong to that control (keyboard users reach the
     toolbar with Tab). Mouse clicks blur the toolbar buttons, so Space still advances after a click. */
  if ((k === 'Enter' || k === ' ') && e.target.closest && e.target.closest('button,a,input,select,textarea,[contenteditable]')){ poke(); return; }
  /* Keys and clickers show nothing; Tab does, so the toolbar can be reached from the keyboard. */
  if (k === 'Tab') poke();
  if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Enter'){ e.preventDefault(); next(); }
  else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace'){ e.preventDefault(); prev(); }
  else if (k === 'Home'){ goTo(0); } else if (k === 'End'){ goTo(view.cur.slides.length - 1); }
  else if (k === 'f' || k === 'F'){ toggleFS(); }
  else if (k === 'n' || k === 'N'){ toggleNotes(); }
  else if (k === 'r' || k === 'R'){ setPause(false); replay(); replaySlideMotion(); if (view.pv) view.pv.replay(); }
  else if (k === 'p' || k === 'P'){ setPause(!isPaused()); }
  else if (k === 'b' || k === 'B'){ setBlack(!view.black); }
  else if (k === 'v' || k === 'V'){ toggleVideos(); }
  else if ((k === 'q' || k === 'Q') && view.quizToggle){ view.quizToggle(); }
  else if ((k === 'm' || k === 'M') && view.quiz && view.quiz.on()){ view.quiz.mute(); }
  else if (k === 'Escape' && !document.fullscreenElement){ e.preventDefault();   /* handled: the editor it returns to must not also close its panel */
    if (view.quiz && view.quiz.on()) view.quiz.back(); else leaveDeck(); }
});
/* The side buttons of a mouse (16 Dec 2026): Forward is the right arrow, Back the left arrow, while
   presenting. Sent as keys, so the answers one by one, a rehearsal, the overview and the projector
   window all follow. The browser's own "page back" is stopped on press, release and click. */
['mousedown', 'mouseup', 'auxclick'].forEach(function(type){
  addEventListener(type, function(e){
    if (view.mode !== 'deck' || (e.button !== 3 && e.button !== 4)) return;
    e.preventDefault(); e.stopPropagation();
    if (type === 'mousedown') document.dispatchEvent(new KeyboardEvent('keydown', { key: e.button === 4 ? 'ArrowRight' : 'ArrowLeft', bubbles: true, cancelable: true }));
  }, true);
});
/* The browser also reports a "move" when a slide changes under a still pointer: only a real one counts. */
let px = null, py = null;
addEventListener('pointermove', function(e){
  view.mx = e.clientX / W * 2 - 1; view.my = e.clientY / H * 2 - 1;
  const moved = px !== null && Math.abs(e.screenX - px) + Math.abs(e.screenY - py) > 3;
  if (px === null || moved){ px = e.screenX; py = e.screenY; }
  if (view.mode === 'deck' && moved) poke();
}, { passive: true });
addEventListener('pointerdown', function(e){ if (view.mode === 'deck' && e.pointerType === 'touch') poke(); }, { passive: true });
addEventListener('resize', layout);
addEventListener('hashchange', function(){
  const h = (location.hash || '').slice(1);
  const want = view.mode === 'editor' ? 'edit-' + view.editId : (view.cur ? view.cur.id + '-s' + (view.idx + 1) : 'hub');
  if (h !== want) route();
});
