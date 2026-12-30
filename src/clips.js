/* Your own music for the live quiz (29 Dec 2026): pick a sound file, however long, choose the part you
   want on its sound wave, listen, and keep only that part. The part is saved as a small WAV file in the
   app's own storage and travels with the deck like a picture does (assets.js). */
import { $ } from './util.js';
import { esc } from './store.js';
import { addSound } from './assets.js';

export const CLIP_MAX = 120, CLIP_MIN = 3;
const LENGTHS = [10, 20, 30, 45, 60, 90, 120], FILE_MAX = 400e6, LONGEST = 75 * 60, RATE = 32000;
let st = null;   // the window that is open: { buf, start, len, peaks, ctx, src, watch, done, toast }

const clock = function(s){ s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 9.95 ? '0' : '') + r.toFixed(1); };

/* How long the file lasts, before decoding all of it: a long one is decoded at a lower rate. */
function lengthOf(file){
  return new Promise(function(res){
    const u = URL.createObjectURL(file), a = new Audio();
    const done = function(v){ URL.revokeObjectURL(u); res(v); };
    a.preload = 'metadata'; a.onloadedmetadata = function(){ done(isFinite(a.duration) ? a.duration : 0); }; a.onerror = function(){ done(-1); };
    setTimeout(function(){ done(0); }, 8000); a.src = u;
  });
}
/* 16-bit WAV: every browser can read it back, and no encoder is needed. */
export function wav(channels, rate){
  const n = channels[0].length, c = channels.length, out = new DataView(new ArrayBuffer(44 + n * c * 2));
  const txt = function(at, s){ for (let i = 0; i < s.length; i++) out.setUint8(at + i, s.charCodeAt(i)); };
  txt(0, 'RIFF'); out.setUint32(4, 36 + n * c * 2, true); txt(8, 'WAVE'); txt(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, c, true);
  out.setUint32(24, rate, true); out.setUint32(28, rate * c * 2, true); out.setUint16(32, c * 2, true); out.setUint16(34, 16, true); txt(36, 'data'); out.setUint32(40, n * c * 2, true);
  let at = 44;
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++){ const v = Math.max(-1, Math.min(1, channels[k][i])); out.setInt16(at, v < 0 ? v * 32768 : v * 32767, true); at += 2; }
  return new Blob([out.buffer], { type: 'audio/wav' });
}
/* The chosen part, with a very short fade at both ends so it never clicks. */
async function cut(buf, start, len){
  const c = Math.min(2, buf.numberOfChannels), off = new window.OfflineAudioContext(c, Math.ceil(len * RATE), RATE), src = off.createBufferSource(), g = off.createGain();
  src.buffer = buf; g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(1, .03); g.gain.setValueAtTime(1, Math.max(.03, len - .08)); g.gain.linearRampToValueAtTime(0, len);
  src.connect(g).connect(off.destination); src.start(0, start, len);
  const out = await off.startRendering(), ch = [];
  for (let k = 0; k < c; k++) ch.push(out.getChannelData(k));
  return wav(ch, RATE);
}

