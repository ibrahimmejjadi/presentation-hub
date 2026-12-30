import { quizOf } from './quiz.js';
/* The library: deck cards, the toolbar (folder, import, back up, new), dialogs and the toast. */
import { $ } from './util.js';
import { view } from './view.js';
import { DECKS } from './content/decks.js';
import { supportDialogHTML, openSupportForm } from './support.js';
import { sponsorDialogHTML, openSponsor } from './sponsor.js';
import { updateDialogHTML, openUpdates, updateAct } from './update.js';
import { fmt, thumbHTML, renderNextUp } from './hub.js';
import { slideBoxFit, fitBoxes } from './slide-render.js';
import { parseOutline, outlineSlides, OUTLINE_EXAMPLE } from './outline.js';
import { AI_BOX, readAiAnswer, resetAiBox, aiThemeByHand } from './from-ai.js';
import { openNewQuiz } from './quiz-new.js';
import { Store, ui, THEMES, esc, uid, clone, normDeck, starterDeck, saveDeck, deleteDeck, exportDeck, backupAll, importText, folderAction, folderLabel, paintStatus, usedBy } from './store.js';
import { THEME_GROUPS, themeSwatch, themeName, fillStills } from './theme-gallery.js';
import { startExport, CAN_IMAGES } from './export.js';
import { KIT_OK, kitDialogHTML, makeKit } from './kit.js';

