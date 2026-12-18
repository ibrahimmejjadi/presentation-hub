/* Phone remote, the page side (feature 2 after Phase 4). Desktop app only: the server is in
   electron/remote.cjs. The "Phone" button while presenting opens the pairing window: a QR code (the
   address with the key), the address to type, the 4-digit code, and whether a phone is connected.
   The phone gets the slide, its title and notes, the next title, black / pause, the time since
   presenting started and the pace plan; its buttons arrive here as the same keys as the keyboard,
   so presenter view, rehearsal and black screen behave exactly as with a clicker.
   Closing the window keeps the remote on; "Turn off" or quitting the app stops it. */
import { $ } from './util.js';
import { view } from './view.js';
import { isPaused } from './engine.js';
import { planOf } from './pace.js';
import { qrSvg } from './qr.js';
import { titleOf } from './rehearsal.js';
import { AUDIENCE } from './presenter.js';
import { EXPORTING } from './export.js';

const R = window.desktop && window.desktop.remote;
const ON = !!R && !AUDIENCE && !EXPORTING;
let status = { on: false }, chosen = '', open = false, startedAt = 0, plan = null, planOf_ = null, pushT = 0, lastFocus = null, busy = false;

/* ---- State for the phone ---- */
function state(){
  if (view.mode !== 'deck' || !view.cur){ startedAt = 0; return { presenting: false }; }
  if (!startedAt) startedAt = performance.now();
  const d = view.cur, i = view.idx, s = d.slides[i], nx = d.slides[i + 1];
  if (planOf_ !== d.slides){ plan = planOf(d.slides); planOf_ = d.slides; }
  return { presenting: true, deck: d.title || '', i: i, n: d.slides.length, title: titleOf(s, i), note: s.note || '',
    next: nx ? titleOf(nx, i + 1) : '', black: !!view.black, paused: isPaused(),
    rehearsing: document.body.classList.contains('rehearsing'),
    elapsed: (performance.now() - startedAt) / 1000, plan: plan && plan[i] ? { start: plan[i].start, end: plan[i].end } : null };
}
/* Called by deck.js after each change (slide, black, pause, leaving). The state is sent once the
   current change has finished (leaving the deck sets the hub after this hook), as a microtask: a
   timer would be slowed down by the browser when the window is in the background. */
function push(){
  if (pushT) return;
  pushT = 1;
  Promise.resolve().then(function(){ pushT = 0; const s = state(); if (status.on) R.sendState(s); });
}

