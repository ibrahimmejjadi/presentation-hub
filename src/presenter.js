/* Presenter view (Phase 2 of the enhancements, "Classic" layout chosen 19 Nov 2026).
   Two windows of the same app:
   - the PRESENTER window (the laptop): the current slide (the real stage, scaled into a box, with its
     live 3D), the next slide, the notes, a timer (click to restart), a pace label, the slide number
     and the clock. Every key works as when presenting (arrows, Space, P, R, Esc).
   - the AUDIENCE window (the projector), opened with ?view=audience: only the slides. It follows the
     presenter, and the keys and clicks pressed in it are sent to the presenter, so a clicker works
     whichever window has the focus. F still toggles full screen there.
   The two talk with postMessage (works in a browser tab, the offline file and the desktop app). The
   presenter is the source of truth: it sends the slide number, the pause state and Replay.
   deck.js calls the hooks in view.pv (slide, pause, replay, leave), so it does not import this file. */
import { $ } from './util.js';
import { view } from './view.js';
import { layout, replay, isPaused } from './engine.js';
import { goTo, setStep, stepsLeft, stepCount, setPause, setBlack, replaySlideMotion, setVideos } from './deck.js';
import { slideBox } from './slide-render.js';
import { ui } from './store.js';
import { timing, showReport, reportOpen, closeReport } from './rehearsal.js';
import { planOf } from './pace.js';

export const AUDIENCE = (function(){ try { return new URLSearchParams(location.search).get('view') === 'audience'; } catch(e) { return false; } })();
if (AUDIENCE) document.body.classList.add('audience');

