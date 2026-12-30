/* Writing a live quiz (part 1, 26 Dec 2026): the Quiz panel of the editor (stops, settings) and the
   question window that opens over the slides. editor.js gives an api object, so this file never
   touches the editor's own state:
     api = { deck(), at(), change(fn, opt), redraw(), go(i), undo(), redo(), play(), toast(t), pickImage(file), open(id), toQuizzes() } */
import { $ } from './util.js';
import { esc, Store } from './store.js';
import { assetURL } from './assets.js';
import { quizPreview } from './quiz-live.js';
import { listenTo } from './quiz-music.js';
import { POWERS, POWERS_ON, powerIcon, powerChance, levelOf } from './quiz-powers.js';
import { openCutter } from './clips.js';
import { quizOf, QUIZ_TRACKS, CLIPS_MAX, Q_MAX, TEXT_MAX, ANS_MAX, WHY_MAX, TIMES, newQuestion, playable, missing, stopRanges, parseQuestions, qid } from './quiz.js';

const LET = 'ABCD';
const nums = function(r){ return r.to - r.from > 1 ? 'Questions ' + (r.from + 1) + ' to ' + r.to : 'Question ' + r.to; };
let hearing = '', hearT = 0, api = null, at = 0, pasting = false, settings = false, notes = [];
const alone = function(){ return !!api.deck().quizOnly; };
const fr = function(){ return api.deck().lang !== 'EN'; };
const list = function(){ const z = api.deck().quiz; return z ? z.questions : []; };
const clips = function(){ const z = api.deck().quiz; return (z && z.clips) || []; };
/* Our ten tracks, then your own. */
const tracks = function(){ return QUIZ_TRACKS.concat(clips().map(function(c){ return [c.id, c.name]; })); };
/* A new part is kept in the deck and chosen at once: for question q, or for the whole quiz. */
function addClip(q){
  quizQuiet();
  if (clips().length >= CLIPS_MAX){ api.toast('A quiz keeps up to ' + CLIPS_MAX + ' of your own sounds. Remove one first.'); return; }
  openCutter(function(c){
    edit(function(z){ z.clips = (z.clips || []).filter(function(x){ return x.id !== c.id; }).concat([c]); const it = q ? z.questions.find(function(x){ return x.id === q; }) : null; if (it) it.music = c.id; else z.music = c.id; });
    if ($('qe')) render(); api.redraw(); const own = !q && list().filter(function(x){ return x.music; }).length;
    api.toast('“' + c.name + '” added and chosen' + (own ? '. ' + own + (own === 1 ? ' question keeps its' : ' questions keep their') + ' own music.' : ''));
  }, api.toast);
}

/* ================= The panel ================= */
/* The panel of a presentation: it only points to a quiz (30 Dec 2026). The questions and the
   settings are changed in the quiz itself, in its own window. */
