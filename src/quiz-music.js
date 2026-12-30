/* The live quiz's music (27 Dec 2026): ten tracks of our own, made for a timer. Each exists in 20, 30,
   45, 60, 90 and 120 s, with the same speed all along and a warning before the end; other times are cut from them
   so that the end of the track is always the end of the question. When a question closes early, the
   music closes too, with its own short ending, as loud as it was and in the same key.
   It plays on the presenter's computer only. src/music-data.json is made by tools/build-music.py;
   the website loads it as a separate file (VITE_MUSIC_URL), everything else carries it inside. */
import { QUIZ_TRACKS } from './quiz.js';
import { assetBlob } from './assets.js';
let ctx = null, master = null, data = null, cur = null, ending = null, wanted = 0, hearing = '';
let vol = .8, mute = false;
try { const v = JSON.parse(localStorage.getItem('ph-quiz-sound') || 'null'); if (v){ vol = Math.max(0, Math.min(1, +v.vol || 0)); mute = !!v.mute; } } catch(e) {}
const bufs = {};
function files(){
  if (!data) data = (import.meta.env.VITE_MUSIC_URL ? fetch(import.meta.env.VITE_MUSIC_URL).then(function(r){ return r.json(); }) : import('./music-data.json').then(function(m){ return m.default; })).catch(function(e){ data = null; throw e; });
  return data;
}
function sound(){
  if (!ctx){ ctx = new window.AudioContext(); master = ctx.createGain(); master.gain.value = mute ? 0 : vol * vol; master.connect(ctx.destination); }
  if (ctx.state === 'suspended') ctx.resume();
}
function load(key){
  if (!bufs[key]) bufs[key] = files().then(function(d){ return ctx.decodeAudioData(Uint8Array.from(atob(d.sound[key]), function(c){ return c.charCodeAt(0); }).buffer); }).catch(function(e){ delete bufs[key]; throw e; });
  return bufs[key];
}
/* Which pieces make a question of T seconds: { len, from, at, dur }. Up to two minutes it is one track, or
   the end of the next longer one; past that, calm parts of the minute come before the two minutes. */
const LENS = [20, 30, 45, 60, 90, 120], MAX = 120;
export function pieces(T){
  if (T <= MAX){ const len = LENS.find(function(l){ return l >= T; }); return [{ len: len, from: len - T, at: 0, dur: T }]; }
  const out = [], lead = T - MAX;
  for (let at = 0, d = lead % 30 || 30; at < lead; at += d, d = 30) out.push({ len: 60, from: 30 - d, at: at, dur: d });
  out.push({ len: MAX, from: 0, at: lead, dur: MAX });
  return out;
}
/* The track of question i: its own, or the quiz's; 'auto' takes a different one each time. */
export function trackOf(quiz, q, i){
  const t = q.music || quiz.music || 'auto';
  return t === 'off' ? '' : t === 'auto' ? QUIZ_TRACKS[(i * 3) % QUIZ_TRACKS.length][0] : t;
}
function voice(buffer, gain, when, from, dur, rate, soft){
  const src = ctx.createBufferSource(), low = ctx.createBiquadFilter(), g = ctx.createGain(), at = Math.max(when, ctx.currentTime);
  src.buffer = buffer; src.playbackRate.value = rate || 1; low.type = 'lowpass'; low.frequency.value = 20000;
  if (soft){ g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + .05); } else g.gain.value = gain;
  src.connect(low).connect(g).connect(master);
  if (dur) src.start(at, from, dur); else src.start(at, from);
  return { src: src, low: low, g: g, at: at };
}
/* The music closes like a door: darker and quieter, never cut. */
function fade(v, sec){
  const t = ctx.currentTime;
  try {
    if (v.at > t + .02){ v.src.stop(); return; }
    v.low.frequency.setValueAtTime(9000, t); v.low.frequency.exponentialRampToValueAtTime(250, t + sec);
    v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + sec);
    v.src.stop(t + sec + .02);
  } catch(e) {}
}
function power(b, from, to){
  let e = 0, n = 0; const d = b.getChannelData(0);
  for (let i = Math.max(0, from * b.sampleRate | 0), z = Math.min(d.length, to * b.sampleRate | 0); i < z; i++){ e += d[i] * d[i]; n++; }
  return Math.sqrt(e / Math.max(1, n));
}
/* Your own music (clips.js): the part is played from its start, again if the question lasts longer, and
   fades as the time ends. */
