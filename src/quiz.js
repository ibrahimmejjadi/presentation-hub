/* Live quiz (part 1, 26 Dec 2026): the questions, the stops in a deck, and the rules of the game.
   Nothing here touches the page, so the same rules serve the big screen, the phones and the tests.

   In a deck:
     A quiz lives in its own item (deck.quizOnly); a presentation only names it (deck.quizRef).
   deck.quiz   { speed, questions: [{ id, type: 'choice' | 'tf', text, answers: [{ t, ok }], time, why, img }] }
     slide.quiz  { n }   a stop after this slide: play the next n questions (0: all that are left)
   Stops take the questions in order: the first stop the first ones, the next stop goes on from there.
   Unfinished questions are kept while writing, but never played (playable()). */
import { POWER_IDS, POWERS_ON, drawPower } from './quiz-powers.js';
const clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };
const str = function(v, n){ return String(v == null ? '' : v).replace(/\s+/g, ' ').slice(0, n); };
const okId = function(v){ return typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v) && !(v in Object.prototype); };
export const Q_MAX = 100, A_MAX = 4, TEXT_MAX = 200, ANS_MAX = 90, WHY_MAX = 240, NAME_MAX = 20;
export const TIMES = [10, 20, 30, 45, 60, 90, 120];
/* The music's tracks (quiz-music.js). A quiz has one of them, 'auto' or 'off'; a question can have its own. */
export const QUIZ_TRACKS = [['01', 'Clock'], ['02', 'Secret agent'], ['03', '8-bit game'], ['04', 'Electro'], ['05', 'TV show A'], ['06', 'TV show B'], ['07', 'Old clock and piano A'], ['08', 'Old clock and piano B'], ['09', 'Harp A'], ['10', 'Harp B']];
const isTrack = function(t){ return QUIZ_TRACKS.some(function(x){ return x[0] === t; }); };
let made = 0;
export function qid(){ return 'q-' + Date.now().toString(36) + (made++).toString(36) + Math.random().toString(36).slice(2, 7); }

/* ================= The questions ================= */
export function newQuestion(type, fr){
  return type === 'tf' ? { id: qid(), type: 'tf', text: '', time: 20, answers: [{ t: fr ? 'Vrai' : 'True', ok: true }, { t: fr ? 'Faux' : 'False', ok: false }] }
    : { id: qid(), type: 'choice', text: '', time: 20, answers: [{ t: '', ok: true }, { t: '', ok: false }, { t: '', ok: false }, { t: '', ok: false }] };
}
/* A part of your own music is named by its stored id (assets.js). */
const isClip = function(t){ return typeof t === 'string' && /^a[0-9a-f]{8,64}$/.test(t); };
export const CLIPS_MAX = 12;
function normClips(l){
  const seen = {};
  return (Array.isArray(l) ? l : []).filter(function(c){ return c && isClip(c.id) && !seen[c.id] && (seen[c.id] = 1); }).slice(0, CLIPS_MAX).map(function(c){ return { id: c.id, name: str(c.name, 30).trim() || 'My music', dur: clamp(+c.dur || 10, 1, 120) }; });
}
function normQuestion(q){
  if (!q || typeof q !== 'object') return null;
  const type = q.type === 'tf' ? 'tf' : 'choice';
  const o = { id: okId(q.id) ? q.id : qid(), type: type, text: str(q.text, TEXT_MAX), time: Math.round(clamp(+q.time || 20, 5, 300)),
    answers: (Array.isArray(q.answers) ? q.answers : []).slice(0, type === 'tf' ? 2 : A_MAX).map(function(a){ return { t: str(a && a.t, ANS_MAX), ok: !!(a && a.ok === true) }; }) };
  while (o.answers.length < 2) o.answers.push({ t: '', ok: false });
  if (q.why) o.why = str(q.why, WHY_MAX);
  if (okId(q.img)) o.img = q.img;
  /* A second picture, shown with the answer. */
  if (okId(q.aimg)) o.aimg = q.aimg;
  if (q.music === 'off' || isTrack(q.music) || isClip(q.music)) o.music = q.music;
  return o;
}
export function normQuiz(z){
  if (!z || typeof z !== 'object' || !Array.isArray(z.questions)) return null;
  const seen = {}, list = z.questions.slice(0, Q_MAX).map(normQuestion).filter(Boolean);
  list.forEach(function(q){ if (seen[q.id]) q.id = qid(); seen[q.id] = 1; });
  const powers = Array.isArray(z.powers) ? POWER_IDS.filter(function(p){ return z.powers.indexOf(p) >= 0; }) : POWERS_ON;
  if (!list.length) return null;
  const out = { mode: z.mode === 'powers' ? 'powers' : 'classic', powers: powers.slice(), speed: z.speed !== false, auto: z.auto !== false, music: z.music === 'off' || isTrack(z.music) || isClip(z.music) ? z.music : 'auto', questions: list };
  const clips = normClips(z.clips); if (clips.length) out.clips = clips;
  return out;
}
/* The quiz a deck plays: its own, or the one it points to. store.js says where to find the others. */
let find = function(){ return null; };
export function setQuizFinder(f){ find = f; }
export function quizOf(d){
  if (!d) return undefined;
  /* The linked quiz wins over a copy left inside (a file read from a folder, before it is moved out). */
  if (d.quizRef && !d.quizOnly){ const q = find(d.quizRef); if (q) return q.quiz; }
  return d.quiz;
}
export function normStop(s){ return s && typeof s === 'object' && typeof s.n === 'number' && isFinite(s.n) ? { n: Math.round(clamp(s.n, 0, Q_MAX)) } : null; }