export function quizPanel(a){
  api = a;
  const d = a.deck(), i = a.at(), s = d.slides[i];
  const linked = Store.decks[d.quizRef], z = quizOf(d), n = playable(z).length, all = z ? z.questions.length : 0;
  const others = Object.keys(Store.decks).map(function(k){ return Store.decks[k]; }).filter(function(x){ return x.quizOnly && x.id !== d.quizRef; }).sort(function(x, y){ return y.updatedAt - x.updatedAt; });
  const pick = function(title){ return others.length ? '<p class="ed-fts ed-pth">' + title + '</p><div class="ed-qstops">' + others.map(function(x){ const k = x.quiz ? x.quiz.questions.length : 0; return '<button data-qp="link" data-v="' + x.id + '"><b>' + esc(x.title) + '</b><span>' + k + (k === 1 ? ' question' : ' questions') + '</span></button>'; }).join('') + '</div>' : ''; };
  let h = '<h4>Live quiz</h4><p>Questions the audience answers while you present. A quiz is kept on its own; this presentation points to it. Put a <b>stop</b> after any slide: Next opens the quiz there.</p>';
  if (!linked && !z) return h + (d.quizRef ? '<p class="ed-qn">The quiz this presentation used is not here any more.</p>' : '') +
    (others.length ? pick('Choose one of your quizzes') : '<p class="ed-qn">You have no quiz yet. Make it in <b>Quizzes</b>, then choose it here.</p>') +
    '<button class="btn btn-ghost sm" data-qp="quizzes">Go to Quizzes</button>';
  h += '<p class="ed-qn"><b>' + esc(linked ? linked.title : d.title) + '</b><br>' + n + (n === 1 ? ' question' : ' questions') + ' ready' + (all > n ? ' · ' + (all - n) + ' unfinished (not played)' : '') + '</p>' +
    (linked ? '<div class="ed-chips"><button data-qp="write">Open the quiz</button><button data-qp="unlink">Remove</button></div>' : '');
  if (all) h += stopsHTML(d, i, s, n);
  return h + pick('Change the quiz');
}
function stopsHTML(d, i, s, n){
  const ranges = stopRanges(d);
  let h = '<p class="ed-fts ed-pth">After slide ' + (i + 1) + '</p><div class="ed-chips"><button data-qp="off" aria-pressed="' + !s.quiz + '">No quiz</button><button data-qp="all" aria-pressed="' + !!(s.quiz && !s.quiz.n) + '">All that are left</button><button data-qp="some" aria-pressed="' + !!(s.quiz && s.quiz.n) + '">A number</button></div>';
  if (s.quiz && s.quiz.n) h += '<label class="ed-qhow">How many <input type="number" data-qpn="1" min="1" max="' + Q_MAX + '" value="' + s.quiz.n + '"></label>';
  if (s.quiz) h += '<p>' + (ranges[i] ? nums(ranges[i]) + ' play here.' : 'No question is left for this stop: the earlier stops take them all.') + '</p>';
  const stops = ranges.map(function(r, k){ return d.slides[k].quiz ? { k: k, r: r } : null; }).filter(Boolean), used = ranges.reduce(function(m, r){ return r ? Math.max(m, r.to) : m; }, 0);
  if (stops.length) h += '<p class="ed-fts ed-pth">Stops in this deck</p><div class="ed-qstops">' + stops.map(function(x){ return '<button data-qp="go" data-i="' + x.k + '"><b>After slide ' + (x.k + 1) + '</b><span>' + (x.r ? nums(x.r) : 'Nothing left') + '</span></button>'; }).join('') + '</div>';
  if (stops.length && used < n) h += '<p>' + nums({ from: used, to: n }) + (n - used > 1 ? ' are' : ' is') + ' in no stop. You can still open the quiz with <b>Q</b> while presenting.</p>';
  return h + '<p class="ed-fts ed-pth">Without the slides</p><button class="btn btn-ghost sm" data-qp="play"' + (n ? '' : ' disabled') + '>Play the quiz alone</button>';
}
/* Points, mode, how it goes on, music: in the Quiz panel, and in the window of a quiz on its own. */
function settingsHTML(d){
  let h = '';
  h += '<p class="ed-fts ed-pth">Points</p><div class="ed-chips"><button data-qp="speed" data-v="1" aria-pressed="' + (d.quiz.speed !== false) + '">Faster earns more</button><button data-qp="speed" data-v="0" aria-pressed="' + (d.quiz.speed === false) + '">Same for all</button></div>' +
    '<p class="ed-fts ed-pth">Mode</p><div class="ed-chips"><button data-qp="mode" data-v="classic" aria-pressed="' + (d.quiz.mode !== 'powers') + '">Classic</button><button data-qp="mode" data-v="powers" aria-pressed="' + (d.quiz.mode === 'powers') + '">Powers</button></div>' +
    (d.quiz.mode === 'powers' ? '<p>Players get a power after every two answers. Strong powers come less often: the number is the chance to get each one. Click one to switch it on or off.</p><div class="ed-pws">' + POWERS.map(function(p){ const lv = levelOf(p[0]), on = (d.quiz.powers || POWERS_ON).indexOf(p[0]) >= 0; return '<button data-qp="power" data-v="' + p[0] + '" aria-pressed="' + on + '">' + powerIcon(p[0]) + '<span><b>' + p[3] + (d.lang === 'EN' || p[2] === p[3] ? '' : ' <i>' + p[2] + '</i>') + '</b><small>' + p[5] + '</small></span><u class="lv-' + lv[1] + '">' + lv[3] + '</u><em>' + (on ? powerChance(p[0], d.quiz.powers || POWERS_ON) + '%' : 'Off') + '</em></button>'; }).join('') + '</div>' : '<p>You can also change it on the first page of the quiz.</p>') +
    '<p class="ed-fts ed-pth">Goes on</p><div class="ed-chips"><button data-qp="auto" data-v="1" aria-pressed="' + (d.quiz.auto !== false) + '">By itself</button><button data-qp="auto" data-v="0" aria-pressed="' + (d.quiz.auto === false) + '">When I press Next</button></div>' +
    '<p class="ed-fts ed-pth">Music</p><div class="ed-chips">' + [['auto', 'A different one each time'], ['off', 'None']].concat(tracks()).map(function(t){ return '<button data-qp="music" data-v="' + t[0] + '" aria-pressed="' + ((d.quiz.music || 'auto') === t[0]) + '">' + esc(t[1]) + (hearing === t[0] ? ' ■' : '') + '</button>'; }).join('') + '</div><p>Click a track to choose it and hear it; click again to stop. A question can have its own.</p>' +
    '<button class="btn btn-ghost sm" data-qp="addclip">Add your own music</button>' + (clips().length ? '<div class="ed-clips">' + clips().map(function(c){ return '<div><span>' + esc(c.name) + '</span><small>' + c.dur + ' s</small><button type="button" data-qp="delclip" data-v="' + c.id + '" aria-label="Remove ' + esc(c.name) + '">Remove</button></div>'; }).join('') + '</div>' : '');
  return h;
}
/* Hear a track for its 20 seconds; the mark on its button goes away at the end. */
function hear(t){ clearTimeout(hearT); hearing = listenTo(t); if (hearing) hearT = setTimeout(function(){ hearing = ''; if (api && document.querySelector('[data-qp="music"]')) api.redraw(); }, 20600); }
export function quizQuiet(){ if (hearing) hear(''); }
function setStop(v){ const i = api.at(); api.change(function(d){ if (v) d.slides[i].quiz = v; else delete d.slides[i].quiz; }); }
export function quizPanelClick(t, a){
  panelClick(t, a);
  /* The settings page of a quiz on its own shows what changed. */
  if (settings && $('qe') && t.dataset.qp !== 'play') render();
}
function panelClick(t, a){
  api = a; const act = t.dataset.qp, s = a.deck().slides[a.at()];
  if (act === 'write'){ if (alone()) openQuestions(a); else a.open(a.deck().quizRef); }
  else if (act === 'quizzes') a.toQuizzes();
  else if (act === 'link') a.change(function(d){ d.quizRef = t.dataset.v; });
  else if (act === 'unlink'){ a.change(function(d){ delete d.quizRef; d.slides.forEach(function(x){ delete x.quiz; }); }); a.toast('Quiz removed from this presentation. The quiz is kept. Undo brings it back'); }
  else if (act === 'off') setStop(null);
  else if (act === 'all') setStop({ n: 0 });
  else if (act === 'some') setStop({ n: (s.quiz && s.quiz.n) || 5 });
  else if (act === 'go') a.go(+t.dataset.i);
  else if (act === 'speed') a.change(function(d){ d.quiz.speed = t.dataset.v === '1'; });
  else if (act === 'auto') a.change(function(d){ d.quiz.auto = t.dataset.v === '1'; });
  else if (act === 'mode') a.change(function(d){ d.quiz.mode = t.dataset.v; });
  else if (act === 'power') a.change(function(d){ const on = (d.quiz.powers || POWERS_ON).slice(), i = on.indexOf(t.dataset.v); if (i >= 0) on.splice(i, 1); else on.push(t.dataset.v); d.quiz.powers = on; });
  else if (act === 'music'){ const v = t.dataset.v; hear(v === 'auto' || v === 'off' ? '' : v); if ((a.deck().quiz.music || 'auto') !== v) a.change(function(d){ d.quiz.music = v; }); else a.redraw(); }
  else if (act === 'play') a.play();
  else if (act === 'addclip') addClip('');
  else if (act === 'delclip'){ const id = t.dataset.v; quizQuiet(); a.change(function(d){ d.quiz.clips = (d.quiz.clips || []).filter(function(c){ return c.id !== id; }); if (!d.quiz.clips.length) delete d.quiz.clips; if (d.quiz.music === id) d.quiz.music = 'auto'; d.quiz.questions.forEach(function(q){ if (q.music === id) delete q.music; }); }); }
}
export function quizStopCount(v, a){ api = a; v = Math.round(+v); if (v >= 1) setStop({ n: Math.min(Q_MAX, v) }); else a.redraw(); }
/* The mark between two slides of the strip. */
export function quizChips(d){
  return stopRanges(d).map(function(r, i){ return d.slides[i].quiz ? '<button class="ed-qs' + (r ? '' : ' empty') + '" data-qs="' + i + '" title="' + (r ? nums(r) + ' play after slide ' + (i + 1) : 'No question is left for this stop') + '"><b>Quiz</b>' + (r ? (r.to - r.from > 1 ? (r.from + 1) + '–' + r.to : r.to) : '0') + '</button>' : ''; });
}

