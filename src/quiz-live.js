/* The live quiz on the big screen (part 1, 26 Dec 2026). The rules are in quiz.js; this file shows
   them on the stage, over the slides, and moves between slides and questions.
   - A stop after a slide: Next opens the quiz there, and at its end goes on to the next slide.
   - Back shows the questions already played again, one by one, without changing any score; Next comes
     forward to where the game was. Before the first question, Back goes to the slide.
   - Esc returns to the slide at any time: the question's clock waits, the scores are kept, and Next
     comes back to the same place. Q (or the Quiz button) opens the quiz from any slide.
   - Played alone from the hub: the whole quiz, then back to the hub.
   - With presenter view this window runs the game; the projector only draws what it is sent.
   - Without players it still works: question, clock, answer (the class raises hands).
   Phones come in part 2; until then "pretend players" fill the room for a try. */
import { $ } from './util.js';
import { view } from './view.js';
import { goTo, leaveDeck, openDeck } from './deck.js';
import { themeStyle } from './slide-render.js';
import { assetURL, assetBlob } from './assets.js';
import { esc } from './store.js';
import { AUDIENCE } from './presenter.js';
import { createGame, playable, stopRanges, quizOf } from './quiz.js';
import { qrSvg } from './qr.js';
import { followMusic, trackOf, musicVolume, setMusicVolume } from './quiz-music.js';
import { POWERS, powerIcon } from './quiz-powers.js';
import { RELAY, onlineRoom } from './quiz-online.js';

const TX = {
  FR: { quiz: 'Quiz', ready: 'Prêts ?', again: 'Le quiz continue', qs: function(n){ return n + (n > 1 ? ' questions' : ' question'); }, start: 'Suivant pour commencer', q: 'Question', soon: 'Lisez bien la question…', of: function(a, n){ return [[n, n > 1 ? 'joueurs' : 'joueur'], [a, a > 1 ? 'ont répondu' : 'a répondu'], [n - a, n - a > 1 ? 'restants' : 'restant']]; },
    scan: 'Rejoignez avec votre téléphone', wifi: 'Même Wi-Fi que cet ordinateur. Scannez le code, ou ouvrez l’adresse :', code: 'Code', nonet: 'Connectez l’ordinateur au Wi-Fi pour les téléphones.', desktop: 'Les téléphones rejoignent dans l’application Windows.', web: 'Avec n’importe quelle connexion. Scannez le code, ou ouvrez l’adresse :', linking: 'Connexion pour les téléphones…', byWifi: 'Sans internet : même Wi-Fi', byWeb: 'Par internet', other: 'Autre réseau', tally: function(r, w, n){ return r + (r > 1 ? ' bonnes réponses' : ' bonne réponse') + ' · ' + w + (w > 1 ? ' fausses' : ' fausse') + (n ? ' · ' + n + ' sans réponse' : ''); }, sound: 'Musique', next: 'Suivant', prev: 'Précédent', played: 'déjà jouée', stop: 'Terminer', rank: 'Classement', final: 'Classement final', pl: function(n){ return n + (n > 1 ? ' joueurs' : ' joueur'); }, held: 'Une partie est déjà commencée', cont: 'Suivant pour continuer', over: 'Recommencer à zéro', newc: 'Nouvelle classe', classic: 'Classique', withp: 'Pouvoirs', earn: 'Un nouveau pouvoir toutes les 2 réponses', zero: 'Personne n’a encore de points', bots: 'Essayer avec 12 joueurs fictifs', nobots: 'Retirer les joueurs fictifs', out: 'Retirer ce joueur', done: 'Le quiz est terminé', more: function(n){ return 'et ' + n + (n > 1 ? ' autres' : ' autre'); } },
  EN: { quiz: 'Quiz', ready: 'Ready?', again: 'The quiz goes on', qs: function(n){ return n + (n === 1 ? ' question' : ' questions'); }, start: 'Next to start', q: 'Question', soon: 'Read the question…', of: function(a, n){ return [[n, n === 1 ? 'player' : 'players'], [a, 'answered'], [n - a, 'left']]; },
    scan: 'Join with your phone', wifi: 'Same Wi-Fi as this computer. Scan the code, or open the address:', code: 'Code', nonet: 'Connect the computer to Wi-Fi for the phones.', desktop: 'Phones join in the Windows app.', web: 'From any connection. Scan the code, or open the address:', linking: 'Connecting for the phones…', byWifi: 'No internet: same Wi-Fi', byWeb: 'Over the internet', other: 'Other network', tally: function(r, w, n){ return r + ' right · ' + w + ' wrong' + (n ? ' · ' + n + ' did not answer' : ''); }, sound: 'Music', next: 'Next', prev: 'Back', played: 'already played', stop: 'Finish', rank: 'Ranking', final: 'Final ranking', pl: function(n){ return n + (n === 1 ? ' player' : ' players'); }, held: 'A game is already started', cont: 'Next to continue', over: 'Start over', newc: 'New class', classic: 'Classic', withp: 'Powers', earn: 'A new power after every 2 answers', zero: 'Nobody has points yet', bots: 'Try with 12 pretend players', nobots: 'Remove pretend players', out: 'Remove this player', done: 'The quiz is over', more: function(n){ return 'and ' + n + (n === 1 ? ' other' : ' others'); } }
};
const LET = 'ABCD', TICK = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.5 12.5l5 5L20 7" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* pv: the deck whose question the editor is previewing. */
let pv = null;
const deckNow = function(){ return pv || view.cur; };
const tx = function(){ const d = deckNow(); return TX[d && d.lang === 'EN' ? 'EN' : 'FR']; };

