/* A new quiz, in two steps (29 Dec 2026, his design): first how to write the questions (yourself, or
   pasted from an AI), then what the class will see, changing as you pick a theme and a colour. */
import { $ } from './util.js';
import { view } from './view.js';
import { THEMES, esc, normDeck, starterDeck, saveDeck } from './store.js';
import { themeSwatch, fillStills } from './theme-gallery.js';
import { quizPreview } from './quiz-live.js';
import { newQuestion, parseQuestions } from './quiz.js';

const PICKS = ['paper', 'studio', 'graphite', 'nocturne', 'pine', 'deep-ocean', 'indigo-velvet', 'walnut', 'porcelain', 'lilac', 'sage-paper', 'sky-clay'];
/* Calm colours only; '' keeps the theme's own. */
const COLORS = [['', 'Theme colour'], ['#2F5BD3', 'Blue'], ['#5D50CE', 'Indigo'], ['#8B7BE0', 'Violet'], ['#1F7A80', 'Teal'], ['#4FA9B0', 'Aqua'], ['#2F6B57', 'Green'], ['#6FA886', 'Sage'], ['#33415C', 'Slate']];
const TIMES = [10, 20, 30, 60, 90];
const PROMPT = 'Write 8 quiz questions about MY SUBJECT. Answer with one code block only, in this form. One empty line between two questions, [x] marks the right answer:\n\nWhich level is the most serious?\n[ ] Level 7\n[x] Level 0\n[ ] Level 5\ntime: 30\nbecause: 0 means an emergency\n\nSNMPv2c sends its password in clear text.\nanswer: true';
let st = null;