function peaksOf(buf, n){
  const d = buf.getChannelData(0), out = new Float32Array(n), step = d.length / n;
  for (let i = 0; i < n; i++){ let m = 0; const end = Math.min(d.length, Math.floor((i + 1) * step)), jump = Math.max(1, Math.floor(step / 400)); for (let j = Math.floor(i * step); j < end; j += jump) m = Math.max(m, Math.abs(d[j])); out[i] = m; }
  const top = out.reduce(function(a, b){ return Math.max(a, b); }, .001);
  return out.map(function(v){ return v / top; });
}
function draw(){
  const cv = $('cut-wave'); if (!cv || !st || !st.buf) return;
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, dur = st.buf.duration, css = getComputedStyle(cv);
  const on = css.getPropertyValue('--accent').trim() || '#88aaff', off = css.getPropertyValue('--dim').trim() || '#55607a';
  x.clearRect(0, 0, W, H);
  const a = st.start / dur * W, b = (st.start + st.len) / dur * W;
  x.fillStyle = on; x.globalAlpha = .16; x.fillRect(a, 0, Math.max(3, b - a), H); x.globalAlpha = 1;
  for (let i = 0; i < st.peaks.length; i++){ const px = i / st.peaks.length * W, h = Math.max(2, st.peaks[i] * (H - 16)); x.fillStyle = px >= a && px <= b ? on : off; x.fillRect(px, (H - h) / 2, Math.max(1, W / st.peaks.length - 1), h); }
  x.fillStyle = on; x.fillRect(a - 2, 0, 4, H); x.fillRect(Math.min(W - 4, b - 2), 0, 4, H);
  if (st.src){ const p = a + (st.ctx.currentTime - st.at) / dur * W; x.fillStyle = '#fff'; x.fillRect(Math.min(p, b), 0, 2, H); }
  $('cut-from').textContent = clock(st.start); $('cut-to').textContent = clock(st.start + st.len); $('cut-len').textContent = Math.round(st.len * 10) / 10 + ' s';
  cv.setAttribute('aria-valuenow', Math.round(st.start)); cv.setAttribute('aria-valuetext', 'from ' + clock(st.start) + ' to ' + clock(st.start + st.len));
  document.querySelectorAll('[data-cutlen]').forEach(function(btn){ btn.setAttribute('aria-pressed', Math.abs(+btn.dataset.cutlen - st.len) < .05); });
}
function setPart(start, len){
  const dur = st.buf.duration;
  st.len = Math.max(Math.min(CLIP_MIN, dur), Math.min(len, CLIP_MAX, dur));
  st.start = Math.max(0, Math.min(start, dur - st.len));
  hush(); draw();
}
function hush(){ if (st && st.src){ try { st.src.onended = null; st.src.stop(); } catch(e) {} st.src = null; cancelAnimationFrame(st.raf); const b = $('cut-play'); if (b) b.textContent = 'Listen to this part'; } }
function play(){
  if (st.src){ hush(); draw(); return; }
  if (!st.ctx) st.ctx = new window.AudioContext();
  st.ctx.resume();
  const src = st.ctx.createBufferSource(); src.buffer = st.buf; src.connect(st.ctx.destination);
  st.at = st.ctx.currentTime; src.start(0, st.start, st.len); st.src = src;
  src.onended = function(){ hush(); draw(); };
  $('cut-play').textContent = 'Stop';
  const tick = function(){ if (!st || !st.src) return; draw(); st.raf = requestAnimationFrame(tick); }; tick();
}
/* Drag the middle to move the part, an edge to make it longer or shorter; a press elsewhere starts it there. */
function wire(cv){
  let mode = '', grab = 0;
  const time = function(e){ const r = cv.getBoundingClientRect(); return (e.clientX - r.left) / r.width * st.buf.duration; };
  cv.addEventListener('pointerdown', function(e){
    const r = cv.getBoundingClientRect(), t = time(e), near = 12 / r.width * st.buf.duration, a = st.start, b = st.start + st.len;
    mode = Math.abs(t - b) < near ? 'end' : Math.abs(t - a) < near ? 'start' : 'move';
    if (mode === 'move'){ grab = t > a && t < b ? t - a : 0; if (!(t > a && t < b)) setPart(t, st.len); }
    cv.setPointerCapture(e.pointerId); e.preventDefault(); cv.focus();
  });
  cv.addEventListener('pointermove', function(e){
    if (!mode) return;
    const t = Math.max(0, Math.min(st.buf.duration, time(e)));
    if (mode === 'move') setPart(t - grab, st.len);
    else if (mode === 'end') setPart(st.start, Math.max(CLIP_MIN, t - st.start));
    else { const end = st.start + st.len, from = Math.max(0, end - CLIP_MAX, Math.min(t, end - CLIP_MIN)); setPart(from, end - from); }
  });
  const up = function(){ mode = ''; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('keydown', function(e){
    const big = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight'){ e.preventDefault(); e.stopPropagation(); setPart(st.start + (e.key === 'ArrowRight' ? big : -big), st.len); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown'){ e.preventDefault(); e.stopPropagation(); setPart(st.start, st.len + (e.key === 'ArrowUp' ? 1 : -1)); }
  });
}
function body(inner){ $('dlg-body').innerHTML = '<div class="cut"><h3>Your own music</h3>' + inner + '</div>'; }
export function closeCutter(){
  if (!st) return;
  hush(); clearInterval(st.watch); if (st.ctx) st.ctx.close(); st = null;
}
function shut(){ closeCutter(); $('dlg').hidden = true; }
function pickScreen(message){
  body((message ? '<p class="cut-err" role="alert">' + esc(message) + '</p>' : '') +
    '<p>Choose a sound file (MP3, WAV, M4A, OGG). It can be long: you keep only the part you want, up to 2 minutes.</p>' +
    '<div class="actions"><button type="button" class="btn btn-ghost" data-cut="close">Cancel</button><label class="btn btn-primary">Choose a file<input type="file" id="cut-file" accept="audio/*,video/mp4,.mp3,.wav,.m4a,.ogg,.aac,.flac" hidden></label></div>');
}
async function read(file){
  const mine = st;
  if (file.size > FILE_MAX) return pickScreen('That file is over 400 MB. Cut it shorter first.');
  body('<p role="status">Reading the sound… a long file can take a moment.</p>');
  const secs = await lengthOf(file);
  if (st !== mine) return;
  if (secs > LONGEST) return pickScreen('That file is over 75 minutes. Cut it shorter first.');
  let buf;
  try {
    const off = new window.OfflineAudioContext(2, 1, secs > 15 * 60 ? 22050 : RATE);
    buf = await off.decodeAudioData(await file.arrayBuffer());
  } catch(e){ if (st === mine) pickScreen('This file could not be read as sound. Try an MP3 or a WAV.'); return; }
  if (st !== mine) return;
  if (buf.duration < CLIP_MIN) return pickScreen('That sound is shorter than ' + CLIP_MIN + ' seconds.');
  st.buf = buf; st.peaks = peaksOf(buf, 420); st.start = 0; st.len = Math.min(30, buf.duration);
  const name = file.name.replace(/\.[a-z0-9]{2,4}$/i, '').slice(0, 30);
  body('<p>Drag the bright part to where you want it. Drag its edges to make it longer or shorter. Arrow keys move it by 1 second (10 with Shift).</p>' +
    '<canvas id="cut-wave" width="1100" height="150" tabindex="0" role="slider" aria-label="The part of the sound to keep" aria-valuemin="0" aria-valuemax="' + Math.round(buf.duration) + '"></canvas>' +
    '<div class="cut-times"><span>From <b id="cut-from"></b></span><span>To <b id="cut-to"></b></span><span>Length <b id="cut-len"></b></span><span>Whole file ' + clock(buf.duration) + '</span></div>' +
    '<div class="ed-chips">' + LENGTHS.filter(function(l){ return l < buf.duration; }).map(function(l){ return '<button type="button" data-cutlen="' + l + '">' + l + ' s</button>'; }).join('') + '</div>' +
    '<label class="cut-name">Name<input type="text" id="cut-name" maxlength="30" value="' + esc(name) + '" autocomplete="off"></label>' +
    '<div class="actions"><button type="button" class="btn btn-ghost" data-cut="close">Cancel</button><button type="button" class="btn btn-ghost" id="cut-play" data-cut="play">Listen to this part</button><button type="button" class="btn btn-primary" data-cut="save">Keep this part</button></div>');
  wire($('cut-wave')); draw(); $('cut-wave').focus();
}
async function save(){
  const mine = st, name = ($('cut-name').value || '').trim() || 'My music', len = Math.round(st.len * 10) / 10;
  hush();
  const btn = document.querySelector('[data-cut="save"]'); btn.disabled = true; btn.textContent = 'Saving…';
  try {
    const id = await addSound(await cut(st.buf, st.start, st.len));
    if (st !== mine) return;
    const done = st.done; shut(); done({ id: id, name: name, dur: len });
  } catch(e){ if (st === mine){ btn.disabled = false; btn.textContent = 'Keep this part'; st.toast('The part could not be saved: ' + (e && e.message ? e.message : e)); } }
}
/* done({ id, name, dur }) is called once a part is kept. */
export function openCutter(done, toast){
  closeCutter();
  st = { done: done, toast: toast };
  pickScreen(''); $('dlg').hidden = false;
  /* The window can also be closed by Escape or a press outside: stop the sound then. */
  st.watch = setInterval(function(){ if ($('dlg').hidden) closeCutter(); }, 250);
}
$('dlg').addEventListener('click', function(e){
  if (!st) return;
  const len = e.target.closest('[data-cutlen]'); if (len){ setPart(st.start, +len.dataset.cutlen); return; }
  const b = e.target.closest('[data-cut]'); if (!b) return;
  if (b.dataset.cut === 'close') shut(); else if (b.dataset.cut === 'play') play(); else save();
});
$('dlg').addEventListener('change', function(e){ if (st && e.target.id === 'cut-file' && e.target.files.length) read(e.target.files[0]); });