/* ---- The Phone button and the pairing window ---- */
function paintButton(){
  const b = $('b-remote'); if (!b) return;
  b.classList.toggle('on', !!status.on);
  b.classList.toggle('linked', !!(status.on && status.phone));
  b.title = status.on ? (status.phone ? 'Phone remote: ' + status.phone + ' connected' : 'Phone remote: on, no phone yet') : 'Phone remote: control the slides from your phone';
}
function el(tag, cls, text){ const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function render(){
  const box = $('remote'); box.textContent = '';
  const w = el('div', 'rm-dlg');
  const h = el('h2', null, 'Phone remote'); h.id = 'remote-title'; w.appendChild(h);
  const ips = (status.ips || []).filter(function(a){ return a && typeof a.ip === 'string'; });
  if (!ips.some(function(a){ return a.ip === chosen; })) chosen = ips.length ? ips[0].ip : '';
  if (status.error || !status.on || !ips.length){
    w.appendChild(el('p', 'rm-msg', status.error ? 'The remote could not start: ' + status.error + '.' :
      !status.on ? 'The remote is off.' : 'This laptop is not on a network. Connect it to a Wi-Fi (the same one as your phone), then open this again.'));
  } else {
    const url = 'http://' + chosen + ':' + status.port + '/';
    const qr = el('div', 'rm-qr'); qr.innerHTML = qrSvg(url + '#k=' + status.key); w.appendChild(qr);
    const steps = el('div', 'rm-steps');
    const step = function(n, nodes){ const s = el('div', 'rm-step'); s.appendChild(el('b', 'rm-n', String(n))); const d = el('div'); nodes.forEach(function(x){ d.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); }); s.appendChild(d); steps.appendChild(s); };
    step(1, ['Connect your phone to the ', el('strong', null, 'same Wi-Fi'), ' as this laptop.']);
    step(2, ['Scan the code with the phone camera. Or type this address in the phone browser:', el('br'), el('span', 'rm-addr', url)]);
    step(3, ['If it asks, type this code on the phone:', el('br'), el('span', 'rm-code', status.code)]);
    /* The laptop may have several networks (virtual ones too): the likely Wi-Fi is first, and the
       others can be picked if the phone cannot open the address. */
    if (ips.length > 1){
      const other = el('div', 'rm-other');
      other.appendChild(el('span', null, 'Phone cannot open it? Try another network of this laptop:'));
      ips.forEach(function(a){
        if (a.ip === chosen) return;
        const b = el('button', 'rm-net', a.name + ' · ' + a.ip); b.type = 'button';
        b.addEventListener('click', function(){ chosen = a.ip; render(); });
        other.appendChild(b);
      });
      steps.appendChild(other);
    }
    w.appendChild(steps);
  }
  const st = el('div', 'rm-status');
  st.appendChild(el('span', 'rm-dot' + (status.phone ? ' on' : '')));
  st.appendChild(el('span', null, status.phone ? 'Phone connected · ' + status.phone : status.on ? 'Waiting for your phone...' : 'Off'));
  st.appendChild(el('span', 'rm-grow'));
  if (status.on){ const off = el('button', 'rm-btn', 'Turn off'); off.type = 'button'; off.addEventListener('click', turnOff); st.appendChild(off); }
  const close = el('button', 'rm-btn primary', 'Close'); close.type = 'button'; close.addEventListener('click', closeRemote); st.appendChild(close);
  w.appendChild(st);
  w.appendChild(el('p', 'rm-note', 'It keeps working after you close this window, and stops with Turn off or when you close the app. One phone at a time; a new code every time it is turned on; only on this Wi-Fi. The first time, Windows may ask to allow Presentation Hub on private networks: choose Allow. Some school or public Wi-Fi blocks phones from reaching laptops: then use the keyboard.'));
  box.appendChild(w);
  close.focus();
}
async function openRemote(){
  if (!ON || busy) return;
  busy = true;
  try { if (!status.on) status = await R.start(); else status = await R.info(); }
  catch(e){ status = { on: false, error: e && e.message ? e.message : 'unknown error' }; }
  busy = false;
  lastFocus = document.activeElement;
  open = true; $('remote').hidden = false; render(); paintButton(); push();
}
export function closeRemote(){
  if (!open) return;
  open = false; $('remote').hidden = true; $('remote').textContent = '';
  try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch(e) {}
}
async function turnOff(){ status = await R.stop(); paintButton(); if (open) render(); }

if (ON){
  view.remote = push;
  $('b-remote').hidden = false;
  $('b-remote').addEventListener('click', function(e){ if (e.detail > 0) e.currentTarget.blur(); openRemote(); });
  R.onStatus(function(s){ const was = status.phone; status = s || { on: false }; paintButton(); if (open) render(); if (status.phone && !was) push(); });
  /* A tap on the phone is the same key as on the keyboard (presenter view, rehearsal, black screen). */
  R.onCommand(function(c){
    if (view.mode !== 'deck') return;
    const key = { next: 'ArrowRight', prev: 'ArrowLeft', black: 'b', pause: 'p' }[c]; if (!key) return;
    if (open) closeRemote();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: key, bubbles: true, cancelable: true }));
  });
  /* While the window is open, Esc closes it and the deck keys wait. */
  addEventListener('keydown', function(e){
    if (!open) return;
    if (e.key === 'Escape') closeRemote();
    if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ') e.stopImmediatePropagation();
  }, true);
  /* The timer on the phone runs from when presenting starts, even before the remote is on. */
  push();
}