let quizNow = null, aud = null, watchT = 0, clockT = 0, t0 = 0, warnUntil = 0, rehearsing = false;
const fmt = function(s){ s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const send = function(msg){ try { if (aud && !aud.closed) aud.postMessage(Object.assign({ ph: 1 }, msg), '*'); } catch(e) {} };
const active = function(){ return document.body.classList.contains('presenter'); };

/* ---- Pace: each slide's planned time comes from its notes (140 words a minute, plus 10% for
   pauses, at least 15 s); slides without notes get 20 s. No notes at all: no pace label. ---- */
let plan = null;
function makePlan(){ plan = planOf(view.cur.slides); }
function paintPace(t){
  const el = $('pv-pace'); if (!plan){ el.hidden = true; return; }
  const p = plan[view.idx]; if (!p){ el.hidden = true; return; }
  el.hidden = false;
  let txt, cls = '';
  if (t < p.start - 5){ txt = fmt(p.start - t) + ' ahead'; cls = 'ahead'; }
  else if (t <= p.end){ txt = 'On time · ' + fmt(p.end - t) + ' left on this slide'; }
  else { txt = fmt(t - p.end) + ' behind'; cls = 'behind'; }
  el.textContent = txt; el.className = 'pv-pace ' + cls;
}
function tick(){
  const t = (performance.now() - t0) / 1000;
  $('pv-timer').textContent = fmt(t);
  $('pv-clock').textContent = new Date().toTimeString().slice(0, 5);
  paintPace(t);
}

/* ---- The presenter screen ---- */
/* The slide number, and how many clicks are already shown when the slide has some. */
function paintCount(){
  const c = stepCount();
  $('pv-count').innerHTML = (c ? 'Click ' + view.step + ' of ' + c + ' &nbsp;·&nbsp; ' : '') + '<b>' + String(view.idx + 1).padStart(2, '0') + '</b> / ' + String(view.cur.slides.length).padStart(2, '0');
}
function paintSlide(){
  const d = view.cur, i = view.idx, n = d.slides.length;
  paintCount();
  const note = d.slides[i].note || '';
  $('pv-notes-text').textContent = note || 'No notes for this slide.';
  $('pv-notes-text').classList.toggle('empty', !note);
  $('pv-notes').scrollTop = 0;
  const box = $('pv-next'), w = Math.max(160, Math.round(box.clientWidth || 360)), next = d.slides[i + 1];
  const stop = view.quiz && view.quiz.pending() ? view.quiz.range(i) : null;
  if (stop) box.innerHTML = '<div class="pv-end">Quiz: question' + (stop.to - stop.from > 1 ? 's ' + (stop.from + 1) + ' to ' + stop.to : ' ' + stop.to) + '</div>';
  else if (!next) box.innerHTML = '<div class="pv-end">End of the presentation</div>';
  else if (view.user) box.innerHTML = slideBox(d, next, w);
  /* Built-in decks carry their own slide HTML: shown as a still copy, scaled (no 3D). */
  else box.innerHTML = '<div class="pv-mini" style="transform:scale(' + (w / 1920) + ')"><article class="slide is-active">' + next.html + '</article></div>';
  paintPaused(); paintBlack();
  tick();
}
function paintPaused(){ $('pv-paused').hidden = !isPaused(); }
function paintBlack(){ $('pv-black').hidden = !view.black; document.body.classList.toggle('pv-black', !!view.black); }
function state(){ return { type: 'state', id: view.cur ? view.cur.id : '', i: view.idx, step: view.step, paused: isPaused(), black: !!view.black }; }

/* start(true) is a rehearsal: the same presenter screen on this screen alone (no audience window, no
   "Extend" check), and every slide is timed for the report (rehearsal.js). */
function start(rh){
  if (!view.cur || view.mode !== 'deck' || active()) return;
  rehearsing = !!rh;
  if (!rehearsing){
    /* With Windows set to "Duplicate", the projector shows this same screen: the class would read the
       notes. screen.isExtended says if there is a second screen in use (Chrome, Edge, the desktop app). */
    if (screen.isExtended === false && Date.now() > warnUntil){
      warnUntil = Date.now() + 8000;
      ui.toast('Only one screen is in use: the class would see your notes. Press Win+P, choose Extend, then try again. (Click again to open it anyway.)');
      return;
    }
    const url = location.href.split(/[?#]/)[0] + '?view=audience#' + view.cur.id + '-s' + (view.idx + 1);
    aud = window.open(url, 'ph-audience', 'popup,width=1280,height=720');
    if (!aud){ ui.toast('The audience window was blocked. Allow pop-ups for this page, then try again.'); return; }
  }
  document.body.classList.add('presenter'); document.body.classList.toggle('rehearsing', rehearsing); $('pv').hidden = false;
  $('pv-cur-lbl').textContent = rehearsing ? 'Rehearsal · each slide is timed' : 'Now on the projector';
  $('pv-tip').textContent = rehearsing ? 'Esc, or next on the last slide, ends the rehearsal' : 'Keys work in either window';
  makePlan(); t0 = performance.now();
  if (rehearsing) timing.begin(view.cur.slides.length, view.idx);
  layout(); paintSlide(); if (view.quiz) view.quiz.redraw();
  clearInterval(clockT); clockT = setInterval(tick, 500);
  clearInterval(watchT);
  if (!rehearsing) watchT = setInterval(function(){ if (!aud || aud.closed) stop(false); }, 1000);
  if (view.remote) view.remote();
}
/* Back to the normal presenting screen (the audience window was closed, or the deck was left).
   A rehearsal left this way (the Hub button, the deck closed) is dropped, with no report. */
function stop(closeAudience){
  if (closeAudience) send({ type: 'end' });
  clearInterval(clockT); clearInterval(watchT);
  try { if (closeAudience && aud && !aud.closed) aud.close(); } catch(e) {}
  aud = null; rehearsing = false; timing.cancel();
  document.body.classList.remove('presenter', 'pv-black', 'rehearsing'); $('pv').hidden = true; $('pv-next').innerHTML = '';
  if (view.black) setBlack(false);
  layout();
  if (view.remote) view.remote();
}
/* The end of a rehearsal (Esc, or "next" on the last slide): the report opens over the deck. */
function finishRehearsal(){
  const run = timing.end(view.cur, plan);
  stop(false);
  if (run) showReport(view.cur, run, function(){ goTo(0); start(true); });
  else ui.toast('Rehearsal ended. Too short to keep (under 10 seconds).');
}

/* Hooks called by deck.js */
view.pv = {
  slide: function(){ if (active()){ if (rehearsing) timing.mark(view.idx); paintSlide(); send(state()); } },
  step: function(){ if (active()){ paintCount(); send(state()); } },
  pause: function(){ if (active()){ paintPaused(); send(state()); } },
  black: function(){ if (active()){ paintBlack(); send(state()); } },
  replay: function(){ if (active()) send({ type: 'replay' }); },
  /* Pointer and pen (ink.js): what is drawn on the "Now" frame shows on the projector. */
  /* The live quiz (quiz-live.js): the projector draws s; the right answer shows here, in place of the notes. */
  quiz: function(s, info){
    quizNow = s;
    if (!active()) return;
    send({ type: 'quiz', s: s });
    if (!s){ paintSlide(); return; }
    $('pv-notes-text').textContent = info || 'The quiz is on the projector. Next goes on, Back returns to the slide.'; $('pv-notes-text').classList.toggle('empty', !info);
    $('pv-next').innerHTML = '<div class="pv-end">' + ({ lobby: 'Next: start', held: 'Next: continue', question: 'Next: show the answer', answer: 'Next: go on', ranking: 'Next: back to the slides' }[s.phase] || '') + '</div>';
  },
  ink: function(data){ if (active()) send({ type: 'ink', data: data }); },
  video: function(on){ if (active()) send({ type: 'video', on: !!on }); },
  leave: function(){ closeReport(); if (active()) stop(true); }
};

if (!AUDIENCE){
  $('b-pv').addEventListener('click', function(e){ if (e.detail > 0) e.currentTarget.blur(); start(false); });
  $('b-rh').addEventListener('click', function(e){ if (e.detail > 0) e.currentTarget.blur(); start(true); });
  /* Restarting the timer in a rehearsal starts the timing again too. */
  $('pv-timer').addEventListener('click', function(e){ e.currentTarget.blur(); t0 = performance.now(); if (rehearsing) timing.begin(view.cur.slides.length, view.idx); tick(); });
  /* Rehearsal keys, before deck.js sees them: Esc, or "next" on the last slide, ends the rehearsal
     and opens the report. While the report is open, deck keys are held back (it has its own). */
  addEventListener('keydown', function(e){
    if (view.mode !== 'deck' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (reportOpen()) { if (e.key === 'Escape') closeReport(); if (e.key !== 'Tab') e.stopImmediatePropagation(); return; }
    if (!rehearsing || !active()) return;
    const onControl = e.target.closest && e.target.closest('button,a,input,select,textarea,[contenteditable]');
    const next = e.key === 'ArrowRight' || e.key === 'PageDown' || ((e.key === ' ' || e.key === 'Enter') && !onControl);
    if ((e.key === 'Escape' && !document.fullscreenElement && !(view.quiz && view.quiz.on())) || (next && view.idx >= view.cur.slides.length - 1 && stepsLeft() <= 0 && !(view.quiz && (view.quiz.on() || view.quiz.pending())))){
      e.preventDefault(); e.stopImmediatePropagation(); finishRehearsal();
    }
  }, true);
  addEventListener('message', function(e){
    const m = e.data; if (!m || m.ph !== 1 || !aud || e.source !== aud) return;
    if (m.type === 'ready'){ send(state()); if (quizNow) send({ type: 'quiz', s: quizNow }); }
    /* A key or click from the projector window: handled here as if pressed here. */
    else if (m.type === 'key') document.dispatchEvent(new KeyboardEvent('keydown', { key: m.key, bubbles: true }));
  });
  addEventListener('beforeunload', function(){ if (active()) send({ type: 'end' }); });
  /* The next-slide preview is drawn at its box width: redraw it when the window changes size. */
  addEventListener('resize', function(){ if (active()){ paintSlide(); if (view.quiz) view.quiz.redraw(); } });
}

/* ---- The audience window ---- */
const FORWARD = ['ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp', ' ', 'Enter', 'Backspace', 'Home', 'End', 'p', 'P', 'r', 'R', 'b', 'B', 'l', 'L', 'd', 'D', 'c', 'C', 'v', 'V', 'g', 'G', 'q', 'Q', 'm', 'M', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'Escape'];
function toPresenter(key){ try { if (window.opener && !window.opener.closed) window.opener.postMessage({ ph: 1, type: 'key', key: key }, '*'); } catch(e) {} }
export function afterBoot(){
  if (!AUDIENCE) return;
  /* Keys and clicks go to the presenter, which moves both windows (F stays here: full screen). */
  addEventListener('keydown', function(e){
    if (view.mode !== 'deck' || e.metaKey || e.ctrlKey || e.altKey || FORWARD.indexOf(e.key) < 0) return;
    e.preventDefault(); e.stopImmediatePropagation(); toPresenter(e.key);
  }, true);
  addEventListener('click', function(e){
    if (view.mode !== 'deck') return;
    const r = $('stage').getBoundingClientRect();
    e.preventDefault(); e.stopImmediatePropagation();
    toPresenter(e.clientX < r.left + r.width * .35 ? 'ArrowLeft' : 'ArrowRight');
  }, true);
  addEventListener('message', function(e){
    const m = e.data; if (!m || m.ph !== 1 || e.source !== window.opener) return;
    if (m.type === 'state'){
      if (view.cur && m.id === view.cur.id && m.i !== view.idx) goTo(m.i, m.step || 0);
      else if (view.cur && m.id === view.cur.id && (m.step || 0) !== view.step) setStep(m.step || 0);
      if (!!m.paused !== isPaused()) setPause(!!m.paused);
      if (!!m.black !== !!view.black) setBlack(!!m.black);
    }
    else if (m.type === 'replay'){ setPause(false); replay(); replaySlideMotion(); }
    else if (m.type === 'quiz'){ if (view.quiz) view.quiz.remote(m.s); }
    else if (m.type === 'ink'){ if (view.inkRemote) view.inkRemote(m.data); }
    else if (m.type === 'video'){ setVideos(!!m.on); }
    else if (m.type === 'end'){ window.close(); }
  });
  /* Tell the presenter this window is ready: it answers with the slide and the pause state. */
  try { if (window.opener) window.opener.postMessage({ ph: 1, type: 'ready' }, '*'); } catch(e) {}
}