/* ================= The question window ================= */
export function openQuestions(a){
  api = a; pasting = false; settings = false; notes = [];
  if (!list().length) edit(function(z){ z.questions.push(newQuestion('choice', fr())); });
  at = Math.min(at, list().length - 1);
  let el = $('qe');
  if (!el){
    el = document.createElement('section'); el.id = 'qe'; el.setAttribute('aria-label', 'Questions'); $('editor').appendChild(el);
    el.addEventListener('click', onClick); el.addEventListener('input', onInput); el.addEventListener('change', onChange);
    /* The keys pressed here never reach the slides under the window. */
    el.addEventListener('keydown', onKey);
  }
  render(); focusText();
}
export function closeQuestions(){
  quizQuiet();
  const el = $('qe'); if (!el) return;
  el.remove();
  /* Questions left completely empty go away. */
  const blank = function(q){ return !q.text.trim() && !q.img && !q.aimg && !q.why && (q.type === 'tf' || q.answers.every(function(x){ return !x.t.trim(); })); };
  if (list().some(blank)) edit(function(z, d){ z.questions = z.questions.filter(function(q){ return !blank(q); }); if (!z.questions.length) delete d.quiz; });
  api.redraw();
}
/* Undo or redo changed the deck under the window. */
export function refreshQuestions(){ if (!$('qe')) return; if (!list().length){ closeQuestions(); return; } at = Math.max(0, Math.min(at, list().length - 1)); render(); }
function edit(fn, merge){ api.change(function(d){ if (!d.quiz) d.quiz = { speed: true, auto: true, music: 'auto', questions: [] }; fn(d.quiz, d); }, { quiet: true, merge: merge }); }
function focusText(){ const f = document.querySelector('#qe textarea[data-qf="text"]'); if (f) f.focus(); }