/* game: the one being played, kept while the app is open. key: which deck and questions it is for.
   old: it belongs to an earlier presentation, so ask before going on with it. */
/* goAt: when the screen moves on by itself. */
const AFTER_ANSWER = 6000, WITH_WHY = 9000, AFTER_RANK = 5000;
let goAt = 0, movedAt = 0, game = null, key = '', old = false, on = false, asking = false, stop = null, timer = 0, bots = [], plan = [], drawn = '', shown = null;
/* look: the question being shown again (Back), or -1. */
let look = -1;

/* ================= Which questions, when ================= */
function fresh(){
  const q = quizOf(view.cur), k = view.cur.id + JSON.stringify([q.speed, q.mode, q.powers, playable(q)]);
  if (!game || key !== k){ game = createGame(q, { mode: q.mode, powers: q.powers }); key = k; old = false; bots = []; plan = []; }
}
const has = function(){ return !!(view.mode === 'deck' && view.user && view.cur && quizOf(view.cur) && playable(quizOf(view.cur)).length); };
function nextIn(r){ for (let i = r.from; i < r.to; i++) if (!game.g.done[i]) return i; return -1; }
function mid(){ return game.g.phase === 'answer' || game.g.phase === 'ranking'; }
function begun(){ return game.size() > 0 || Object.keys(game.g.done).length > 0 || game.g.phase !== 'lobby'; }
/* The stop after slide i, if something of it is still to be played. */
function due(i){
  if (!has() || AUDIENCE) return null;
  const r = stopRanges(view.cur)[i]; if (!r) return null;
  fresh();
  return old || nextIn(r) >= 0 || (mid() && game.g.q >= r.from && game.g.q < r.to) ? r : null;
}
function open(r, more){
  stop = Object.assign({ from: r.from, to: r.to, slide: view.idx, ended: false }, more);
  on = true; goAt = 0; look = -1;
  startPhones(); asking = old && begun(); old = false;
  const g = game.g, inside = g.q >= r.from && g.q < r.to;
  if (g.heldAt && inside) game.resume(Date.now());
  /* A new stop opens on its first page, so late players can come in and you choose when to start. */
  else if (nextIn(r) >= 0 && !(mid() && inside)){ if (g.phase === 'question') game.close(); g.phase = 'lobby'; }
  else if (nextIn(r) < 0 && g.phase !== 'answer') g.phase = 'ranking';
  if (stop.over) asking = true;
  draw(); run();
}
function ask(){
  const i = nextIn(stop); if (i < 0) return false;
  const now = Date.now(); game.ask(i, now);
  const q = game.list[i], right = q.answers.findIndex(function(a){ return a.ok; });
  plan = bots.map(function(b){ return { id: b.id, ms: 600 + Math.pow(Math.random(), 1.4) * q.time * 850, a: Math.random() < b.skill ? right : Math.floor(Math.random() * q.answers.length) }; });
  if (game.g.mode === 'powers') bots.forEach(function(b){ const s = game.forPlayer(b.id), h = (s.hand || []).filter(function(k){ return k !== 'half'; }); if (h.length && Math.random() < .55) game.arm(b.id, h[0]); });
  return true;
}
/* The questions already played that Back can show, before the one on the screen. */
function seen(){ const g = game.g, end = g.phase === 'ranking' ? g.q + 1 : g.q, l = []; for (let i = stop.from; i < Math.min(end, stop.to); i++) if (g.past[i]) l.push(i); return l; }
function live(){ if (look < 0) return; look = -1; goAt = 0; movedAt = Date.now(); game.resume(movedAt); }
function prev(){
  if (AUDIENCE || !on) return;
  const g = game.g, l = asking || g.phase === 'lobby' ? [] : seen().filter(function(i){ return look < 0 || i < look; });
  if (!l.length){ if (look < 0 && !stop.alone) back(); return; }
  look = l[l.length - 1]; goAt = 0; game.hold(Date.now()); draw();
}
function next(self){
  if (AUDIENCE || !on) return;
  const g = game.g, now = Date.now();
  if (look >= 0){ const l = seen().filter(function(i){ return i > look; }); if (l.length) look = l[0]; else live(); draw(); return; }
  /* A press too many never burns a question: nothing while it is being read, nor just as the screen moved by itself. */
  if (self !== true && !asking && (now - movedAt < 800 || (g.phase === 'question' && now < g.opensAt))) return;
  movedAt = now;
  if (asking){ if (stop.over) return finish(); asking = false; if (nextIn(stop) < 0 && g.phase !== 'question') return again(); }
  else if (g.phase === 'lobby') ask();
  else if (g.phase === 'question') game.close();
  else if (g.phase === 'answer'){ if (game.size()) game.showRanking(); else if (!ask()) return finish(); }
  else if (stop.ended || !ask()) return finish();
  goAt = 0; draw();
}
/* Finish: this round ends now, on the ranking. */
function endNow(){
  live();
  /* A question nobody answered yet stays to be played; a second press goes on to the slides. */
  if (game.g.phase === 'question' && game.answered()) game.close();
  if (!game.size() || game.g.phase === 'lobby' || (stop.ended && game.g.phase === 'ranking')) return finish();
  stop.ended = true; goAt = 0; game.showRanking(); draw();
}
/* By itself: after the answer comes the ranking, then the next question. The last ranking of a round
   waits for Next, and so does everything when nobody plays on a phone (you explain at your pace). */