/* What still misses before a question can be played, in plain words; '' when it is ready. */
export function missing(q){
  const full = q.answers.filter(function(a){ return a.t.trim(); });
  if (!q.text.trim()) return 'Write the question';
  if (full.length < 2) return 'Write at least two answers';
  if (!full.some(function(a){ return a.ok; })) return 'Mark the right answer';
  if (full.every(function(a){ return a.ok; })) return 'At least one answer must be wrong';
  return '';
}
/* The questions that can be played, without their empty answers. */
export function playable(quiz){
  return quiz ? quiz.questions.filter(function(q){ return !missing(q); }).map(function(q){ return Object.assign({}, q, { answers: q.answers.filter(function(a){ return a.t.trim(); }) }); }) : [];
}
/* For each slide: { from, to } (question numbers from 0, to not included) when a stop follows it. */
export function stopRanges(deck){
  const n = playable(quizOf(deck)).length; let at = 0;
  return deck.slides.map(function(s){
    if (!s.quiz || at >= n) return null;
    const from = at; at = s.quiz.n ? Math.min(n, at + s.quiz.n) : n;
    return { from: from, to: at };
  });
}

/* ================= Questions as text =================
   One question, then its answers; an empty line between questions:
     Which level is the most serious?
     [ ] Level 7
     [x] Level 0
     time: 30
     because: 0 is an emergency
   "answer: true" (or vrai, false, faux) in place of the answers makes a true or false question. */