const isClip = function(t){ return /^a[0-9a-f]{8,64}$/.test(t); };
function clip(id){
  if (!bufs[id]) bufs[id] = assetBlob(id).then(function(v){ if (!v) throw new Error('gone'); return v.blob.arrayBuffer(); }).then(function(a){ return ctx.decodeAudioData(a); }).catch(function(e){ delete bufs[id]; throw e; });
  return bufs[id];
}
function playClip(me, mine, T){
  clip(me.track).then(function(b){
    if (mine !== wanted) return;
    const zero = ctx.currentTime + (me.startAt - Date.now()) / 1000, end = zero + T, at = Math.max(zero, ctx.currentTime), late = Math.max(0, ctx.currentTime - zero);
    if (late >= T) return;
    const src = ctx.createBufferSource(), low = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = b; src.loop = true; low.type = 'lowpass'; low.frequency.value = 20000;
    g.gain.setValueAtTime(1, at); g.gain.setValueAtTime(1, Math.max(at, end - .8)); g.gain.linearRampToValueAtTime(0, end);
    src.connect(low).connect(g).connect(master); src.start(at, late % b.duration); src.stop(end + .05);
    me.voices.push({ src: src, low: low, g: g, at: at });
  }).catch(function(){ /* Removed or unreadable: the question stays quiet. */ });
}
/* startAt: when the track's first second is (ms, Date.now() time); it can be past (coming back). */
function play(key, track, T, startAt){
  const mine = ++wanted, me = cur = { key: key, track: track, T: T, startAt: startAt, voices: [], bufs: {}, end: null }, ps = pieces(T);
  sound(); if (ending){ fade(ending, .15); ending = null; }
  if (isClip(track)){ playClip(me, mine, T); return; }
  const need = Array.from(new Set(ps.map(function(p){ return p.len; })));
  Promise.all(need.map(function(l){ return load(track + '-' + l).then(function(b){ me.bufs[l] = b; }); }).concat(load('end-' + track).then(function(b){ me.end = b; }), files().then(function(d){ me.keys = d.keys; }))).then(function(){
    if (mine !== wanted) return;
    const zero = ctx.currentTime + (startAt - Date.now()) / 1000;
    ps.forEach(function(p, i){
      const late = ctx.currentTime - (zero + p.at), skip = Math.max(0, late); if (skip >= p.dur) return;
      me.voices.push(voice(me.bufs[p.len], 1, zero + p.at + skip, p.from + skip, p.dur - skip, 1, skip > 0 || p.from > 0 || i > 0));
    });
  }).catch(function(){ /* No music for this question: it stays quiet, and is not asked for again. */ });
}
/* Tracks whose ending waits for their next beat (seconds), so that it never falls out of rhythm. */
const BEAT = { '01': .5 };
function peak(b, from, to){
  let m = 0; const d = b.getChannelData(0);
  for (let i = Math.max(0, from * b.sampleRate | 0), z = Math.min(d.length, to * b.sampleRate | 0); i < z; i++) m = Math.max(m, Math.abs(d[i]));
  return m;
}
/* closed: the question is over, so the music ends properly; otherwise it only fades. */
function stop(closed){
  const me = cur; if (!me) return;
  wanted++; cur = null;
  const t = (Date.now() - me.startAt) / 1000, soon = closed && me.end && me.voices.length && t > .3 && t < me.T - 1.1;
  let level = 1, rate = 1, wait = 0;
  if (soon){
    const p = pieces(me.T).filter(function(x){ return x.at <= t; }).pop(), s = p.from + t - p.at, k = (me.keys && me.keys[me.track + '-' + p.len]) || [];
    const key = k.filter(function(x){ return x[0] <= s; }).pop(); rate = Math.pow(2, (key ? key[1] : 0) / 12);
    level = Math.min(1, Math.max(.15, power(me.bufs[p.len], s - 1.2, s) / power(me.end, 0, .8)));
    /* Never a louder hit than the music it closes. */
    level = Math.min(level, .85 * peak(me.bufs[p.len], s - 1.2, s) / (peak(me.end, 0, me.end.duration) || 1));
    const b = BEAT[me.track]; if (b) wait = Math.ceil(s / b) * b - s;
  }
  me.voices.forEach(function(v){ fade(v, soon ? wait + .4 : .5); });
  if (soon) ending = voice(me.end, level, ctx.currentTime + wait, 0, 0, rate);
}
/* The quiz says what should sound now: { key, track, time, opensAt }, or null and why. */
export function followMusic(want, closed){
  if (hearing && want) listenTo('');
  if (want && want.track){ if (!cur || cur.key !== want.key){ stop(false); play(want.key, want.track, want.time, want.opensAt); } }
  else if (cur && !hearing) stop(closed);
}
/* In the editor: hear a track; the same one again, or '', stops it. */
export function listenTo(track){
  const same = hearing === track; hearing = '';
  stop(false); if (!track || same) return '';
  play('listen', track, 20, Date.now() + 60); hearing = track;
  const mine = wanted; setTimeout(function(){ if (hearing === track && wanted === mine){ hearing = ''; cur = null; } }, 20500);
  return track;
}
export function musicVolume(){ return { vol: vol, mute: mute }; }
export function setMusicVolume(v, m){
  if (v != null){ vol = Math.max(0, Math.min(1, v)); mute = false; } if (m != null) mute = m;
  if (ctx) master.gain.setTargetAtTime(mute ? 0 : vol * vol, ctx.currentTime, .03);
  try { localStorage.setItem('ph-quiz-sound', JSON.stringify({ vol: vol, mute: mute })); } catch(e) {}
}
/* For the tests. */
export function musicNow(){ return cur ? { track: cur.track, playing: cur.voices.length, at: (Date.now() - cur.startAt) / 1000 } : ending ? { ending: true } : null; }