function auto(){
  const g = game.g, goes = quizOf(view.cur).auto !== false && !asking && look < 0 && game.size() && (g.phase === 'answer' || (g.phase === 'ranking' && !stop.ended && nextIn(stop) >= 0));
  if (!goes){ goAt = 0; return; }
  if (!goAt) goAt = Date.now() + (g.phase === 'ranking' ? AFTER_RANK : game.list[g.q].why ? WITH_WHY : AFTER_ANSWER);
  else if (Date.now() >= goAt){ goAt = 0; movedAt = Date.now(); next(true); }
}
/* The track starts with the answers, waits when you go back to the slides, and ends with the question. */
function music(){
  const g = game.g, q = game.list[g.q];
  followMusic(g.phase === 'question' && !g.heldAt && !asking ? { key: g.q + '@' + g.opensAt, track: trackOf(quizOf(view.cur), q, g.q), time: q.time, opensAt: g.opensAt } : null, g.phase === 'answer');
}
/* The end of this stop: on to the next slide. */
function finish(){
  const s = stop, last = s.slide >= view.cur.slides.length - 1;
  if (game.g.phase !== 'question') game.g.phase = 'lobby';
  hide();
  if (s.alone) leaveDeck(); else if (!s.stay && !last) goTo(s.slide + 1);
}
/* Back to the slide; the game waits. */
function back(){ const alone = stop && stop.alone; hide(); if (alone) leaveDeck(); }
function hide(){
  if (!on) return;
  if (!AUDIENCE && game) game.hold(Date.now());
  if (!AUDIENCE) followMusic(null, false);
  on = false; asking = false; look = -1; drawn = ''; shown = null; clearInterval(timer); timer = 0;
  document.body.classList.remove('quizzing'); const el = $('qz'); if (el) el.remove();
  push();
  if (!AUDIENCE && view.pv && view.pv.quiz) view.pv.quiz(null);
}
/* Same players, no points. */
function again(){
  const was = game.names().filter(function(p){ return !p.gone; });
  game = createGame(quizOf(view.cur), { mode: game.g.mode, powers: quizOf(view.cur).powers }); was.forEach(function(p){ game.join(p.id, p.name); }); plan = []; asking = false; stop.ended = stop.over = false;
  draw();
}
/* Another class: nobody from the last one, and a new code. */
function newClass(){
  push(true); phones.clear(); bots = []; plan = []; if (WEB) WEB.stop();
  game = createGame(quizOf(view.cur), { mode: game.g.mode, powers: quizOf(view.cur).powers }); asking = false; stop.ended = stop.over = false;
  startPhones(); draw();
}
function run(){
  clearInterval(timer);
  timer = setInterval(function(){
    if (!AUDIENCE && game.g.phase === 'question' && !game.g.heldAt){
      const now = Date.now(), t = now - game.g.opensAt; let moved = false;
      plan = plan.filter(function(p){ if (p.ms > t) return true; game.answer(p.id, p.a, now); moved = true; return false; });
      const closed = game.tick(now); if (closed) movedAt = now;
      if (closed || moved) draw();
    }
    if (!AUDIENCE && on) auto();
    if (!AUDIENCE && on) music();
    if (on) clock();
  }, 100);
}

/* ================= Phones =================
   Two ways in, for the same game: over the internet (quiz-online.js, any device, any network) and on
   the same Wi-Fi (desktop app, electron/quiz-server.cjs, no internet needed). Both can be used at once. */