export function parseQuestions(text, fr){
  const out = [], problems = [];
  const blocks = String(text || '').replace(/\r/g, '').split(/\n[ \t]*\n+/);
  let cur = null;
  const flush = function(){
    if (!cur) return;
    const q = cur; cur = null;
    if (!q.text && !q.answers.length) return;
    if (!q.answers.length) return problems.push('No answers under: ' + (q.text || '(no text)').slice(0, 60));
    if (q.answers.length > A_MAX){ problems.push('More than ' + A_MAX + ' answers, the last ones were left out: ' + q.text.slice(0, 60)); q.answers = q.answers.slice(0, A_MAX); }
    const n = normQuestion(q), m = missing(n);
    if (m) problems.push(m + ': ' + (n.text || '(no text)').slice(0, 60));
    if (out.length < Q_MAX) out.push(n);
  };
  blocks.forEach(function(b){
    /* A block with only answers belongs to the question above it. */
    const lines = b.split('\n').map(function(l){ return l.trim(); }).filter(Boolean); if (!lines.length) return;
    if (!(cur && !cur.answers.length && /^[-*]?\s*\[[ xX✓✔]?\]/.test(lines[0]))){ flush(); cur = { type: 'choice', text: '', answers: [], time: 20 }; }
    lines.forEach(function(l){
      let m;
      if ((m = /^[-*]?\s*\[([ xX✓✔]?)\]\s*(.*)$/.exec(l))) cur.answers.push({ t: m[2], ok: !!m[1].trim() });
      else if ((m = /^(?:time|temps)\s*:\s*(\d+)/i.exec(l))) cur.time = +m[1];
      else if ((m = /^(?:because|why|car|parce que|explication)\s*:\s*(.+)$/i.exec(l))) cur.why = m[1];
      else if ((m = /^(?:answer|r[ée]ponse)\s*:\s*(true|false|vrai|faux)\b/i.exec(l))){
        const yes = /^(true|vrai)$/i.test(m[1]); cur.type = 'tf';
        cur.answers = [{ t: fr ? 'Vrai' : 'True', ok: yes }, { t: fr ? 'Faux' : 'False', ok: !yes }];
      }
      /* A plain line after the answers starts the next question, even with no empty line. */
      else { if (cur.answers.length){ flush(); cur = { type: 'choice', text: '', answers: [], time: 20 }; }
        cur.text = (cur.text ? cur.text + ' ' : '') + l.replace(/^(?:#+\s*)?(?:(?:question\s*|q)?\d{1,3}\s*[.):]\s+)?/i, ''); }
    });
  });
  flush();
  return { questions: out, problems: problems };
}

/* ================= The game =================
   phase: lobby -> question -> answer -> (question...) -> ranking -> (the next stop: question...)
   A question first shows alone for READ ms, then its answers open. The first answer counts.
   Every method takes the time (ms), so the tests can play a whole game at once. */
/* BACK: a phone that locked or lost its signal has this long to come back before the others stop waiting. */
export const READ = 3000, GRACE = 400, BACK = 8000;
export function createGame(quiz, opt){
  opt = opt || {};
  const list = playable(quiz), players = {}, banned = {}, order = [];
  const rnd = opt.random || Math.random; let deck = [];
  const g = { mode: 'classic', speed: quiz.speed !== false, phase: 'lobby', q: -1, turn: 0, done: {}, past: {}, opensAt: 0, endsAt: 0, heldAt: 0, grace: GRACE };
  /* The mode is chosen on the first page; it stays once a question was played. */
  function setMode(mode, powers){
    if (Object.keys(g.done).length || g.phase === 'question') return false;
    g.mode = mode === 'powers' ? 'powers' : 'classic'; deck = POWER_IDS.filter(function(p){ return (powers || POWERS_ON).indexOf(p) >= 0; });
    return true;
  }
  setMode(opt.mode, opt.powers);

  /* A player comes in, or comes back after losing the connection (same id: same name and score). */
  function join(id, name){
    if (!okId(id) || banned[id]) return { error: 'closed' };
    if (players[id]){ players[id].gone = false; return { ok: true, name: players[id].name }; }
    name = str(name, 200).replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\u2800\u3164\ufeff\uffa0]/g, '').trim(); name = Array.from(name).slice(0, NAME_MAX).join('').trim();
    if (!name) return { error: 'name' };
    /* Full: someone who left without a single point gives up the place. */
    if (order.length >= (opt.max || 300)){
      const empty = order.find(function(k){ return players[k].gone && !players[k].score && !players[k].right; });
      if (!empty) return { error: 'full' };
      delete players[empty]; order.splice(order.indexOf(empty), 1);
    }
    const used = order.map(function(k){ return players[k].name.toLowerCase(); }); let final = name, n = 2;
    while (used.indexOf(final.toLowerCase()) >= 0) final = Array.from(name).slice(0, NAME_MAX - 3).join('').trim() + ' ' + n++;
    players[id] = { id: id, name: final, score: 0, right: 0, took: 0, pick: null, last: null, gone: false, hand: [], armed: '', hide: null, since: 0, run: 0, fresh: '' }; order.push(id);
    return { ok: true, name: final };
  }
  function leave(id, now){ const p = players[id]; if (p && !p.gone){ p.gone = true; p.goneAt = now == null ? Date.now() : now; } }
  function remove(id){ if (!players[id]) return; delete players[id]; order.splice(order.indexOf(id), 1); banned[id] = true; }

  function ask(i, now){
    if (!list[i]) return false;
    /* turn: this one asking of the question. A phone keeps its tap for it, never for the same question of another game. */
    g.turn = Math.max(g.turn + 1, Math.round(now)); g.phase = 'question'; g.q = i; g.heldAt = 0; g.opensAt = now + READ; g.endsAt = g.opensAt + list[i].time * 1000;
    order.forEach(function(id){ const p = players[id]; p.pick = null; p.last = null; p.armed = ''; p.hide = null; p.fresh = ''; });
    return true;
  }
  /* A power for this question, or '' to put it back. Half works at once, so it cannot be put back. */
  function arm(id, power){
    const p = players[id], q = list[g.q];
    if (g.mode !== 'powers' || !p || g.phase !== 'question' || g.heldAt || p.pick || p.hide) return false;
    if (power === ''){ p.armed = ''; return true; }
    if (p.hand.indexOf(power) < 0) return false;
    if (power === 'half'){
      const bad = q.answers.map(function(a, i){ return a.ok ? -1 : i; }).filter(function(i){ return i >= 0; }), n = Math.floor(q.answers.length / 2);
      if (q.answers.length < 3) return false;
      while (bad.length > Math.max(1, q.answers.filter(function(a){ return !a.ok; }).length - n) ) bad.splice(Math.floor(rnd() * bad.length), 1);
      p.hide = q.answers.map(function(a, i){ return i; }).filter(function(i){ return !q.answers[i].ok && bad.indexOf(i) < 0; });
    }
    p.armed = power;
    return true;
  }
  function answer(id, a, now){
    const p = players[id], q = list[g.q];
    if (!p || g.phase !== 'question' || g.heldAt || p.pick) return false;
    if (!Number.isInteger(a) || a < 0 || a >= q.answers.length || now < g.opensAt || now > g.endsAt + g.grace) return false;
    if (p.hide && p.hide.indexOf(a) >= 0) return false;
    p.gone = false; p.pick = { a: a, ms: clamp(now - g.opensAt, 0, q.time * 1000) };
    return true;
  }
  /* 1000 points for a right answer; with speed on, 600 to 1000 depending on the time left. */
  function points(q, ms){ return g.speed ? Math.round((600 + 400 * (1 - ms / (q.time * 1000))) / 10) * 10 : 1000; }
  function close(){
    if (g.phase !== 'question') return false;
    const q = list[g.q];
    const before = g.mode === 'powers' ? ranking() : [];
    order.forEach(function(id){
      const p = players[id], ok = !!p.pick && q.answers[p.pick.a].ok, pts = ok ? points(q, p.pick.ms) : 0;
      p.last = { ok: ok, pts: pts, none: !p.pick }; if (ok) p.right++; p.took += p.pick ? p.pick.ms : q.time * 1000; p.run = ok ? p.run + 1 : 0;
    });
    if (g.mode === 'powers') playPowers(before);
    order.forEach(function(id){ const p = players[id]; p.last.pts = Math.max(p.last.pts, -p.score); p.score += p.last.pts; });
    g.phase = 'answer'; g.done[g.q] = true; g.heldAt = 0;
    /* Kept so that you can come back to this question later. */
    g.past[g.q] = { counts: counts(), tally: tally(), used: usedNow(), size: order.length };
    return true;
  }
  /* Powers change p.last.pts only. before: the ranking before this question. A power that finds nobody
     to act on, or a question left without an answer, is not lost. */
  function playPowers(before){
    const all = order.map(function(id){ return players[id]; }), at = {}, ten = function(v){ return Math.round(v / 10) * 10; };
    before.forEach(function(r, i){ at[r.id] = i; });
    const using = function(p, k){ return (p.pick || k === 'half') && p.armed === k; }, spend = function(p){ p.last.used = p.armed; p.hand.splice(p.hand.indexOf(p.armed), 1); };
    all.forEach(function(p){
      const l = p.last, k = p.armed; if (!k || !using(p, k)) return;
      if (k === 'gift' || k === 'strike' || k === 'tax' || k === 'team') return;
      if (k === 'double' && l.ok) l.pts *= 2;
      if (k === 'shield' && !l.ok) l.pts = 300;
      if (k === 'calm' && l.ok) l.pts = 1000;
      if (k === 'rise' && l.ok && all.length > 1) l.pts = ten(l.pts * (1 + .5 * (before[at[p.id]].place - 1) / (all.length - 1)));
      if (k === 'streak' && l.ok) l.pts += 100 * Math.min(5, p.run);
      if (k === 'bet') l.pts = l.ok ? l.pts * 3 : -300;
      spend(p);
    });
    const done = all.filter(function(p){ return p.pick; }), right = done.filter(function(p){ return p.last.ok; });
    const team = all.filter(function(p){ return using(p, 'team'); });
    if (team.length){ if (right.length * 2 >= done.length) right.forEach(function(p){ p.last.pts += 100; p.last.team = true; }); team.forEach(spend); }
    /* One question never costs a player more than 300 points taken by others. */
    const take = function(p, victim, n){
      /* Armed is enough, even with no answer; it is then used up. */
      if (victim.armed === 'shield'){ if (!victim.last.used) spend(victim); victim.last.blocked = true; return 0; }
      n = Math.min(n, 300 - (victim.last.lost || 0), Math.max(0, victim.score + victim.last.pts)); if (n <= 0) return 0;
      victim.last.lost = (victim.last.lost || 0) + n; victim.last.pts -= n; return n;
    };
    all.forEach(function(p){
      const k = p.armed; if (['gift', 'strike', 'tax'].indexOf(k) < 0 || !using(p, k)) return;
      if (!p.last.ok){ spend(p); return; }
      if (k === 'gift'){ const o = all.filter(function(x){ return x !== p && !x.gone; }); if (!o.length) return; const to = o[Math.floor(rnd() * o.length)]; p.last.pts += 200; to.last.pts += 200; to.last.got = (to.last.got || 0) + 200; }
      else {
        const v = k === 'tax' ? before[0] : before[at[p.id] - 1];
        if (!v || v.id === p.id || v.score <= p.score || !players[v.id]) return;
        const n = take(p, players[v.id], k === 'tax' ? 100 : 150); if (k === 'tax') p.last.pts += n;
      }
      spend(p);
    });
    /* A new power after every two answers, right or wrong; two at most in the hand. */
    done.forEach(function(p){
      p.since++; if (p.since < 2 || p.hand.length >= 2) return;
      const free = deck.filter(function(k){ return p.hand.indexOf(k) < 0; }); if (!free.length) return;
      p.fresh = drawPower(free, rnd()); p.hand.push(p.fresh); p.since = 0;
    });
  }
  /* The time is over, or everyone here has answered. */
  function tick(now){
    if (g.phase !== 'question' || g.heldAt) return false;
    const all = order.map(function(id){ return players[id]; }).filter(function(p){ return !p.gone || now - p.goneAt < BACK; });
    if (now > g.endsAt + (all.length ? g.grace : 0) || (now >= g.opensAt && all.length && all.every(function(p){ return p.pick; }))) return close();
    return false;
  }
  /* Back to the slides in the middle of a question: its clock waits. */
  function hold(now){ if (g.phase === 'question' && !g.heldAt) g.heldAt = now; }
  function resume(now){ if (g.heldAt){ const d = now - g.heldAt; g.opensAt += d; g.endsAt += d; g.heldAt = 0; } }

  /* Same score, same place. */
  function ranking(){
    const l = order.map(function(id){ return players[id]; }).sort(function(a, b){ return b.score - a.score || a.took - b.took; });
    let place = 0;
    return l.map(function(p, i){ if (!i || p.score !== l[i - 1].score) place = i + 1; return { id: p.id, name: p.name, score: p.score, right: p.right, place: place, used: (p.last && p.last.used) || '' }; });
  }
  function counts(){ const q = list[g.q], c = q ? q.answers.map(function(){ return 0; }) : []; order.forEach(function(id){ const p = players[id]; if (p.pick) c[p.pick.a]++; }); return c; }
  /* After a question: how many were right, wrong, or gave no answer. */
  function tally(){ const t = { right: 0, wrong: 0, none: 0 }; order.forEach(function(id){ const l = players[id].last; if (!l) return; if (l.ok) t.right++; else if (!l.none) t.wrong++; else if (!players[id].gone) t.none++; }); return t; }
  /* How many used each power in the last question. */
  function usedNow(){ const n = {}; order.forEach(function(id){ const l = players[id].last; if (l && l.used) n[l.used] = (n[l.used] || 0) + 1; }); return n; }
  /* Who counts for the question on the screen: those present, and those who answered before leaving. */
  function here(){ return order.filter(function(id){ return !players[id].gone || players[id].pick; }).length; }
  function answered(){ return order.filter(function(id){ return players[id].pick; }).length; }

  /* What one phone may know. The right answer is only in it once the question is closed. */
  function forPlayer(id){
    const p = players[id]; if (!p) return { phase: banned[id] ? 'out' : 'rejoin' };
    const o = { phase: g.phase, name: p.name, score: p.score, q: g.q, turn: g.turn, n: list.length, held: !!g.heldAt }, q = list[g.q];
    if (g.mode === 'powers'){ o.hand = p.hand.slice(); o.armed = p.armed; if (p.hide) o.hide = p.hide; if (g.phase !== 'question') o.fresh = p.fresh; }
    if (g.phase === 'question'){ o.text = q.text; o.answers = q.answers.map(function(a){ return a.t; }); o.time = q.time; o.opensAt = g.opensAt; o.endsAt = g.endsAt; o.pick = p.pick ? p.pick.a : null; }
    if (g.phase === 'answer'){ o.pick = p.pick ? p.pick.a : null; o.last = p.last; o.right = q.answers.map(function(a, i){ return a.ok ? i : -1; }).filter(function(i){ return i >= 0; }); o.good = q.answers.filter(function(a){ return a.ok; }).map(function(a){ return a.t; }); }
    /* over: every question was played. begun: some were (between two stops). */
    const played = Object.keys(g.done).length; if (played) o.begun = true; if (played >= list.length && g.phase !== 'answer' && g.phase !== 'question') o.over = true;
    if (g.phase === 'answer' || g.phase === 'ranking' || o.over){ const r = ranking(); o.place = r.find(function(x){ return x.id === id; }).place; o.of = r.length; }
    return o;
  }
  return { g: g, list: list, join: join, leave: leave, remove: remove, ask: ask, answer: answer, close: close, tick: tick, hold: hold, resume: resume,
    arm: arm, setMode: setMode, powers: function(){ return deck.slice(); },
    usedNow: usedNow,
    has: function(id){ return !!players[id]; }, ranking: ranking, counts: counts, tally: tally, answered: answered, here: here, forPlayer: forPlayer, showRanking: function(){ g.phase = 'ranking'; },
    names: function(){ return order.map(function(id){ return { id: id, name: players[id].name, gone: players[id].gone }; }); }, size: function(){ return order.length; } };
}