const item = function(q, i){ const m = missing(q); return '<b>' + (i + 1) + '</b><span>' + (esc(q.text) || '<i>New question</i>') + '</span>' + (m ? '<em title="' + m + '">!</em>' : ''); };
function render(){
  const el = $('qe'), qs = list(), old = el.querySelector('.qe-list'), top = old ? old.scrollTop : 0;
  el.innerHTML = '<aside class="qe-side">' + (alone() ? '<div class="qe-top"><button class="qe-it" data-qa="settings" aria-selected="' + settings + '"><span>Quiz settings</span></button></div>' : '') + '<div class="qe-list" role="listbox" aria-label="Questions">' + qs.map(function(x, i){ return '<button class="qe-it" role="option" data-qa="open" data-i="' + i + '" aria-selected="' + (i === at && !pasting && !settings) + '">' + item(x, i) + '</button>'; }).join('') + '</div>' +
    '<div class="qe-add"><button class="btn btn-primary sm" data-qa="add">+ Four choices</button><button class="btn btn-ghost sm" data-qa="addtf">+ True or false</button><button class="btn btn-ghost sm" data-qa="paste">Paste many</button></div></aside>' +
    (settings ? settingsPage() : pasting ? pasteHTML() : formHTML(qs[at]));
  el.querySelector('.qe-list').scrollTop = top;
  const cur = el.querySelector('.qe-it[aria-selected="true"]'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  preview();
}
function settingsPage(){
  return '<div class="qe-main qe-set"><header><h3>Quiz settings</h3><span class="grow"></span><button class="btn btn-ghost sm" data-qp="play">Play the quiz</button><button class="btn btn-primary sm" data-qa="close">Done</button></header>' + settingsHTML(api.deck()) + '</div>';
}
function pasteHTML(){
  return '<div class="qe-main"><header><h3>Paste many questions</h3><span class="grow"></span><button class="btn btn-ghost sm" data-qa="nopaste">Cancel</button></header>' +
    '<p>One empty line between two questions. <b>[x]</b> marks the right answer. An AI can write them for you: show it this example.</p>' +
    '<textarea id="qe-paste" spellcheck="false" placeholder="Which level is the most serious?\n[ ] Level 7\n[x] Level 0\n[ ] Level 5\ntime: 30\nbecause: 0 means an emergency\n\nSNMPv2c sends its password in clear text.\nanswer: true"></textarea>' +
    '<div class="qe-row"><button class="btn btn-primary sm" data-qa="dopaste">Add these questions</button><span id="qe-found" role="status"></span></div></div>';
}
function formHTML(q){
  const m = missing(q), tf = q.type === 'tf', pic = function(f, name, hint){ const u = q[f] ? assetURL(q[f]) : ''; return '<p class="qe-l">' + name + ' <small>' + hint + '</small></p><div class="qe-row">' + (u ? '<img class="qe-img" src="' + u + '" alt="">' : '') + '<label class="btn btn-ghost sm">' + (q[f] ? 'Replace' : 'Choose a photo or GIF') + '<input type="file" data-qpic="' + f + '" accept="image/*" hidden></label>' + (q[f] ? '<button class="btn btn-ghost sm" data-qa="noimg" data-f="' + f + '">Remove</button>' : '') + '</div>'; };
  return '<div class="qe-main"><header><h3>Question ' + (at + 1) + '</h3><span class="qe-st' + (m ? '' : ' ok') + '" id="qe-st">' + (m || 'Ready') + '</span><span class="grow"></span>' +
    '<button class="qe-mv" data-qa="up" title="Move up" aria-label="Move up"' + (at ? '' : ' disabled') + '>↑</button><button class="qe-mv" data-qa="down" title="Move down" aria-label="Move down"' + (at < list().length - 1 ? '' : ' disabled') + '>↓</button>' +
    '<button class="btn btn-ghost sm" data-qa="dup">Duplicate</button><button class="btn btn-ghost sm" data-qa="del">Delete</button><button class="btn btn-primary sm" data-qa="close">Done</button></header>' +
    (notes.length ? '<div class="qe-notes" role="status"><b>To check</b>' + notes.map(function(x){ return '<p>' + esc(x) + '</p>'; }).join('') + '</div>' : '') +
    '<div class="qe-cols"><div class="qe-form"><label class="qe-l">Question<textarea data-qf="text" rows="2" maxlength="' + TEXT_MAX + '" placeholder="Write the full question">' + esc(q.text) + '</textarea></label>' +
    '<p class="qe-l">Answers <small>click the circle of the right one' + (tf ? '' : ' (Ctrl + click for several)') + '</small></p>' + q.answers.map(function(a, i){
      return '<div class="qe-a"><b class="c' + i + '">' + LET[i] + '</b><input type="text" data-qans="' + i + '" maxlength="' + ANS_MAX + '" value="' + esc(a.t) + '" placeholder="' + (i > 1 ? 'Optional' : 'Answer') + '" aria-label="Answer ' + LET[i] + '" autocomplete="off">' +
        '<button class="qe-ok" data-qa="ok" data-i="' + i + '" aria-pressed="' + a.ok + '" title="' + (a.ok ? 'Right answer' : 'Mark as right') + '" aria-label="Answer ' + LET[i] + ' is right">' + (a.ok ? '✓' : '') + '</button></div>';
    }).join('') + (q.answers.filter(function(a){ return a.ok; }).length > 1 ? '<p class="qe-hint">Several answers are right: any of them earns the points.</p>' : '') +
    '<p class="qe-l">Time</p><div class="ed-chips">' + TIMES.map(function(t){ return '<button data-qa="time" data-v="' + t + '" aria-pressed="' + (q.time === t) + '">' + t + ' s</button>'; }).join('') + '</div>' +
    '<label class="qe-l">Why <small>shown with the answer, optional</small><input type="text" data-qf="why" maxlength="' + WHY_MAX + '" value="' + esc(q.why || '') + '" autocomplete="off"></label>' +
    '<label class="qe-l">Music <small>plays while they answer</small><select data-qmus="1"><option value="">Like the whole quiz</option><option value="off"' + (q.music === 'off' ? ' selected' : '') + '>None</option>' + tracks().map(function(t){ return '<option value="' + t[0] + '"' + (q.music === t[0] ? ' selected' : '') + '>' + esc(t[1]) + '</option>'; }).join('') + '</select></label>' +
    '<div class="qe-row"><button class="btn btn-ghost sm" data-qa="addclip">Add your own music</button></div>' +
    pic('img', 'Picture', 'while they answer, optional') + pic('aimg', 'Answer picture', 'takes its place with the answer, optional') + '</div>' +
    '<div class="qe-prev"><p class="qe-l">On the big screen</p><div id="qe-prev"></div></div></div></div>';
}
function preview(){
  const box = $('qe-prev'); if (!box) return;
  const w = box.clientWidth || 420; box.style.height = (w * 9 / 16) + 'px';
  box.innerHTML = '<div style="position:relative;width:1920px;height:1080px;transform-origin:0 0;transform:scale(' + (w / 1920) + ')">' + quizPreview(api.deck(), list()[at], at, list().length) + '</div>';
}
/* While typing: the list, the state and the preview follow; the fields are left alone. */
function light(){
  const q = list()[at], b = document.querySelector('#qe .qe-it[data-i="' + at + '"]'), st = $('qe-st'), m = missing(q);
  if (b) b.innerHTML = item(q, at);
  if (st){ st.textContent = m || 'Ready'; st.classList.toggle('ok', !m); }
  preview();
}
function onInput(e){
  const t = e.target, q = list()[at];
  if (t.dataset.qf){ const f = t.dataset.qf, v = t.value.replace(/\n/g, ' '); edit(function(z){ if (v || f === 'text') z.questions[at][f] = v; else delete z.questions[at][f]; }, 'q:' + q.id + f); light(); }
  else if (t.dataset.qans){ const i = +t.dataset.qans; edit(function(z){ z.questions[at].answers[i].t = t.value; }, 'q:' + q.id + i); light(); }
  else if (t.id === 'qe-paste'){ const r = parseQuestions(t.value, fr()), n = r.questions.length; $('qe-found').textContent = n ? n + (n === 1 ? ' question found' : ' questions found') + (r.problems.length ? ', ' + r.problems.length + ' to check' : '') : ''; }
}
function onChange(e){
  if (e.target.dataset.qmus){ const v = e.target.value; edit(function(z){ if (v) z.questions[at].music = v; else delete z.questions[at].music; }); quizQuiet(); if (v && v !== 'off') hear(v); return; }
  const f = e.target.dataset.qpic; if (!f || !e.target.files.length) return;
  const id = list()[at].id;
  api.pickImage(e.target.files[0]).then(function(img){ edit(function(z){ const q = z.questions.find(function(x){ return x.id === id; }); if (q) q[f] = img; }); if ($('qe')) render(); }, function(err){ api.toast(err && err.message ? err.message : 'That picture could not be read'); });
}
function add(qs){
  const free = Q_MAX - list().length; if (free <= 0){ api.toast('A quiz holds up to ' + Q_MAX + ' questions'); return 0; }
  const part = qs.slice(0, free), first = list().length;
  edit(function(z){ z.questions = z.questions.concat(part); }); at = first;
  return part.length;
}
function onClick(e){
  const t = e.target.closest('[data-qa]'); if (!t) return;
  e.stopPropagation();
  const a = t.dataset.qa, i = +t.dataset.i;
  quizQuiet();
  if (a !== 'dopaste') notes = [];
  if (a === 'close'){ const quizOnly = alone(); closeQuestions(); if (quizOnly) api.exit(); return; }
  if (a === 'settings'){ settings = true; pasting = false; render(); return; }
  if (a === 'open'){ at = i; pasting = false; settings = false; render(); return; }
  settings = false;
  if (a === 'add' || a === 'addtf'){ pasting = false; const nq = newQuestion(a === 'add' ? 'choice' : 'tf', fr()); if (list().length) nq.time = list()[list().length - 1].time; add([nq]); render(); focusText(); return; }
  if (a === 'paste' || a === 'nopaste'){ pasting = a === 'paste'; render(); const f = $('qe-paste'); if (f) f.focus(); return; }
  if (a === 'dopaste'){
    const r = parseQuestions($('qe-paste').value, fr()); if (!r.questions.length){ $('qe-found').textContent = 'No question found. Follow the example.'; return; }
    /* The empty question the window opened with makes room. */
    if (list().length === 1 && !list()[0].text.trim() && list()[0].answers.every(function(x){ return !x.t.trim(); })) edit(function(z){ z.questions = []; });
    const n = add(r.questions); notes = r.problems; pasting = false; render(); api.toast(n + (n === 1 ? ' question added' : ' questions added')); return;
  }
  if (a === 'ok') edit(function(z){ const q = z.questions[at]; if ((e.ctrlKey || e.metaKey) && q.type !== 'tf') q.answers[i].ok = !q.answers[i].ok; else q.answers.forEach(function(x, k){ x.ok = k === i; }); });
  else if (a === 'time') edit(function(z){ z.questions[at].time = +t.dataset.v; });
  else if (a === 'addclip'){ addClip(list()[at].id); return; }
  else if (a === 'noimg') edit(function(z){ delete z.questions[at][t.dataset.f]; });
  else if (a === 'up' || a === 'down'){ const to = at + (a === 'up' ? -1 : 1); if (to < 0 || to >= list().length) return; edit(function(z){ const q = z.questions.splice(at, 1)[0]; z.questions.splice(to, 0, q); }); at = to; }
  else if (a === 'dup'){ if (list().length >= Q_MAX) return; edit(function(z){ const c = JSON.parse(JSON.stringify(z.questions[at])); c.id = qid(); z.questions.splice(at + 1, 0, c); }); at++; }
  else if (a === 'del'){ edit(function(z){ z.questions.splice(at, 1); if (!z.questions.length) z.questions.push(newQuestion('choice', fr())); }); at = Math.min(at, list().length - 1); api.toast('Question deleted. Undo brings it back'); }
  else return;
  render();
}
function onKey(e){
  e.stopPropagation();
  const typing = e.target.matches('input,textarea'), mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (e.key === 'Escape'){ e.preventDefault(); if (pasting || settings){ pasting = settings = false; render(); } else { const quizOnly = alone(); closeQuestions(); if (quizOnly) api.exit(); } }
  else if (mod && !typing && k === 'z'){ e.preventDefault(); if (e.shiftKey) api.redo(); else api.undo(); }
  else if (mod && !typing && k === 'y'){ e.preventDefault(); api.redo(); }
  else if (e.key === 'Enter' && e.target.dataset.qans){ e.preventDefault(); const f = document.querySelector('#qe input[data-qans="' + (+e.target.dataset.qans + 1) + '"]') || document.querySelector('#qe input[data-qf="why"]'); if (f) f.focus(); }
  else if (e.key === 'Enter' && e.target.dataset.qf === 'text'){ e.preventDefault(); const f = document.querySelector('#qe input[data-qans="0"]'); if (f) f.focus(); }
}
/* A key pressed with nothing focused goes to the window, never to the slides under it. */
addEventListener('keydown', function(e){
  if (!$('qe') || $('editor').hidden || !$('dlg').hidden || e.target !== document.body) return;
  onKey(e); e.stopImmediatePropagation();
}, true);