const PH = !AUDIENCE && window.desktop && window.desktop.quiz ? window.desktop.quiz : null;
const WEB = !AUDIENCE && RELAY ? onlineRoom({ message: heard(function(){ return WEB; }), change: function(){ if (on) draw(); } }) : null;
/* How long the ways in stay open after leaving a presentation, so Esc and back again keeps the phones. */
const KEEP = 10 * 60000;
let net = null, netAt = 0, stopT = 0, way = 'web';
const phones = new Map();   // player id -> the way it came in
function startPhones(){
  clearTimeout(stopT);
  if (WEB) WEB.start();
  if (PH) PH.start().then(function(i){ net = i; if (on) draw(); }, function(){ net = null; });
}
function stopPhones(){ push(true); if (WEB) WEB.stop(); if (PH && net) PH.stop(); net = null; }
function push(end){
  if (!phones.size) return;
  const web = {}, near = {}, now = Date.now(), d = view.cur;
  phones.forEach(function(link, id){
    const s = end || !game ? { phase: 'end' } : game.forPlayer(id);
    s.lang = d && d.lang === 'EN' ? 'EN' : 'FR';
    if (!end){ s.away = !on || (look >= 0 && s.phase === 'question'); if (s.phase === 'question'){ s.wait = Math.max(0, s.opensAt - now); s.left = Math.max(0, s.endsAt - now); delete s.opensAt; delete s.endsAt; } }
    (link === WEB ? web : near)[id] = s;
  });
  if (WEB) WEB.send(web);
  if (PH && net) PH.send(near);
}
function heard(from){
  return function(m){
    if (!m) return;
    const link = from();
    /* The room is back after a cut: it names everyone who is still here just after this. */
    if (m.type === 'ready'){ if (game) phones.forEach(function(l, id){ if (l === link) game.leave(id); }); }
    else if (m.type === 'join'){
      if (!game){ link.reply(m.req, { error: 'closed-quiz' }); return; }
      const r = game.join(m.id, m.name);
      /* Here only once its page is connected ('here'): nobody waits for a phone that closed at once. */
      if (!r.error){ phones.set(m.id, link); game.leave(m.id); }
      link.reply(m.req, r);
    } else if (!game) return;
    else if (m.type === 'here'){ if (game.has(m.id)) game.join(m.id); phones.set(m.id, link); }
    else if (m.type === 'leave') game.leave(m.id);
    else if (m.type === 'answer') game.answer(m.id, m.a, m.at);
    else if (m.type === 'power') game.arm(m.id, m.p);
    /* Answers from far away take longer to arrive. */
    if (link === WEB) game.g.grace = 1200;
    if (on) draw(); else push();
  };
}
if (PH) PH.onMessage(heard(function(){ return PH; }));
/* What the lobby shows: the address, the code, and whether the other way exists too. */
function joinInfo(){
  const w = WEB ? WEB.info() : null, webOk = !!w && w.state === 'on', nearOk = !!(net && net.ips && net.ips.length);
  if (webOk && (way === 'web' || !nearOk)) return { url: w.url, code: w.code, web: true, other: nearOk };
  if (!nearOk) return w && w.state !== 'off' ? { wait: true } : null;
  const ip = net.ips[netAt % net.ips.length].ip;
  return { url: 'http://' + ip + ':' + net.port, code: net.code, more: net.ips.length > 1, other: webOk };
}