/* ---- Library UI ---- */
export const ICONS = {
  rename: '<path d="M3 13l.9-3.4L10.8 2.7l2.5 2.5-6.9 6.9L3 13z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
  dup: '<rect x="5.5" y="5.5" width="8" height="8" rx="1.8" stroke="currentColor" stroke-width="1.4"/><path d="M10.5 3.2A1.8 1.8 0 0 0 9 2.5H4.3A1.8 1.8 0 0 0 2.5 4.3V9a1.8 1.8 0 0 0 .7 1.5" stroke="currentColor" stroke-width="1.4"/>',
  export: '<path d="M8 2.5v7.5M4.8 7l3.2 3.2L11.2 7M3 13h10" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
  share: '<path d="M4 2.5h5.5L12 5v8.5H4z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M6 9.5h4M6 11.5h2.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M9.5 2.5V5H12" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
  'delete': '<path d="M3 4.5h10M6.3 4.5V3h3.4v1.5M4.6 4.5l.6 8.5h5.6l.6-8.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>'
};
export function iconBtn(act, id, label){ return '<button class="icb" data-act="' + act + '" data-id="' + id + '" title="' + label + '" aria-label="' + label + '"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true">' + ICONS[act] + '</svg></button>'; }
/* The home list's tabs (30 Dec 2026, his design): presentations and quizzes live apart. */
const TABS = [['all', 'All', 'All your work'], ['decks', 'Presentations', 'Presentations'], ['quizzes', 'Quizzes', 'Quizzes']], TAB_KEY = 'ph-lib-tab';
let tab = 'all';
try { const v = localStorage.getItem(TAB_KEY); if (TABS.some(function(t){ return t[0] === v; })) tab = v; } catch(e) {}
export function setLibTab(v){
  if (!TABS.some(function(t){ return t[0] === v; })) return;
  tab = v; try { localStorage.setItem(TAB_KEY, v); } catch(e) {}
  renderLibrary();
}
/* Under a presentation: the quiz it points to. Under a quiz: who uses it. */
function linkLine(d){
  if (d.quizOnly){ const u = usedBy(d.id); return '<p class="ulink">' + (u.length ? 'Used in ' + u.map(function(x){ return '“' + esc(x.title) + '”'; }).join(', ') : 'On its own') + '</p>'; }
  const q = Store.decks[d.quizRef]; if (!q) return '';
  const stops = d.slides.map(function(s, i){ return s.quiz ? i + 1 : 0; }).filter(Boolean);
  return '<button type="button" class="uquiz" data-act="edit" data-id="' + q.id + '" title="Open this quiz">↗ ' + esc(q.title) + (stops.length ? ', after slide ' + stops.join(' and ') : '') + '</button>';
}
export function deckCard(d){
  const t = d.theme, c = (d.slides[0] && d.slides[0].content) || {};
  const n = d.quiz ? d.quiz.questions.length : 0, meta = (d.date ? fmt(d.date) + ' · ' : '') + (d.quizOnly ? 'Quiz · ' + n + (n === 1 ? ' question' : ' questions') : d.slides.length + ' slides') + ' · ' + d.lang;
  /* The card shows the real first slide (with its 3D objects as stills). */
  return '<article class="card ucard">' +
    '<div class="mini-slide" data-open="' + d.id + '" title="Preview">' + slideBoxFit(d, d.slides[0]) + '</div>' +
    '<div class="card-body"><h4>' + esc(d.title) + '</h4><p>' + esc(meta) + '</p>' + linkLine(d) +
    '<div class="card-acts">' + (d.quizOnly ? '<button class="btn btn-primary sm" data-quiz-play="' + d.id + '" title="Play the quiz full screen">Play</button><button class="btn btn-ghost sm" data-act="edit" data-id="' + d.id + '">Edit questions</button>' : '<button class="btn btn-primary sm" data-present="' + d.id + '" title="Present full screen">Present</button><button class="btn btn-ghost sm" data-act="edit" data-id="' + d.id + '">Edit slides</button>') + '<span class="sp"></span>' +
    (quizOf(d) && !d.quizOnly ? '<button class="icb" data-quiz-play="' + d.id + '" title="Play the quiz alone" aria-label="Play the quiz alone"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M6.3 6.4a1.8 1.8 0 1 1 2.6 1.6c-.6.3-.9.6-.9 1.2M8 11.2v.1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>' : '') +
    iconBtn('rename', d.id, 'Edit details') + iconBtn('dup', d.id, 'Duplicate') + iconBtn('export', d.id, 'Download file to your laptop') + (d.quizOnly ? '' : iconBtn('share', d.id, 'Export as PDF or images')) + iconBtn('delete', d.id, 'Delete') +
    '</div></div></article>';
}
export function renderLibrary(){
  const lib = $('library'); if (!lib) return;
  const mine = Object.keys(Store.decks).map(function(k){ return Store.decks[k]; }).sort(function(a, b){ return b.updatedAt - a.updatedAt; });
  const decks = mine.filter(function(d){ return !d.quizOnly; }), quizzes = mine.filter(function(d){ return d.quizOnly; });
  const count = { all: DECKS.length + mine.length, decks: DECKS.length + decks.length, quizzes: quizzes.length };
  let h = '<div class="lib-tabs" role="group" aria-label="What to show">' + TABS.map(function(t){ return '<button type="button" data-act="libtab" data-v="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + ' <span>' + count[t[0]] + '</span></button>'; }).join('') + '</div>' +
    '<div class="sec-head lib-head"><h2>' + TABS.find(function(t){ return t[0] === tab; })[2] + '</h2><div class="lib-tools"><span id="sync" class="sync" role="status"></span>' +
    '<button class="btn btn-ghost sm" id="folder-btn" data-act="folder" hidden>Save to a folder</button>' +
    '<button class="btn btn-ghost sm" data-act="import">Import file</button><button class="btn btn-ghost sm" data-act="backup">Back up all</button>' +
    (KIT_OK ? '<button class="btn btn-ghost sm" data-act="kit" title="Write a folder on a USB stick that opens with your decks on any PC">Make USB kit</button>' : '') +
    '<button class="btn btn-primary sm" data-act="new">New</button></div></div><div class="grid">';
  if (tab !== 'quizzes') DECKS.forEach(function(d){
    h += '<button class="card" data-open="' + d.id + '" aria-label="Open ' + esc(d.title) + '">' + thumbHTML(d) + '<div class="card-body"><h4>' + esc(d.title) + '</h4><p>' + fmt(d.date) + ' · ' + d.slides.length + ' slides · ' + d.lang + ' · Built-in</p></div></button>';
  });
  (tab === 'all' ? mine : tab === 'decks' ? decks : quizzes).forEach(function(d){ h += deckCard(d); });
  const add = { all: ['New', 'A presentation with its slides, or a quiz on its own.'], decks: ['New presentation', 'Slides. A quiz of yours can be added to them.'], quizzes: ['New quiz', 'Questions on their own. Play them alone or from a presentation.'] }[tab];
  h += '<button class="card add" data-act="new"><div class="plus" aria-hidden="true">+</div><h4>' + add[0] + '</h4><p>' + add[1] + '</p></button></div>';
  lib.innerHTML = h;
  paintStatus();
  fitBoxes(lib);
  renderNextUp();
}

/* ---- Dialogs and toast ---- */
export let dlgKind = null, dlgData = null, toastT = 0;
export function toast(msg){ const el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function(){ el.classList.remove('on'); }, 3200); }
export function openDialog(kind, data){
  dlgKind = kind; dlgData = data || {}; resetAiBox(); $('dlg-body').classList.remove('nq-wide');
  let h = '';
  if (kind === 'new' || kind === 'rename'){
    const d = dlgData.deck, isNew = kind === 'new';
    h = '<h3 id="dlg-title">' + (isNew ? 'New presentation' : d.quizOnly ? 'Quiz details' : 'Deck details') + '</h3><form id="dlg-form" novalidate>' +
      (isNew ? '<div class="kind-pick" role="group" aria-label="What to make"><button type="button" data-kind="deck" aria-pressed="true"><b>Presentation</b><span>Slides, with a quiz if you like</span></button><button type="button" data-kind="quiz" aria-pressed="false"><b>Quiz</b><span>Only questions, no slides</span></button></div>' : '') +
      '<div class="field"><label for="f-title">Title</label><input id="f-title" maxlength="120" autocomplete="off" value="' + esc(d ? d.title : '') + '" placeholder="e.g. Les VLAN en entreprise"></div>' +
      '<div class="row2"><div class="field"><label for="f-date">Presentation date</label><input id="f-date" type="date" value="' + esc(d ? d.date : '') + '"></div>' +
      '<div class="field"><label for="f-module">Module or course</label><input id="f-module" maxlength="60" autocomplete="off" value="' + esc(d ? d.module : '') + '" placeholder="e.g. Biology"></div></div>';
    if (isNew){
      h += '<div class="field"><label for="f-lang">Slide language</label><select id="f-lang"><option value="FR">French</option><option value="EN">English</option></select></div>' +
        /* Start from (feature 7 after Phase 4): the three ready slides, my outline, or an AI's answer (from-ai.js). */
        '<div class="field"><span class="legend" id="lg-start">Start from</span><div class="seg-pick" role="radiogroup" aria-labelledby="lg-start">' +
        '<label><input type="radio" name="f-start" value="ready" checked> Three ready slides</label><label><input type="radio" name="f-start" value="outline"> My outline</label><label><input type="radio" name="f-start" value="ai"> From an AI</label></div>' + AI_BOX +
        '<div id="f-outline-box" hidden><textarea id="f-outline" rows="9" maxlength="20000" spellcheck="true" aria-label="Outline" placeholder="' + esc(OUTLINE_EXAMPLE) + '"></textarea>' +
        '<p class="hint"># deck title · ## a slide · - a point · &gt; your notes. A plain line starts a slide; an indented line is a point. <span id="f-outline-n"></span></p></div></div>' +
        '<div class="field"><span class="legend" id="lg-theme">Theme</span><div class="themes tg-scroll" role="radiogroup" aria-labelledby="lg-theme">' +
        THEME_GROUPS.map(function(g){
          return '<p class="tg-h">' + g[1] + '</p>' + Object.keys(THEMES).filter(function(k){ return THEMES[k].group === g[0]; }).map(function(k){
            return '<label class="theme-opt" title="' + esc(THEMES[k].about || THEMES[k].label) + '"><input type="radio" name="f-theme" id="f-theme-' + k + '" value="' + k + '"' + (k === 'studio' ? ' checked' : '') + '>' +
              '<span class="sw">' + themeSwatch(k) + '</span>' + themeName(k) + '</label>';
          }).join('');
        }).join('') + '</div></div>';
    }
    h += '<div class="actions"><button type="button" class="btn btn-ghost" data-act="dlg-close">Cancel</button><button type="submit" class="btn btn-primary">' + (isNew ? 'Create deck' : 'Save') + '</button></div></form>';
  } else if (kind === 'share'){
    /* Export (export.js): PDF everywhere; images in the desktop app only (browsers cannot photograph their own 3D). */
    const d = dlgData.deck;
    h = '<h3 id="dlg-title">Export “' + esc(d.title) + '”</h3><p>' + (CAN_IMAGES ? 'Every slide exactly as on the projector, 3D included, at 1920 × 1080. You choose where to save it.' : 'PDF: your browser’s print window opens; choose “Save as PDF”. The 3D shows as still pictures. Images need the desktop app.') + '</p>' +
      '<div class="actions"><button class="btn btn-ghost" data-act="dlg-close">Cancel</button>' +
      (CAN_IMAGES ? '<button class="btn btn-ghost" data-act="share-png" data-id="' + d.id + '">Images (one PNG per slide)</button>' : '') +
      (CAN_IMAGES ? '<button class="btn btn-ghost" data-act="share-pptx" data-id="' + d.id + '" title="Text you can edit in PowerPoint; the design, 3D, charts and code as a picture behind it; your notes">PowerPoint (.pptx)</button>' : '') +
      '<button class="btn btn-primary" data-act="share-pdf" data-id="' + d.id + '">PDF (all slides)</button></div>';
  } else if (kind === 'kit'){
    h = kitDialogHTML();
  } else if (kind === 'sponsor'){
    h = sponsorDialogHTML();
  } else if (kind === 'support'){
    h = supportDialogHTML();
  } else if (kind === 'update'){
    h = updateDialogHTML();
  } else if (kind === 'delete'){
    const d = dlgData.deck;
    h = '<h3 id="dlg-title">Delete “' + esc(d.title) + '”?</h3><p>It will be removed from this browser' + (Store.dir ? ', and its file will be deleted from the folder ' + esc(folderLabel()) : '') + '. Download it first if you might want it back.</p>' +
      (d.quizOnly && usedBy(d.id).length ? '<p><b>Used in ' + usedBy(d.id).map(function(x){ return '“' + esc(x.title) + '”'; }).join(', ') + '.</b> Without it, that presentation has no quiz.</p>' : '') +
      '<div class="actions"><button class="btn btn-ghost" data-act="export" data-id="' + d.id + '">Download first</button><button class="btn btn-ghost" data-act="dlg-close">Cancel</button><button class="btn btn-primary" data-act="delete-yes" data-id="' + d.id + '">Delete</button></div>';
  }
  $('dlg-body').innerHTML = h; $('dlg').hidden = false;
  fillStills($('dlg-body'));
  const f = $('dlg-body').querySelector('input:not([type=radio]),textarea,.btn-primary');
  if (f) setTimeout(function(){ f.focus(); }, 30);
}
export function closeDialog(){ $('dlg').hidden = true; dlgKind = null; dlgData = null; }
document.addEventListener('submit', function(e){
  if (e.target.id !== 'dlg-form') return;
  e.preventDefault();
  let title = $('f-title').value.trim();
  const fromOutline = dlgKind === 'new' && document.querySelector('input[name="f-start"]:checked') && document.querySelector('input[name="f-start"]:checked').value === 'outline';
  if (!title && fromOutline) title = parseOutline($('f-outline').value).title;
  const fromAi = dlgKind === 'new' && !!document.querySelector('input[name="f-start"][value="ai"]:checked');
  if (fromAi){ createFromAi(title); return; }
  if (!title){ $('f-title').focus(); toast('Give the deck a title'); return; }
  const date = $('f-date').value, module = $('f-module').value.trim();
  if (dlgKind === 'new'){
    const th = document.querySelector('input[name="f-theme"]:checked');
    const d = starterDeck({ title: title, date: date, module: module, lang: $('f-lang').value, preset: th ? th.value : 'studio' });
    /* From an outline: the same deck (theme, details), with the outline's slides instead. */
    const st = document.querySelector('input[name="f-start"]:checked');
    if (st && st.value === 'outline'){
      const o = parseOutline($('f-outline').value);
      if (!o.slides.length && !o.title){ $('f-outline').focus(); toast('Write the outline first: one line per slide, with - before each point'); return; }
      const n = normDeck(Object.assign({}, d, { slides: outlineSlides(o, title, module, d.lang) }));
      if (n){ saveDeck(n); closeDialog(); toast('Created “' + n.title + '” with ' + n.slides.length + ' slides'); if (view.openEditor) view.openEditor(n.id); }
      return;
    }
    saveDeck(d); closeDialog(); toast('Created “' + d.title + '”');
    if (view.openEditor) view.openEditor(d.id);
  } else if (dlgKind === 'rename' && dlgData.deck && Store.decks[dlgData.deck.id]){
    const d = clone(Store.decks[dlgData.deck.id]);
    d.title = title.slice(0, 120); d.date = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : ''; d.module = module.slice(0, 60);
    saveDeck(normDeck(d)); closeDialog(); toast('Saved');
  }
});
/* "Quiz" in the New window opens the quiz's own two steps; "Presentation" comes back. */
document.addEventListener('click', function(e){
  const b = e.target.closest('[data-kind]'); if (!b) return;
  if (b.dataset.kind === 'quiz' && dlgKind === 'new'){ const t = $('f-title') ? $('f-title').value.trim() : ''; dlgKind = 'quiz'; openNewQuiz(t); }
  else if (b.dataset.kind === 'deck' && dlgKind === 'quiz'){ $('dlg-body').classList.remove('nq-wide'); openDialog('new'); }
});
/* The AI's slides in a new deck. The title typed by hand wins over the AI's. */
let making = false;
async function createFromAi(title){
  if (making) return; making = true;
  try {
    const th = document.querySelector('input[name="f-theme"]:checked'), preset = th ? th.value : 'studio';
    const date = $('f-date').value, module = $('f-module').value.trim();
    const r = await readAiAnswer($('f-ai').value, aiThemeByHand() ? preset : '');
    if (dlgKind !== 'new') return;
    if (!r){ $('f-ai').focus(); toast('Paste the answer of the AI first'); return; }
    const name = (title || r.deck.title).slice(0, 120);
    const d = starterDeck({ title: name, date: date, module: module, lang: r.deck.lang, preset: preset });
    const n = normDeck(Object.assign({}, d, { slides: r.deck.slides, lang: r.deck.lang }));
    if (!n){ toast('These slides could not be made'); return; }
    saveDeck(n); closeDialog(); toast('Created “' + n.title + '” with ' + n.slides.length + ' slides'); if (view.openEditor) view.openEditor(n.id);
  } finally { making = false; }
}
export function handleAct(a){
  const act = a.dataset.act, id = a.dataset.id, d = id ? Store.decks[id] : null;
  if (act === 'libtab') setLibTab(a.dataset.v);
  else if (act === 'new'){ openDialog('new'); if (tab === 'quizzes'){ const k = $('dlg-body').querySelector('[data-kind="quiz"]'); if (k) k.click(); } }
  else if (act === 'import') $('file').click();
  else if (act === 'folder') folderAction();
  else if (act === 'edit' && d && view.openEditor) view.openEditor(id);
  else if (act === 'backup') backupAll();
  else if (act === 'kit') openDialog('kit');
  else if (act === 'support') openDialog('support');
  else if (act === 'sponsor') openDialog('sponsor');
  else if (act === 'sponsor-github' || act === 'sponsor-paypal') openSponsor(act);
  else if (act === 'update'){ openDialog('update'); openUpdates(); }
  else if (act.indexOf('up-') === 0) updateAct(act);
  else if (act === 'support-open'){ if (openSupportForm()) closeDialog(); }
  else if (act === 'kit-make') makeKit(toast);
  else if (act === 'rename' && d) openDialog('rename', { deck: d });
  else if (act === 'dup' && d){
    const c = clone(d); c.id = uid('d'); c.title = (d.title + ' (copy)').slice(0, 120); c.createdAt = Date.now();
    /* Fresh ids for every slide and item, so the copy never shares ids with the original. */
    c.slides.forEach(function(s){ s.id = uid('s'); s.items.forEach(function(it){ it.id = uid('i'); }); });
    saveDeck(normDeck(c)); toast('Duplicated “' + d.title + '”');
  }
  else if (act === 'export' && d) exportDeck(id);
  else if (act === 'share' && d) openDialog('share', { deck: d });
  else if ((act === 'share-pdf' || act === 'share-png' || act === 'share-pptx') && d){ closeDialog(); startExport(id, act.slice(6)); }
  else if (act === 'delete' && d) openDialog('delete', { deck: d });
  else if (act === 'delete-yes' && d){ const t = d.title; deleteDeck(id); closeDialog(); toast('Deleted “' + t + '”'); }
  else if (act === 'dlg-close') closeDialog();
}
$('file').addEventListener('change', function(e){
  const f = e.target.files && e.target.files[0]; e.target.value = '';
  if (!f) return;
  if (f.size > 5e6){ toast('That file is too large to be a deck file'); return; }
  f.text().then(importText).catch(function(){ toast('Could not read that file'); });
});
$('dlg').addEventListener('click', function(e){ if (e.target.id === 'dlg') closeDialog(); });
document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !$('dlg').hidden){ e.stopPropagation(); closeDialog(); } }, true);

ui.render = renderLibrary; ui.toast = toast;

/* New deck, Start from: show the outline box only for "My outline", with a live count of slides. */
document.addEventListener('change', function(e){
  if (e.target.name !== 'f-start') return;
  const box = $('f-outline-box'); if (!box) return;
  box.hidden = e.target.value !== 'outline';
  $('f-ai-box').hidden = e.target.value !== 'ai';
  if (!box.hidden) $('f-outline').focus();
  if (e.target.value === 'ai') $('f-ai').focus();
});
document.addEventListener('input', function(e){
  if (e.target.id !== 'f-outline') return;
  const o = parseOutline(e.target.value), n = $('f-outline-n');
  if (n) n.textContent = o.slides.length ? '(' + (o.slides.length + 1) + ' slides with the cover)' : '';
});