const fresh = function(){ return { step: 1, how: 'me', title: '', theme: 'paper', color: '', lang: 'FR', time: 20, mode: 'classic', kind: 'choice', paste: '' }; };
const themeOf = function(){
  const p = THEMES[st.theme];
  return { preset: st.theme, fontDisplay: p.fontDisplay, fontBody: p.fontBody, bg: p.bg, surface: p.surface, fg: p.fg, muted: p.muted, accent: st.color || p.accent };
};
function sample(){
  const fr = st.lang === 'FR', tf = st.how === 'me' && st.kind === 'tf';
  if (st.how === 'ai'){ const q = parseQuestions(st.paste, fr).questions[0]; if (q) return q; }
  return { type: tf ? 'tf' : 'choice', time: st.time, text: tf ? (fr ? 'SNMPv2c envoie la communauté en texte clair.' : 'SNMPv2c sends its password in clear text.') : (fr ? 'Sur quel port l’agent SNMP reçoit-il les requêtes ?' : 'Which port does the SNMP agent listen on?'),
    answers: (tf ? (fr ? ['Vrai', 'Faux'] : ['True', 'False']) : ['UDP 123', 'UDP 161', 'UDP 162', 'UDP 514']).map(function(t){ return { t: t, ok: false }; }) };
}
function preview(){
  const box = $('nq-prev'); if (!box || !st) return;
  const w = box.clientWidth || 480, count = st.how === 'ai' ? parseQuestions(st.paste, st.lang === 'FR').questions.length : 0;
  box.style.height = (w * 9 / 16) + 'px';
  box.innerHTML = '<div style="position:relative;width:1920px;height:1080px;transform-origin:0 0;transform:scale(' + (w / 1920) + ')">' + quizPreview({ title: st.title || 'Quiz', lang: st.lang, theme: themeOf() }, sample(), 0, count || 1) + '</div>';
  const n = $('nq-found'); if (n) n.textContent = count ? count + (count === 1 ? ' question found' : ' questions found') : '';
}
const chips = function(label, key, list){
  return '<div class="nq-group"><span class="legend">' + label + '</span><div class="ed-chips" role="group" aria-label="' + label + '">' + list.map(function(v){ return '<button type="button" data-nq="' + key + '" data-v="' + v[0] + '" aria-pressed="' + (String(st[key]) === String(v[0])) + '">' + v[1] + '</button>'; }).join('') + '</div></div>';
};
const kindPick = '<div class="kind-pick" role="group" aria-label="What to make"><button type="button" data-kind="deck" aria-pressed="false"><b>Presentation</b><span>Slides, with a quiz if you like</span></button><button type="button" data-kind="quiz" aria-pressed="true"><b>Quiz</b><span>Only questions, no slides</span></button></div>';
function render(focus){
  const el = $('dlg-body');
  el.classList.toggle('nq-wide', st.step === 2);
  if (st.step === 1){
    const way = function(v, t, d){ return '<button type="button" data-nq="how" data-v="' + v + '" aria-pressed="' + (st.how === v) + '"><b>' + t + '</b><span>' + d + '</span></button>'; };
    el.innerHTML = '<h3 id="dlg-title">New quiz</h3>' + kindPick +
      '<div class="field"><label for="nq-title">Quiz name</label><input id="nq-title" maxlength="120" autocomplete="off" value="' + esc(st.title) + '" placeholder="e.g. Révision réseaux"></div>' +
      '<div class="nq-group"><span class="legend">How do you want to write the questions?</span><div class="kind-pick nq-how" role="group" aria-label="How to write">' + way('me', 'I will make it myself', 'One by one, and see how they look') + way('ai', 'Paste what an AI made', 'Copy the request into any AI, paste its answer') + '</div></div>' +
      '<div class="actions"><button type="button" class="btn btn-ghost" data-act="dlg-close">Cancel</button><button type="button" class="btn btn-primary" data-nq="next">Next</button></div>';
  } else {
    el.innerHTML = '<h3 id="dlg-title">' + esc(st.title) + '</h3><div class="nq-two"><div class="nq-left"><span class="legend">This is what your class will see</span><div id="nq-prev" class="nq-prev"></div></div><div class="nq-right">' +
      (st.how === 'me' ? chips('Kind of question', 'kind', [['choice', 'QCM'], ['tf', 'True or false']]) :
        '<div class="nq-group"><span class="legend" id="nq-lp">Paste the answer of the AI</span><textarea id="nq-paste" rows="6" spellcheck="false" aria-labelledby="nq-lp" placeholder="Which level is the most serious?\n[ ] Level 7\n[x] Level 0">' + esc(st.paste) + '</textarea><div class="nq-row"><button type="button" class="btn btn-ghost sm" data-nq="copy">Copy the request for the AI</button><span id="nq-found" role="status"></span></div></div>') +
      '<div class="nq-group"><span class="legend">Theme</span><div class="nq-themes" role="group" aria-label="Theme">' + PICKS.map(function(k){ return '<button type="button" data-nq="theme" data-v="' + k + '" aria-pressed="' + (st.theme === k) + '" title="' + esc(THEMES[k].label) + '">' + themeSwatch(k) + '<span>' + esc(THEMES[k].label) + '</span></button>'; }).join('') + '</div></div>' +
      '<div class="nq-group"><span class="legend">Colour</span><div class="nq-dots" role="group" aria-label="Colour">' + COLORS.map(function(c){ return '<button type="button" data-nq="color" data-v="' + c[0] + '" aria-pressed="' + (st.color === c[0]) + '" aria-label="' + c[1] + '" title="' + c[1] + '" style="background:' + (c[0] || 'conic-gradient(' + THEMES[st.theme].accent + ' 0 50%, ' + THEMES[st.theme].surface + ' 0)') + '"></button>'; }).join('') + '</div></div>' +
      chips('Questions are in', 'lang', [['FR', 'French'], ['EN', 'English']]) + chips('Time per question', 'time', TIMES.map(function(t){ return [t, t + ' s']; })) + chips('Game', 'mode', [['classic', 'Classic'], ['powers', 'Powers']]) +
      '</div></div><div class="actions"><button type="button" class="btn btn-ghost" data-nq="back">Back</button><button type="button" class="btn btn-primary" data-nq="create">' + (st.how === 'me' ? 'Write the questions' : 'Add these questions') + '</button></div>';
    preview(); fillStills(el);
  }
  if (focus){ const f = el.querySelector(focus); if (f) f.focus(); }
}
function create(){
  const fr = st.lang === 'FR';
  let questions;
  if (st.how === 'ai'){
    questions = parseQuestions(st.paste, fr).questions;
    if (!questions.length){ $('nq-found').textContent = 'No question found. Paste the answer of the AI here.'; $('nq-paste').focus(); return; }
  } else questions = [newQuestion(st.kind, fr)];
  questions.forEach(function(q){ if (st.how === 'me' || q.time === 20) q.time = st.time; });
  const d = starterDeck({ title: st.title, date: '', module: '', lang: st.lang, preset: st.theme });
  const n = normDeck(Object.assign({}, d, { quizOnly: true, theme: themeOf(), slides: [{ layout: 'cover', content: { eyebrow: 'Quiz', title: d.title, subtitle: '' } }], quiz: { mode: st.mode, music: 'auto', questions: questions } }));
  saveDeck(n); close(); if (view.openEditor) view.openEditor(n.id);
}
function close(){ $('dlg').hidden = true; $('dlg-body').classList.remove('nq-wide'); st = null; }
export function openNewQuiz(title){
  st = fresh(); st.title = title || '';
  render('#nq-title'); $('dlg').hidden = false;
}
$('dlg').addEventListener('click', function(e){
  if (!st || !$('nq-title') && !$('nq-prev')) return;
  const b = e.target.closest('[data-nq]'); if (!b) return;
  const a = b.dataset.nq, v = b.dataset.v;
  if (a === 'next'){ st.title = $('nq-title').value.trim(); if (!st.title){ $('nq-title').focus(); $('nq-title').placeholder = 'Give the quiz a name first'; return; } st.step = 2; return render('[data-nq="theme"][aria-pressed="true"]'); }
  if (a === 'back'){ st.step = 1; return render('#nq-title'); }
  if (a === 'create') return create();
  if (a === 'copy'){ navigator.clipboard.writeText(PROMPT).then(function(){ b.textContent = 'Copied. Paste it in any AI'; }, function(){ b.textContent = 'Could not copy'; }); return; }
  if (a === 'how'){ st.how = v; document.querySelectorAll('[data-nq="how"]').forEach(function(x){ x.setAttribute('aria-pressed', x === b); }); return; }
  st[a] = a === 'time' ? +v : v;
  render('[data-nq="' + a + '"][data-v="' + v + '"]');
});
$('dlg').addEventListener('input', function(e){
  if (!st) return;
  if (e.target.id === 'nq-title') st.title = e.target.value;
  else if (e.target.id === 'nq-paste'){ st.paste = e.target.value; preview(); }
});
$('dlg').addEventListener('keydown', function(e){ if (st && e.key === 'Enter' && e.target.id === 'nq-title'){ e.preventDefault(); document.querySelector('[data-nq="next"]').click(); } });