/* ================= What the screen shows ================= */
/* A plain object, the same for this window and the projector. */
function screen(){
  if (look >= 0){
    const p = game.g.past[look], x = game.list[look];
    return { phase: 'answer', review: true, i: look, at: look - stop.from + 1, n: stop.to - stop.from, size: p.size, text: x.text, img: x.img || '', aimg: x.aimg || '', answers: x.answers.map(function(a){ return a.t; }), right: x.answers.map(function(a){ return !!a.ok; }), counts: p.counts, tally: p.tally, used: game.g.mode === 'powers' ? p.used : null, why: x.why || '' };
  }
  const g = game.g, q = game.list[g.q], names = game.names(), s = { phase: asking ? 'held' : g.phase, size: names.length, over: !!stop.over, n: game.list.slice(stop.from, stop.to).filter(function(x, i){ return asking || g.phase !== 'lobby' || !g.done[stop.from + i]; }).length, first: !Object.keys(g.done).length };
  if (s.phase === 'lobby' || s.phase === 'held') s.names = names.slice(-60).reverse();   // the newest first: everyone sees their name arrive
  if ((PH || WEB) && s.phase === 'lobby'){ const j = joinInfo(); if (j) s.join = j; else if (net) s.nonet = true; }
  if (s.phase === 'question' || s.phase === 'answer'){
    s.i = g.q; s.at = g.q - stop.from + 1; s.text = q.text; s.img = q.img || ''; if (s.phase === 'answer') s.aimg = q.aimg || ''; s.answers = q.answers.map(function(a){ return a.t; }); s.time = q.time; s.answered = game.answered(); s.here = game.here();
    if (s.phase === 'question'){ s.opensAt = g.opensAt; s.endsAt = g.endsAt; }
    else { s.right = q.answers.map(function(a){ return !!a.ok; }); s.counts = game.counts(); s.why = q.why || ''; s.tally = game.tally(); }
  }
  if (s.phase === 'lobby' && s.first){ s.mode = g.mode; if (g.mode === 'powers') s.powers = game.powers(); }
  if (s.phase === 'answer' && g.mode === 'powers') s.used = game.usedNow();
  if (s.phase === 'ranking'){ const r = game.ranking(); s.rank = r.filter(function(p){ return p.score > 0; }).slice(0, 5).map(function(p){ return { name: p.name, score: p.score, place: p.place, used: p.used }; }); s.final = game.list.every(function(x, i){ return g.done[i]; }); s.more = !stop.ended && nextIn(stop) >= 0; }
  return s;
}
/* For the person presenting only (presenter view, in place of the notes). */
function secret(){
  const g = game.g, q = game.list[look >= 0 ? look : g.phase === 'lobby' ? nextIn(stop) : g.q]; if (!q || (look < 0 && g.phase === 'ranking')) return '';
  return (g.phase === 'lobby' ? 'First question: ' + q.text + '\n\n' : '') + 'Right answer: ' + q.answers.map(function(a, i){ return a.ok ? LET[i] + '. ' + a.t : ''; }).filter(Boolean).join(' / ') + (q.why ? '\n\n' + q.why : '');
}
function draw(){
  if (!on) return;
  const s = screen(); s.back = look >= 0 ? seen()[0] < look : !asking && game.g.phase !== 'lobby' && (seen().length > 0 || !stop.alone); paint(s);
  if (view.pv && view.pv.quiz) view.pv.quiz(s, secret());
  push();
}
/* French puts a space before ? ! : ; and it must not leave the sign alone on a new line. */
const text = function(t){ return esc(t).replace(/ ([?!:;»])/g, '\u00a0$1'); };
const big = function(t, a, b, c){ return t.length < 55 ? a : t.length < 110 ? b : c; };
function tiles(s){
  const long = Math.max.apply(null, s.answers.map(function(a){ return a.length; }));
  return '<div class="qz-ans" style="font-size:' + (long < 26 ? 46 : long < 52 ? 38 : 31) + 'px">' + s.answers.map(function(a, i){
    return '<div class="qz-a c' + i + (s.right ? (s.right[i] ? ' ok' : ' no') : '') + '"><b>' + LET[i] + '</b><span>' + esc(a) + '</span>' + (s.right && s.right[i] ? '<i>' + TICK + '</i>' : '') + '</div>';
  }).join('') + '</div>';
}
/* The mode, chosen before the first question, and the powers in play. */
const pname = function(id){ const p = POWERS.find(function(x){ return x[0] === id; }); return p ? p[view.cur && view.cur.lang === 'EN' ? 3 : 2] : ''; };
function modeHTML(s, L){
  if (!s.mode) return '';
  const b = function(m, t){ return '<button type="button" data-qz="mode" data-m="' + m + '" aria-pressed="' + (s.mode === m) + '">' + t + '</button>'; };
  return '<div class="qz-mode">' + (AUDIENCE ? '' : '<div class="qz-pick">' + b('classic', L.classic) + b('powers', L.withp) + '</div>') +
    (s.mode === 'powers' ? '<div class="qz-pws">' + s.powers.map(function(k){ return '<span>' + powerIcon(k) + esc(pname(k)) + '</span>'; }).join('') + '</div><p>' + L.earn + '</p>' : '') + '</div>';
}
/* Music on or off, and how loud (kept on this computer). */
function soundHTML(L){
  const v = musicVolume(), off = v.mute || !v.vol;
  return '<span class="qz-snd' + (off ? ' off' : '') + '"><button type="button" data-qz="mute" title="' + L.sound + ' (M)" aria-label="' + L.sound + '" aria-pressed="' + !off + '"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>' + (off ? '<path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' : '<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>') + '</svg></button><input type="range" data-qzvol="1" min="0" max="100" value="' + Math.round(v.vol * 100) + '" aria-label="' + L.sound + '"></span>';
}
function setSound(vol, mute){ setMusicVolume(vol, mute); const s = document.querySelector('#qz .qz-snd'); if (!s) return; const t = document.createElement('div'); t.innerHTML = soundHTML(tx()); if (vol == null) s.replaceWith(t.firstChild); else { s.classList.remove('off'); s.replaceChild(t.firstChild.firstChild, s.firstChild); } }
/* The QR code and the address, beside the names while people join. */
function joinHTML(s, L){
  if (!s.join) return s.nonet && !AUDIENCE ? '<p class="qz-nonet">' + L.nonet + '</p>' : '';
  if (s.join.wait) return '<p class="qz-nonet">' + L.linking + '</p>';
  return '<aside class="qz-join"><b>' + L.scan + '</b><div class="qz-qr">' + qrSvg(s.join.url + '/#c=' + s.join.code) + '</div><p>' + (s.join.web ? L.web : L.wifi) + '</p><span class="qz-url" style="font-size:' + Math.max(21, Math.min(34, Math.floor(750 / s.join.url.replace(/^https?:\/\//, '').length))) + 'px">' + esc(s.join.url.replace(/^https?:\/\//, '')) + '</span><span class="qz-code">' + L.code + ' ' + s.join.code.replace(/(\d{3})/, '$1 ') + '</span>' +
    (AUDIENCE || !(s.join.more || s.join.other) ? '' : '<div>' + (s.join.other ? '<button type="button" data-qz="way">' + (s.join.web ? L.byWifi : L.byWeb) + '</button>' : '') + (s.join.more ? '<button type="button" data-qz="net">' + L.other + '</button>' : '') + '</div>') + '</aside>';
}
function html(s){
  const L = tx(), title = '<p class="qz-eb">' + esc(deckNow().title) + '</p>';
  const chips = function(){ return s.names.length ? '<div class="qz-names' + (s.size > 14 ? ' many' : '') + '">' + s.names.map(function(p){ return '<button type="button" data-qz="out" data-id="' + esc(p.id) + '"' + (p.gone ? ' class="gone"' : '') + ' title="' + L.out + '">' + esc(p.name) + '</button>'; }).join('') + (s.size > s.names.length ? '<span>' + L.more(s.size - s.names.length) + '</span>' : '') + '</div>' : ''; };
  const act = function(a, t){ return AUDIENCE ? '' : '<button type="button" class="qz-btn" data-qz="' + a + '">' + t + '</button>'; };
  const ctl = AUDIENCE || s.preview ? '' : '<div class="qz-ctl">' + soundHTML(L) + (s.back ? '<button type="button" data-qz="prev">← ' + L.prev + '</button>' : '') + '<button type="button" data-qz="next">' + L.next + ' →</button><button type="button" data-qz="end">' + L.stop + '</button></div>';
  if (s.phase === 'held') return title + '<h1>' + (s.over ? L.done : L.held) + '</h1><p class="qz-sub">' + L.pl(s.size) + '</p><div class="qz-foot"><span>' + L.cont + '</span>' + act('newclass', L.newc) + act('again', L.over) + '</div>';
  if (s.phase === 'lobby') return (s.join ? '<div class="qz-joinside"></div>' : '') + title + '<h1>' + (s.first ? L.ready : L.again) + '</h1><p class="qz-sub">' + L.qs(s.n) + (s.size ? ' · ' + L.pl(s.size) : '') + '</p>' + chips() +
    joinHTML(s, L) + modeHTML(s, L) +
    '<div class="qz-foot"><span>' + L.start + (!s.join && !AUDIENCE && !PH && !WEB ? ' · ' + L.desktop : '') + '</span>' + (bots.length ? act('nobots', L.nobots) : act('bots', L.bots)) + (s.first ? '' : act('newclass', L.newc) + act('again', L.over)) + '</div>';
  const url = s.img ? assetURL(s.img) : '', pic = url ? '<div class="qz-pic"><img src="' + url + '" alt=""></div>' : '';
  /* The answer's own picture: its src is given in paint(), so that a GIF starts from its first frame. */
  const sol = s.aimg && assetURL(s.aimg) ? '<div class="qz-pic"><img data-fresh="' + s.aimg + '" alt=""></div>' : '';
  if (s.phase === 'question') return '<div class="qz-top"><span>' + L.q + ' ' + s.at + ' / ' + s.n + '</span><span id="qz-done"></span><span class="qz-num" id="qz-num"></span></div>' +
    '<div class="qz-q"><h2 style="font-size:' + big(s.text, 84, 66, 52) + 'px">' + text(s.text) + '</h2>' + pic + '</div><p class="qz-soon">' + L.soon + '</p>' + tiles(s) + '<div class="qz-bar"><i id="qz-bar"></i></div>' + ctl;
  if (s.phase === 'answer'){
    const why = s.why ? '<p class="qz-why">' + esc(s.why) + '</p>' : '', head = (s.review ? '<div class="qz-top"><span>' + L.q + ' ' + s.at + ' / ' + s.n + ' · ' + L.played + '</span></div>' : '') + '<div class="qz-q"><h2 style="font-size:' + big(s.text, 66, 54, 44) + 'px">' + text(s.text) + '</h2>' + (s.size ? '' : sol || pic) + '</div>';
    if (!s.size) return head + tiles(s) + why + ctl;
    const top = Math.max.apply(null, s.counts.concat(1)), wide = !!sol || s.answers.some(function(a){ return a.length > 40; }), tall = sol ? 170 : wide ? 190 : 300;
    return head + (sol ? '<div class="qz-mid">' : '') + '<div class="qz-bars' + (wide ? ' wide' : '') + '">' + s.answers.map(function(a, i){
      return '<div class="' + (s.right[i] ? 'ok' : 'no') + '"><div class="v" style="height:' + (tall + 100) + 'px"><em>' + s.counts[i] + '</em><i class="c' + i + '" style="height:' + Math.round(8 + tall * s.counts[i] / top) + 'px"></i></div><p><b>' + LET[i] + '</b> ' + esc(a) + (s.right[i] ? TICK : '') + '</p></div>';
    }).join('') + '</div>' + (sol ? sol + '</div>' : '') + '<p class="qz-tally">' + L.tally(s.tally.right, s.tally.wrong, s.tally.none) + (s.used && Object.keys(s.used).length ? '<span class="qz-used">' + Object.keys(s.used).map(function(k){ return '<span title="' + esc(pname(k)) + '">' + powerIcon(k) + s.used[k] + '</span>'; }).join('') + '</span>' : '') + '</p>' + why + ctl;
  }
  if (!s.rank.length) return title + '<h1>' + (s.final ? L.done : L.rank) + '</h1>' + (s.size ? '<p class="qz-sub">' + L.zero + '</p>' : '') + '<div class="qz-foot"><span></span>' + act('again', L.over) + '</div>' + ctl;
  return title + '<h1 class="s">' + (s.final ? L.final : L.rank) + '</h1><div class="qz-rank">' + s.rank.map(function(p, i){ return '<div class="' + (p.place === 1 ? 'first' : '') + '" style="animation-delay:' + (s.rank.length - 1 - i) * .16 + 's"><b>' + p.place + '</b><span>' + esc(p.name) + '</span>' + (p.used ? '<i title="' + esc(pname(p.used)) + '">' + powerIcon(p.used) + '</i>' : '') + '<em>' + p.score + '</em></div>'; }).join('') + '</div>' +
    '<div class="qz-foot"><span>' + L.pl(s.size) + '</span>' + (s.final ? act('newclass', L.newc) + act('again', L.over) : '') + '</div>' + ctl;
}
/* One question as the big screen shows it, for the question window of the editor. */
export function quizPreview(deck, q, i, n){
  pv = deck;
  try { return '<div class="qz qz-question still" style="' + esc(themeStyle(deck.theme)) + '"><div class="qz-in">' + html({ phase: 'question', preview: true, at: i + 1, n: n, text: q.text || '…', img: q.img || '', size: 0, answers: q.answers.map(function(a){ return a.t; }).filter(function(t, k){ return t.trim() || k < 2; }) }).replace(/ id="[^"]*"/g, '').replace('class="qz-num">', 'class="qz-num">' + q.time) + '</div></div>'; }
  finally { pv = null; }
}
/* Draw s. The page is only rebuilt when it changes, so nothing jumps while answers come in. */
function paint(s){
  shown = s;
  let el = $('qz');
  if (!el){ el = document.createElement('div'); el.id = 'qz'; $('stage').appendChild(el); el.addEventListener('click', onAct); drawn = '';
    el.addEventListener('input', function(e){ if (e.target.dataset.qzvol) setSound(e.target.value / 100); });
    el.addEventListener('change', function(e){ if (e.target.dataset.qzvol) e.target.blur(); }); }
  document.body.classList.add('quizzing');
  /* The quiz is its own screen: the bands above and below the stage take its color too. */
  document.body.style.setProperty('--qz-room', view.cur.theme.bg);
  document.body.style.setProperty('--qz-accent', view.cur.theme.accent);
  const k = JSON.stringify([s.mode, s.powers, s.join, s.nonet, s.phase, s.i, s.names, s.over, s.phase === 'lobby' || s.phase === 'held' ? s.size : s.size > 0 && s.phase === 'answer', s.rank, bots.length > 0, s.more, s.review, s.back]);
  if (k !== drawn){ const same = drawn && JSON.parse(drawn)[4] === s.phase && s.phase === 'lobby'; drawn = k; el.className = 'qz qz-' + s.phase + (same ? ' still' : '') + (s.join && !s.join.wait && s.phase === 'lobby' ? ' has-join' : ''); el.setAttribute('style', themeStyle(view.cur.theme)); el.innerHTML = '<div class="qz-in">' + html(s) + '</div>'; freshen(el); }
  clock();
}
/* The same address would go on with the GIF where another copy of it is; a new one starts it at the beginning. */
function freshen(el){
  el.querySelectorAll('img[data-fresh]').forEach(function(img){
    const id = img.dataset.fresh;
    assetBlob(id).then(function(v){
      if (!v){ img.src = assetURL(id); return; }
      const u = URL.createObjectURL(v.blob); img.onload = img.onerror = function(){ URL.revokeObjectURL(u); }; img.src = u;
    });
  });
}
function clock(){
  const s = shown, el = $('qz'); if (!on || !s || !el || s.phase !== 'question') return;
  const now = Date.now(), wait = now < s.opensAt, left = Math.max(0, Math.min(s.time * 1000, s.endsAt - now));
  el.classList.toggle('wait', wait);
  $('qz-num').textContent = Math.ceil((wait ? s.opensAt - now : left) / 1000);
  $('qz-bar').style.transform = 'scaleX(' + (wait ? 1 : left / (s.time * 1000)) + ')';
  /* Players, how many answered, how many are left. */
  const c = s.size ? tx().of(s.answered, s.here).map(function(x){ return '<b>' + x[0] + '</b> ' + x[1]; }).join('</i><i>') : '', box = $('qz-done');
  if (box.dataset.v !== c){ box.dataset.v = c; box.innerHTML = c ? '<i>' + c + '</i>' : ''; }
}
const NAMES = ['Salma', 'Youssef', 'Nora', 'Karim', 'Hiba', 'Omar', 'Lina', 'Adam', 'Sara', 'Yassine', 'Ines', 'Rayan'];
function onAct(e){
  if (!AUDIENCE && e.target.closest('.qz-ctl')) e.stopPropagation();
  const b = e.target.closest('[data-qz]'); if (!b || AUDIENCE) return;
  e.stopPropagation(); b.blur();
  const a = b.dataset.qz;
  if (a === 'mode'){ game.setMode(b.dataset.m, quizOf(view.cur).powers); return draw(); }
  if (a === 'mute') return setSound(null, !musicVolume().mute);
  if (a === 'net'){ netAt++; return draw(); }
  if (a === 'way'){ way = way === 'web' ? 'wifi' : 'web'; return draw(); }
  if (a === 'next') return next();
  if (a === 'prev') return prev();
  if (a === 'end') return endNow();
  if (a === 'bots'){ bots = NAMES.map(function(n, i){ return { id: 'bot-' + Date.now().toString(36) + i, skill: .35 + Math.random() * .5, name: n }; }); bots.forEach(function(x){ game.join(x.id, x.name); }); }
  else if (a === 'nobots'){ bots.forEach(function(x){ game.remove(x.id); }); bots = []; plan = []; }
  else if (a === 'out'){ game.remove(b.dataset.id); bots = bots.filter(function(x){ return x.id !== b.dataset.id; }); }
  else if (a === 'again') return again();
  else if (a === 'newclass') return newClass();
  draw();
}

/* ================= Hooks (deck.js, presenter.js, the hub) ================= */
view.quiz = {
  on: function(){ return on; },
  next: next, prev: prev, back: back,
  /* Next on a slide: true when a stop opened instead of the next slide. */
  enter: function(i){
    const r = due(i); if (r){ open(r); return true; }
    /* Already played: say so and offer another game, before going on (not after the last slide, which Next must leave). */
    const was = has() && !AUDIENCE && i < view.cur.slides.length - 1 && stopRanges(view.cur)[i];
    if (!was || !begun()) return false;
    open(was, { over: true }); return true;
  },
  pending: function(){ return !on && !!due(view.idx); },
  range: function(i){ return due(i); },
  /* A presentation starts: the button, and the game of an earlier one is asked about. */
  opened: function(){ if (on) hide(); old = !!game && begun(); $('b-quiz').hidden = !has() || AUDIENCE; },
  moved: function(){ if (on && !AUDIENCE) hide(); },
  closed: function(){ if (on) hide(); if (PH || WEB){ clearTimeout(stopT); stopT = setTimeout(stopPhones, KEEP); } },
  mute: function(){ if (on && !AUDIENCE) setSound(null, !musicVolume().mute); },
  redraw: function(){ if (on && !AUDIENCE) draw(); },
  /* The projector window draws what the presenter sends. */
  remote: function(s){ if (!s){ hide(); return; } on = true; paint(s); if (!timer) timer = setInterval(clock, 100); }
};
/* Q or the button: open the quiz from any slide (its own stop first), or go back to the slide. */
export function toggleQuiz(){
  if (AUDIENCE || !has()) return;
  if (on){ back(); return; }
  const r = due(view.idx); if (r){ open(r); return; }
  fresh(); open({ from: 0, to: game.list.length }, { stay: true });
}
/* The whole quiz without the slides. */
export function playAlone(id, from){
  openDeck(id, 0, true, from);
  if (!has()) return;
  requestAnimationFrame(function(){ fresh(); open({ from: 0, to: game.list.length }, { alone: true }); });
}
view.quizToggle = toggleQuiz;
$('b-quiz').addEventListener('click', function(e){ if (e.detail > 0) e.currentTarget.blur(); toggleQuiz(); });
