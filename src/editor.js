import { setLibTab } from './library.js';
/* The slide editor (Phase B), Canva style:
     top bar     back to the hub, deck title, save state, undo / redo, Present (Phase D)
     left rail   Layouts, Text, Shapes, 3D (Phase C), Theme; each opens a side panel
     canvas      the current slide, as large as fits
     notes       speaker notes for the current slide (toggle)
     strip       every slide: click to open, drag to reorder, duplicate, delete, add
   Every change goes through change(), which records an undo step, redraws and saves. */
import { $, clamp } from './util.js';
import { view } from './view.js';
import { setScene, showObjects, hideObjects, objectsMoving, objectStill, hasStill, objectPick, objectProject } from './engine.js';
import { TAG_MAX, TAG_LEN, TAG_MORE, TAG_TYPES, TAG_LOOKS, TAG_CHOICES, normTagStyle, moveTags, floatTags } from './tags.js';
import { openDeck } from './deck.js';
import { OBJECTS, OBJECT_GROUPS, OBJECT_BY_ID, objectView, defaultPose } from './objects.js';
import { PARTS, partsOf, labelSlots, LABEL_MAX } from './parts.js';
import { Store, ui, clone, uid, esc, normDeck, normSlide, normItem, tidyGroups, saveDeck, FONTS, THEMES, addPreset, deletePreset, exportPresets } from './store.js';
import { themeD3, themeIsDark } from './themes.js';
import { addAsset, assetURL, assetMeta, assetsOf, hasAsset } from './assets.js';
import { ENTRANCES, LOOPS, TEXT_FX, TRANSITIONS, EASES, DIRS, motionCSS, playItem, playText, resetText, playTransition, entranceMoves, entranceTurns, loopSizes, groupPivot } from './motion.js';
import { THEME_GROUPS, themeSwatch, themeName, fillStills } from './theme-gallery.js';
import { slideBox, LAYOUT_INFO, placeTags, fmtStyle, stillQuery } from './slide-render.js';
import { ICON_GROUPS, ICON_NOTICE, hasIcon, iconSVG, iconLabel, searchIcons } from './icons.js';
import { themeIssues } from './color.js';
import { LANGS } from './code.js';
import { CHART_KINDS } from './chart.js';
import { SHAPE_KINDS } from './shapes.js';
import { syncConnectors, connectorHTML } from './connector.js';
import { quizPanel, quizPanelClick, quizStopCount, quizChips, refreshQuestions, closeQuestions, openQuestions } from './quiz-editor.js';
import { playAlone } from './quiz-live.js';

/* ---------- theme panel data (B4) ----------
   A calm palette per color role, one click away; Custom opens the system color picker for any
   color. The readability check below the colors warns about loud or low-contrast choices. */
const ROLES = [['accent', 'Accent'], ['fg', 'Text'], ['muted', 'Secondary text'], ['bg', 'Background'], ['surface', 'Surface']];
const PALETTE = {
  accent: [['Steel', '#88AAFF'], ['Teal', '#7FC4C9'], ['Ice', '#AEDDE8'], ['Lavender', '#A9A2E8'], ['Slate', '#9AA7BD'], ['Sage', '#9CC5A8'], ['Sand', '#D8C9A8'], ['Royal', '#2F5BD3'], ['Deep teal', '#1F7A80']],
  fg: [['Snow', '#E9EEF6'], ['Fog', '#ECEEF0'], ['White', '#FFFFFF'], ['Ink', '#15202E'], ['Charcoal', '#1B1F24']],
  muted: [['Steel grey', '#8E9AB1'], ['Stone', '#9AA1A9'], ['Haze', '#A6B0C3'], ['Slate', '#5A6676'], ['Ash', '#6B7280']],
  bg: [['Studio night', '#080C15'], ['Graphite', '#101214'], ['Deep ink', '#0F1626'], ['Pine', '#0E1A18'], ['Plum night', '#15121D'], ['Paper', '#F4F5F2'], ['White', '#FFFFFF'], ['Mist', '#EEF2F7']],
  surface: [['Night', '#111A2A'], ['Graphite', '#1A1D21'], ['Deep ink', '#162036'], ['White', '#FFFFFF'], ['Cloud', '#E8ECF2']]
};
const ROLE_NAME = { accent: 'Accent', fg: 'Text', muted: 'Secondary text', bg: 'Background', surface: 'Surface' };

const ICON = {
  layouts: '<rect x="2.5" y="3.5" width="15" height="13" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M2.5 8h15M8 8v8.5" stroke="currentColor" stroke-width="1.4"/>',
  text: '<path d="M4 5h12M10 5v11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  shapes: '<rect x="2.5" y="9" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.4"/><circle cx="13.5" cy="7" r="4" stroke="currentColor" stroke-width="1.4"/>',
  obj: '<path d="M10 2.5l6.5 3.7v7.6L10 17.5l-6.5-3.7V6.2zM10 10l6.5-3.8M10 10v7.5M10 10L3.5 6.2" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>',
  theme: '<circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.4"/><circle cx="7" cy="8" r="1.4" fill="currentColor"/><circle cx="12.5" cy="7" r="1.4" fill="currentColor"/><circle cx="13" cy="12" r="1.4" fill="currentColor"/>',
  dup: '<rect x="5.5" y="5.5" width="8" height="8" rx="1.8" stroke="currentColor" stroke-width="1.4"/><path d="M10.5 3.2A1.8 1.8 0 0 0 9 2.5H4.3A1.8 1.8 0 0 0 2.5 4.3V9a1.8 1.8 0 0 0 .7 1.5" stroke="currentColor" stroke-width="1.4"/>',
  image: '<rect x="2.5" y="4" width="15" height="12" rx="2" stroke="currentColor" stroke-width="1.4"/><circle cx="7.3" cy="8.4" r="1.6" stroke="currentColor" stroke-width="1.3"/><path d="M3 14.6l4.4-4 3.4 3 2.6-2.1 4.1 3.4" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
  motion: '<circle cx="12.5" cy="10" r="4" stroke="currentColor" stroke-width="1.4"/><path d="M2.5 6.5h4.5M1.5 10h5M2.5 13.5h4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  quiz: '<rect x="2.5" y="3.5" width="15" height="13" rx="2.5" stroke="currentColor" stroke-width="1.4"/><path d="M7.9 8.2a2.1 2.1 0 1 1 3 1.9c-.6.3-.9.7-.9 1.3M10 13.4v.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
  del: '<path d="M3 4.5h10M6.3 4.5V3h3.4v1.5M4.6 4.5l.6 8.5h5.6l.6-8.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>'
};
const svg = function(p, vb){ return '<svg viewBox="0 0 ' + (vb || 20) + ' ' + (vb || 20) + '" fill="none" aria-hidden="true">' + p + '</svg>'; };
const HISTORY = 100;
/* The editor's own state. deck is a working copy; every change is saved back to the store. */
const ed = { id: null, deck: null, at: 0, past: [], future: [], fly: null, notes: false, saveT: 0, built: false, ro: null, sel: null, multi: [], fsel: null, zoom: null };

/* ---------- open / close ---------- */
function build(){
  if (ed.built) return; ed.built = true;
  const rail = [['layouts', 'Layouts'], ['text', 'Text'], ['shapes', 'Shapes'], ['image', 'Images'], ['obj', '3D'], ['motion', 'Motion'], ['quiz', 'Quiz'], ['theme', 'Theme']];
  motionCSS();
  $('editor').innerHTML =
    '<header class="ed-top">' +
      '<button class="ib" data-ed="hub" title="Back to the hub">' + svg('<path d="M10 3L5 8l5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>', 16) + 'Hub</button>' +
      '<span class="ed-title" id="ed-title"></span><span class="ed-saved" id="ed-saved" data-s="saved">Saved</span><span class="grow"></span>' +
      '<button class="ib" data-ed="undo" id="ed-undo" title="Undo (Ctrl+Z)">' + svg('<path d="M6 4L3 7l3 3M3.5 7H10a3.5 3.5 0 0 1 0 7H8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>', 16) + 'Undo</button>' +
      '<button class="ib" data-ed="redo" id="ed-redo" title="Redo (Ctrl+Y)">' + svg('<path d="M10 4l3 3-3 3M12.5 7H6a3.5 3.5 0 0 0 0 7h2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>', 16) + 'Redo</button>' +
      '<button class="btn btn-primary sm" data-ed="present" title="Present from this slide (Esc comes back here)">' + svg('<path d="M5 3.5v9l7-4.5-7-4.5z" fill="currentColor"/>', 16) + 'Present</button>' +
    '</header>' +
    '<nav class="ed-rail" aria-label="Tools">' + rail.map(function(r){
      return '<button data-fly="' + r[0] + '" aria-pressed="false"' + '>' + svg(ICON[r[0]]) + r[1] + '</button>';
    }).join('') + '</nav>' +
    '<aside class="ed-fly" id="ed-fly" aria-label="Tool panel"><div class="ed-fly-in" id="ed-fly-in"></div></aside>' +
    '<div class="ed-canvas" id="ed-canvas"></div>' +
    '<div class="ed-notes" id="ed-notes" hidden><label for="ed-notes-text">Speaker notes · this slide</label><textarea id="ed-notes-text" placeholder="What you want to say on this slide. Only you see this, with N while presenting."></textarea></div>' +
    '<footer class="ed-strip" id="ed-strip" aria-label="Slides"></footer>' +
    '<input type="file" id="ed-img-file" accept="image/*" multiple hidden>' +
    '<input type="file" id="ed-vid-file" accept="video/mp4,video/webm" hidden>';
  $('editor').addEventListener('click', onClick);
  /* Theme panel inputs: the custom color picker (live while dragging) and the font menus. */
  $('editor').addEventListener('input', function(e){
    const t = e.target;
    if (t.matches('input[type="color"][data-role]')) setThemeColor(t.dataset.role, t.value, true);
    else if (t.matches('input[data-ov]')) setObjView(t.dataset.ov, t.value, true);
    else if (t.matches('input[data-mtr]')) setMotionTune(t.dataset.mtr, t.value);
    else if (t.matches('input[data-opr]')) setObjPart(t.dataset.opr, t.value, true);
    else if (t.matches('input[data-olab]')) setObjLabel(t.dataset.olab, t.value);
    else if (t.matches('input[data-owt]')) setOwnText(+t.dataset.owt, 't', t.value);
    else if (t.matches('input[data-owd]')) setOwnText(+t.dataset.owd, 'd', t.value);
    else if (t.id === 'ed-icon-q'){ icQ = t.value; paintIcons(); }
    else if (t.id === 'ed-i3-q'){ i3Q = t.value; paintIcon3(); }
    else if (t.id === 'ed-obj-q'){ objQ = t.value; findObjects(); }
    else if (t.matches('input[data-clabel]')) setConnLabel(t.value);
  });
  $('editor').addEventListener('change', function(e){
    const t = e.target;
    if (t.matches('input[type="color"][data-role]')){ lastMerge = null; draw(); }
    else if (t.matches('select[data-font]')){ const key = t.dataset.font, v = t.value; change(function(d){ d.theme[key] = v; }); }
    else if (t.matches('#ed-tools input[data-ipn]')) itemAction(t.dataset.ipn === 'hl' ? 'hl-set' : 'size-set', t.value);
    else if (t.matches('input[data-qpn]')) quizStopCount(t.value, quizApi);
    else if (t.matches('input[data-mon]')) setMotionNumber(t.dataset.mon, t.value);
    else if (t.matches('input[data-ov]')) objViewDone();
    else if (t.matches('input[data-mtr]')) motionTuneDone(t.dataset.mtr);
    else if (t.matches('input[data-opr]')) objViewDone();
    else if (t.matches('input[data-olab], input[data-owt], input[data-owd]')){ lastMerge = null; refreshThumb(ed.at); }
    else if (t.matches('#ed-tools select[data-ipsel]')) itemAction(t.dataset.ipsel, t.value);
  });
  $('ed-notes-text').addEventListener('input', onNotes);
  /* The preset name field: Enter saves, Esc cancels. */
  $('editor').addEventListener('keydown', function(e){
    if (!e.target.matches || !e.target.matches('input[data-psname]')) return;
    if (e.key === 'Enter'){ e.preventDefault(); presetAction({ dataset: { psok: e.target.dataset.psname } }); }
    else if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); ed.psave = null; drawFly(); }
  });
  $('ed-img-file').addEventListener('change', function(e){ const f = e.target.files; if (f && f.length) addImageFiles(f, null); e.target.value = ''; });
  $('ed-vid-file').addEventListener('change', function(e){ const f = e.target.files; if (f && f.length) addImageFiles(f, null); e.target.value = ''; });
  bindImageDrop();
  bindDrag();
  bindItems();
  $('ed-canvas').addEventListener('wheel', onCanvasWheel, { passive: false });
  /* A plain mouse wheel moves the strip of slides sideways. */
  $('ed-strip').addEventListener('wheel', function(e){ if (e.ctrlKey || e.metaKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return; e.preventDefault(); $('ed-strip').scrollLeft += e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY; }, { passive: false });
  ed.ro = new ResizeObserver(function(){ drawCanvas(); });
  ed.ro.observe($('ed-canvas'));
}
export function openEditor(id){
  const d = Store.decks[id]; if (!d){ location.hash = 'hub'; return; }
  build();
  /* Keep the working copy (and its undo history) when coming back to the same deck, unless the
     deck was changed elsewhere since (renamed in the library, or newer from the folder). */
  if (ed.id !== id || d.updatedAt > ed.deck.updatedAt){ ed.id = id; ed.deck = clone(d); ed.at = 0; ed.past = []; ed.future = [];
    /* After a reload of the page: the same slide. */
    try { const w = JSON.parse(sessionStorage.getItem('ph-edit-at') || 'null'); if (w && w.id === id) ed.at = clamp(w.at | 0, 0, ed.deck.slides.length - 1); } catch(e) {} }
  view.mode = 'editor'; view.editId = id;
  $('hub').hidden = true; $('deck').hidden = true; $('editor').hidden = false;
  document.body.classList.add('editor-mode'); document.body.classList.remove('deck-mode', 'idle');
  $('gl').style.opacity = 0;
  try { history.replaceState(null, '', '#edit-' + id); } catch(e) {}
  draw();
  /* A quiz on its own has no slides to edit: its questions open at once. */
  $('editor').classList.toggle('quiz-only', !!ed.deck.quizOnly);
  const go2 = $('editor').querySelector('[data-ed="present"]'); if (go2 && go2.lastChild) go2.lastChild.textContent = ed.deck.quizOnly ? 'Play' : 'Present';
  if (ed.deck.quizOnly) openQuestions(quizApi);
}
export function closeEditor(){
  if (view.mode !== 'editor') return;
  closeQuestions();
  stopPreview();
  flush();
  $('editor').hidden = true; $('hub').hidden = false; document.body.classList.remove('editor-mode');
  view.mode = 'hub'; view.editId = null;
  setScene('hub', true);
}
view.openEditor = openEditor; view.closeEditor = closeEditor;

/* ---------- changes, undo, save ---------- */
function snap(){ return JSON.stringify({ deck: ed.deck, at: ed.at }); }
function restore(s){ const o = JSON.parse(s); ed.deck = o.deck; ed.at = clamp(o.at, 0, ed.deck.slides.length - 1); }
/* change(fn, { merge }) runs fn on the working deck. merge: a key, so a burst of typing in the
   same field becomes one undo step instead of one per letter. */
let lastMerge = null, lastMergeT = 0;
function change(fn, opt){
  const merge = opt && opt.merge, now = Date.now();
  if (!(merge && merge === lastMerge && now - lastMergeT < 1200)){
    ed.past.push(snap()); if (ed.past.length > HISTORY) ed.past.shift();
  }
  lastMerge = merge || null; lastMergeT = now;
  ed.future = [];
  fn(ed.deck);
  ed.deck.slides.forEach(function(s){ s.items = s.items.filter(function(i){ return i.type !== 'connector' || (s.items.some(function(x){ return x.id === i.props.from; }) && s.items.some(function(x){ return x.id === i.props.to; })); }); syncConnectors(s); });
  ed.at = clamp(ed.at, 0, ed.deck.slides.length - 1);
  scheduleSave();
  if (!(opt && opt.quiet)) draw();
  else paintUndo();
}
function undo(){ if (!ed.past.length) return; ed.future.push(snap()); restore(ed.past.pop()); lastMerge = null; scheduleSave(); draw(); }
function redo(){ if (!ed.future.length) return; ed.past.push(snap()); restore(ed.future.pop()); lastMerge = null; scheduleSave(); draw(); }
function scheduleSave(){
  const el = $('ed-saved'); el.dataset.s = 'saving'; el.textContent = 'Saving…';
  clearTimeout(ed.saveT); ed.saveT = setTimeout(flush, 300);
}
function flush(){
  if (!ed.saveT || !ed.deck) return;
  clearTimeout(ed.saveT); ed.saveT = 0;
  const d = normDeck(clone(ed.deck)); if (!d) return;
  saveDeck(d);
  ed.deck.updatedAt = d.updatedAt;
  const el = $('ed-saved'); if (el){ el.dataset.s = 'saved'; el.textContent = Store.dir ? 'Saved to folder' : 'Saved'; }
}

/* ---------- live quiz (quiz-editor.js) ---------- */
let back = null;
const quizApi = { deck: function(){ return ed.deck; }, at: function(){ return ed.at; }, change: change, redraw: function(){ lastMerge = null; draw(); }, go: go,
  undo: function(){ undo(); refreshQuestions(); }, redo: function(){ redo(); refreshQuestions(); }, toast: function(t){ ui.toast(t); },
  pickImage: function(file){ return /^image\//.test(file.type) ? addAsset(file).then(function(a){ return a.id; }) : Promise.reject(new Error('That file is not an image')); },
  /* A quiz opened from a presentation: closing it comes back to the same slide. */
  toQuizzes: function(){ flush(); setLibTab('quizzes'); location.hash = 'hub'; setTimeout(function(){ const l = $('library'); if (l) l.scrollIntoView(); }, 60); },
  open: function(id){ back = { id: ed.id, at: ed.at }; flush(); location.hash = 'edit-' + id; },
  exit: function(){
    flush(); const b = back; back = null;
    if (b && Store.decks[b.id]){ try { sessionStorage.setItem('ph-edit-at', JSON.stringify(b)); } catch(e) {} location.hash = 'edit-' + b.id; }
    else location.hash = 'hub';
  },
  play: function(){ const id = ed.id; stopPreview(); flush(); closeEditor(); playAlone(id, 'edit:' + id); } };

/* ---------- drawing ---------- */
function draw(){
  if (!ed.deck) return;
  $('ed-title').textContent = ed.deck.title;
  /* The theme list is long: redrawing keeps the panel where it was scrolled to. */
  const flyIn = $('ed-fly-in'), flyTop = flyIn.scrollTop;
  drawStrip(); drawCanvas(); drawFly(); paintUndo();
  flyIn.scrollTop = flyTop;
  const n = $('ed-notes-text'); if (document.activeElement !== n) n.value = ed.deck.slides[ed.at].note || '';
  $('ed-notes').hidden = !ed.notes;
  document.querySelectorAll('#editor [data-fly]').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.fly === ed.fly)); });
  const nb = $('ed-notes-btn'); if (nb) nb.setAttribute('aria-pressed', String(ed.notes));
}
function paintUndo(){ $('ed-undo').disabled = !ed.past.length; $('ed-redo').disabled = !ed.future.length; }
/* ---------- zoom ----------
   ed.zoom is null for Fit (the whole slide fits the canvas), or a scale where 1 = 100% (the slide
   at its real 1920x1080 size). Zoomed in, the canvas scrolls. Ctrl + wheel (or a touchpad pinch)
   zooms around the pointer; Ctrl + plus / minus step through ZOOMS; Ctrl + 0 goes back to Fit. */
const ZOOMS = [.25, .33, .5, .67, .75, 1, 1.25, 1.5, 2, 3];
let fitK = .4;
function curZoom(){ return ed.zoom || fitK; }
/* Where the pointer (or the canvas center) sits on the slide, so zooming keeps that point still. */
function anchorAt(cx, cy){
  const c = $('ed-canvas'), box = c && c.querySelector('.u-box'); if (!box) return null;
  const cr = c.getBoundingClientRect();
  if (cx == null){ cx = cr.left + cr.width / 2; cy = cr.top + cr.height / 2; }
  const b = box.getBoundingClientRect();
  return { cx: cx, cy: cy, fx: (cx - b.left) / b.width, fy: (cy - b.top) / b.height };
}
function setZoom(k, anchor){
  if (k != null){ k = clamp(k, .1, 4); if (Math.abs(k - fitK) < .005) k = null; }
  if (k === ed.zoom) return;
  ed.zoom = k;
  drawCanvas(anchor || anchorAt());
}
function zoomStep(dir, anchor){
  const cur = curZoom();
  let next = dir > 0 ? ZOOMS.find(function(z){ return z > cur + .005; }) : ZOOMS.slice().reverse().find(function(z){ return z < cur - .005; });
  if (next == null) next = dir > 0 ? 4 : .1;
  /* Stepping across Fit lands on Fit first. */
  if ((dir > 0 && cur < fitK - .005 && next > fitK) || (dir < 0 && cur > fitK + .005 && next < fitK)) next = null;
  setZoom(next, anchor);
}
function paintZoom(){
  const v = $('ed-zoom-v'); if (!v) return;
  v.textContent = (ed.zoom ? '' : 'Fit · ') + Math.round(curZoom() * 100) + '%';
  v.setAttribute('aria-pressed', String(!ed.zoom));
}
function drawCanvas(anchor){
  if (!ed.deck || $('editor').hidden) return;
  if (editing) endEdit();
  if (itemEditing) endItemEdit();
  const c = $('ed-canvas'), w = Math.max(200, c.clientWidth - 56), h = Math.max(120, c.clientHeight - 56);
  fitK = Math.min(w, h * 16 / 9) / 1920;
  const width = Math.max(120, Math.floor(1920 * curZoom()));
  c.innerHTML = slideBox(ed.deck, ed.deck.slides[ed.at], width, { editing: true });
  if (anchor){
    const b = c.querySelector('.u-box').getBoundingClientRect();
    c.scrollLeft += (b.left + anchor.fx * b.width) - anchor.cx;
    c.scrollTop += (b.top + anchor.fy * b.height) - anchor.cy;
  }
  if (playing){ const pe = c.querySelector('[data-item="' + playing + '"]'); if (pe) pe.classList.add('is-playing'); else stopPreview(); }
  drawSelection();
  paintZoom();
}
/* Ctrl + wheel and touchpad pinch: smooth zoom around the pointer, one redraw per frame. */
let wheelK = null, wheelA = null, wheelRaf = 0;
function onCanvasWheel(e){
  if (!(e.ctrlKey || e.metaKey)) return;
  e.preventDefault();
  wheelK = clamp((wheelK || curZoom()) * Math.exp(-e.deltaY * .0025), .1, 4);
  wheelA = anchorAt(e.clientX, e.clientY);
  if (!wheelRaf) wheelRaf = requestAnimationFrame(function(){ wheelRaf = 0; const k = wheelK; wheelK = null; setZoom(k, wheelA); });
}
function drawStrip(){
  const d = ed.deck, chips = quizChips(d);
  $('ed-strip').innerHTML = d.slides.map(function(s, i){
    return '<div class="ed-th" role="button" tabindex="0" draggable="true" data-go="' + i + '" aria-current="' + (i === ed.at) + '" aria-label="Slide ' + (i + 1) + '">' +
      '<span class="n">' + (i + 1) + '</span>' + slideBox(d, s, 160) +
      '<span class="acts"><span data-sa="dup" title="Duplicate slide">' + svg(ICON.dup, 16) + '</span>' +
      (d.slides.length > 1 ? '<span data-sa="del" title="Delete slide">' + svg(ICON.del, 16) + '</span>' : '') + '</span></div>' + chips[i];
  }).join('') +
    '<button class="ed-add" data-ed="add" title="Add a slide after this one" aria-label="Add slide">+</button><span class="grow"></span>' +
    '<span class="ed-tail"><span class="ed-zoom" role="group" aria-label="Zoom"><button data-ed="zoom-out" title="Zoom out (Ctrl + minus)" aria-label="Zoom out">−</button>' +
    '<button data-ed="zoom-fit" id="ed-zoom-v" title="Fit the slide (Ctrl + 0)" aria-pressed="true">Fit</button>' +
    '<button data-ed="zoom-in" title="Zoom in (Ctrl + plus, or Ctrl + wheel)" aria-label="Zoom in">+</button></span>' +
    '<button class="btn btn-ghost sm" id="ed-notes-btn" data-ed="notes" aria-pressed="false">Notes</button></span>';
  try { sessionStorage.setItem('ph-edit-at', JSON.stringify({ id: ed.id, at: ed.at })); } catch(e) {}
  const cur = $('ed-strip').querySelector('[aria-current="true"]');
  if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function drawFly(){
  const f = $('ed-fly'), inn = $('ed-fly-in');
  f.classList.toggle('open', !!ed.fly);
  /* The motion dots on the slide show only while the Motion panel is open (styles.css). */
  $('editor').classList.toggle('mo-open', ed.fly === 'motion');
  if (!ed.fly){ inn.innerHTML = ''; return; }
  drawFlyPanel(inn);
  if (ed.fly === 'theme') fillStills(inn);
}
function drawFlyPanel(inn){
  const s = ed.deck.slides[ed.at];
  if (ed.fly === 'layouts'){
    inn.innerHTML = '<h4>Layout of this slide</h4><p>Your text is kept when you switch.</p><div class="ed-lays">' + LAYOUT_INFO.map(function(l){
      const demo = sampleSlide(l.id);
      return '<button class="ed-lay" data-lay="' + l.id + '" aria-pressed="' + (s.layout === l.id) + '">' + slideBox(ed.deck, demo, 108) + l.label + '</button>';
    }).join('') + '</div>' +
      (blockFmt('rule').off && s.layout === 'cover' ? '<p style="margin-top:16px"><button class="btn btn-ghost sm" data-ed="show-rule">Show the accent line again</button></p>' : '');
  } else {
    if (ed.fly === 'text'){
      inn.innerHTML = '<h4>Text</h4><p><b>Click any text on the slide</b> to type in it: the eyebrow, the title, the subtitle or a point.</p>' +
        '<p>In a list, <b>Enter</b> starts the next point and <b>Backspace</b> at the start of a point joins it to the one above. <b>Shift+Enter</b> is a line break.</p>' +
        '<h4>Add a text box</h4><div class="ed-adds">' +
        '<button class="btn btn-ghost ed-add-t" data-add="title" style="font-family:var(--f-display);font-weight:800;font-size:18px">Add a title</button>' +
        '<button class="btn btn-ghost ed-add-t" data-add="body">Add body text</button>' +
        '<button class="btn btn-ghost ed-add-t" data-add="label" style="font-family:var(--f-mono);font-size:11px;letter-spacing:.14em">ADD A LABEL</button></div>' +
        '<p>A text box can go anywhere. Drag it, resize it from the handles, and double-click to type.</p>' +
        '<h4>Add a code block</h4><p>Code with colors for its language (HTML, CSS, JavaScript, Python, SQL...), in an editor window or plain. Double-click it to change the code.</p>' +
        '<div class="ed-adds"><button class="btn btn-ghost ed-add-t" data-add="code" style="font-family:var(--f-mono);font-size:13px">{ } Add a code block</button></div>';
    } else if (ed.fly === 'theme'){
      inn.innerHTML = themePanel();
    } else if (ed.fly === 'image'){
      /* Only pictures here: videos are in the deck's assets too, but are added with "Choose a video". */
      const used = assetsOf([ed.deck]).filter(function(id){ const m = assetMeta(id); return hasAsset(id) && !(m && /^video\//.test(m.type)); });
      inn.innerHTML = '<h4>Images and GIFs</h4><p>Add a photo, a picture or an animated GIF. You can also <b>drop</b> files on the slide, or <b>paste</b> an image with Ctrl+V.</p>' +
        '<button class="btn btn-primary" data-img="pick">Choose images</button>' +
        '<h4 style="margin-top:22px">Videos</h4><p>An MP4 or WebM video (up to 60 MB), kept with the deck so it plays offline. While presenting it starts on a click or V, or when the slide opens (its toolbar).</p>' +
        '<button class="btn btn-ghost" data-vid="pick">Choose a video</button>' +
        (used.length ? '<h4 style="margin-top:22px">In this deck</h4><div class="ed-imgs">' + used.map(function(id){ return '<button data-img-add="' + id + '" title="Add it again"><img src="' + assetURL(id) + '" alt="" draggable="false"></button>'; }).join('') + '</div>' : '') +
        '<h4 style="margin-top:22px">Good to know</h4><p>Big photos are made smaller automatically (longest side 2400 px). GIFs stay animated.</p>' +
        '<p>Free photos: Unsplash and Pexels. GIFs: GIPHY. Check each site\'s license, and keep the source if you show it in class.</p>';
    } else if (ed.fly === 'quiz'){
      inn.innerHTML = quizPanel(quizApi);
    } else if (ed.fly === 'labels'){
      inn.innerHTML = ownPanel();
    } else if (ed.fly === 'motion'){
      inn.innerHTML = motionPanel();
    } else if (ed.fly === 'obj'){
      const accent = ed.deck.theme.accent, so = selItem();
      inn.innerHTML = presetList('object') + (so && so.type === 'object3d' ? objViewPanel(so) : '') +
        '<h4>3D objects</h4><p>Click one to place it. While presenting it moves without end (P pauses). While you edit you see its stop pose; <b>Play</b> in its toolbar shows the animation.</p>' +
        '<input type="search" id="ed-obj-q" class="ed-icq" placeholder="heart, network, bread..." autocomplete="off" spellcheck="false" aria-label="Search 3D objects" value="' + esc(objQ) + '"><p class="ed-icm" id="ed-obj-msg" role="status"></p>' +
        OBJECT_GROUPS.map(function(g){ return '<section class="ed-objg"><p class="ed-fts">' + esc(g.name) + '</p><div class="ed-objs">' + g.list.map(function(o){
          return '<button class="ed-obj" data-add="obj:' + o.id + '" data-find="' + esc((o.id + ' ' + o.name + ' ' + o.desc + ' ' + g.name).toLowerCase()) + '" title="' + esc(o.desc) + '">' + (hasStill(o.id, accent, 160, 160) ? '<img src="' + objectStill(o.id, accent, 160, 160) + '" alt="" draggable="false">' : '<span class="ph">3D</span>') + '<b>' + esc(o.name) + '</b></button>';
        }).join('') + '</div></section>'; }).join('') + '<p>Colors follow the deck theme; change one in the object toolbar.</p>';
      paintIcon3(); findObjects(); paintObjects(accent);
    } else {
      inn.innerHTML = '<h4>Add a shape</h4><div class="ed-shapes">' +
        '<button data-add="rect" title="Rectangle"><i style="border-radius:0"></i>Rectangle</button>' +
        '<button data-add="rounded" title="Rounded rectangle"><i style="border-radius:8px"></i>Rounded</button>' +
        '<button data-add="circle" title="Circle"><i style="border-radius:50%;width:34px"></i>Circle</button>' +
        '<button data-add="line" title="Line"><i style="height:4px;border-radius:2px;margin:15px 0"></i>Line</button>' +
        '<button data-add="triangle" title="Triangle"><svg viewBox="0 0 48 34" width="48" height="34" aria-hidden="true"><polygon points="24,2 44,32 4,32" style="fill:var(--accent)"/></svg>Triangle</button>' +
        '<button data-add="star" title="Star"><svg viewBox="0 0 48 34" width="48" height="34" aria-hidden="true"><polygon points="24,1 29,12 41,12 31,20 35,32 24,25 13,32 17,20 7,12 19,12" style="fill:var(--accent)"/></svg>Star</button>' +
        '<button data-add="polygon" title="Polygon (3 to 12 sides)"><svg viewBox="0 0 48 34" width="48" height="34" aria-hidden="true"><polygon points="24,2 39,10 39,25 24,33 9,25 9,10" style="fill:var(--accent)"/></svg>Polygon</button>' +
        '<button data-add="arrow" title="Block arrow"><svg viewBox="0 0 48 34" width="48" height="34" aria-hidden="true"><polygon points="4,12 30,12 30,4 44,17 30,30 30,22 4,22" style="fill:var(--accent)"/></svg>Arrow</button>' +
        '<button data-add="aline" title="Line with an arrowhead"><svg viewBox="0 0 48 34" width="48" height="34" aria-hidden="true"><line x1="4" y1="17" x2="38" y2="17" fill="none" style="stroke:var(--accent)" stroke-width="3"/><polygon points="36,11 45,17 36,23" style="fill:var(--accent)"/></svg>Arrow line</button>' +
        '<button data-add="dline" title="Dashed line"><svg viewBox="0 0 48 34" width="48" height="34" aria-hidden="true"><line x1="4" y1="17" x2="44" y2="17" fill="none" style="stroke:var(--accent)" stroke-width="3" stroke-dasharray="7 5"/></svg>Dashed line</button>' +
        '<button data-add="ring" title="Outline circle"><svg viewBox="0 0 48 34" width="48" height="34" aria-hidden="true"><ellipse cx="24" cy="17" rx="14" ry="14" fill="none" style="stroke:var(--accent)" stroke-width="3"/></svg>Outline</button>' +
        '<button data-add="arc" title="Arc"><svg viewBox="0 0 48 34" width="48" height="34" aria-hidden="true"><path d="M6 30A18 26 0 0 1 42 30" fill="none" style="stroke:var(--accent)" stroke-width="3"/></svg>Arc</button></div>' +
        '<h4 style="margin-top:22px">Add a chart</h4><p>Type your numbers; while presenting the chart draws itself when the slide opens.</p><div class="ed-adds">' +
        '<button class="btn btn-ghost ed-add-t" data-add="chart:bar">Bars</button><button class="btn btn-ghost ed-add-t" data-add="chart:line">Line</button><button class="btn btn-ghost ed-add-t" data-add="chart:donut">Donut</button></div>' +
        '<p>Shapes use the theme colors, so they restyle with the theme. Drag to move, use the handles to resize.</p>' + iconsPanel();
      paintIcons();
    }
  }
}
/* ---------- My presets (Phase 4d) ----------
   Option A of presets-preview.html (default chosen while the author let Phase 4 run on): "My 3D
   presets" at the top of the 3D panel, "My motion presets" at the top of the Motion panel. A click
   applies one to the selected items; in the 3D panel, with no 3D object selected, it places a new
   object. "Save as preset" asks for a name in place. The x asks once ("Delete?") before it deletes.
   Presets are not part of the deck's undo: they belong to the app, not to one deck. */
const PS_LABEL = { object: 'My 3D presets', motion: 'My motion presets', label: 'My label styles' };
function presetList(kind){
  const list = Store.presets.filter(function(p){ return p.kind === kind; });
  if (!list.length) return '';
  return '<h4>' + PS_LABEL[kind] + '</h4><div class="ed-chips ed-ps">' + list.map(function(p){
    const sub = kind === 'object' ? (OBJECT_BY_ID[p.data.kind] ? OBJECT_BY_ID[p.data.kind].name : '') : (kind === 'label' ? [p.data.point, p.data.box, p.data.color] : [p.data.in, p.data.text, p.data.loop]).filter(Boolean).join(' \u00B7 ');
    const conf = ed.pdel === p.id;
    return '<span class="ed-psc"><button data-pa="' + p.id + '" title="' + esc(sub ? 'Apply: ' + sub : 'Apply') + '">' + esc(p.name) + '</button><button class="x' + (conf ? ' conf' : '') + '" data-pd="' + p.id + '" title="Delete this preset" aria-label="Delete preset ' + esc(p.name) + '">' + (conf ? 'Delete?' : '\u00D7') + '</button></span>';
  }).join('') + '</div><button class="ed-pexp" data-pexp="1">Export presets</button>';
}
function presetSave(kind, suggest){
  if (ed.psave !== kind) return '';
  return '<div class="ed-psave"><input type="text" data-psname="' + kind + '" maxlength="60" placeholder="Name this preset" value="' + esc(suggest) + '" aria-label="Preset name">' +
    '<button class="btn btn-primary sm" data-psok="' + kind + '">Save</button><button class="btn btn-ghost sm" data-psno="1">Cancel</button></div>';
}
function presetAction(t){
  const ds = t.dataset;
  if (ds.pexp){ exportPresets(); return; }
  if (ds.psno){ ed.psave = null; drawFly(); return; }
  if (ds.ps){
    ed.psave = ed.psave === ds.ps ? null : ds.ps; drawFly();
    const f = document.querySelector('#ed-fly-in input[data-psname]'); if (f){ f.focus(); f.select(); }
    return;
  }
  if (ds.psok){
    const f = document.querySelector('#ed-fly-in input[data-psname]'), name = f ? f.value.trim() : '';
    if (!name){ ui.toast('Give the preset a name'); if (f) f.focus(); return; }
    let data = null;
    if (ds.psok === 'object'){ const it = selItem(); if (it && it.type === 'object3d') data = clone(it.props); }
    else if (ds.psok === 'label'){ const it = ownItem(); if (it && it.props.tags) data = normTagStyle(it.props.tagStyle); }
    else { const it = motionIds().map(function(id){ return findItem(ed.deck, id); }).find(function(x){ return x && x.anim; }); if (it) data = clone(it.anim); }
    const p = data && addPreset(ds.psok, name, data);
    ed.psave = null; drawFly();
    ui.toast(p ? 'Saved preset \u201C' + p.name + '\u201D' : 'Nothing to save');
    return;
  }
  if (ds.pd){
    if (ed.pdel !== ds.pd){ ed.pdel = ds.pd; drawFly(); return; }
    const p = Store.presets.find(function(x){ return x.id === ds.pd; });
    ed.pdel = null; deletePreset(ds.pd); drawFly();
    if (p) ui.toast('Deleted preset \u201C' + p.name + '\u201D');
    return;
  }
  if (ds.pa){
    const p = Store.presets.find(function(x){ return x.id === ds.pa; }); if (!p) return;
    ed.pdel = null;
    if (p.kind === 'object') applyObjectPreset(p);
    else if (p.kind === 'label'){ const it = ownItem(); if (it && it.props.tags) ownEdit(function(q){ q.tagStyle = normTagStyle(p.data); }); else ui.toast('Select an item that has labels first'); }
    else applyMotionPreset(p);
  }
}
const VIEW_KEYS = ['yaw', 'pitch', 'zoom', 'pose', 'spin', 'parts'];
function applyObjectPreset(p){
  const ids = selectedIds().filter(function(id){ const t = findItem(ed.deck, id); return t && t.type === 'object3d'; });
  if (!ids.length){ if (OBJECT_BY_ID[p.data.kind]) addItem('obj:' + p.data.kind, clone(p.data)); return; }
  change(function(d){ ids.forEach(function(id){ const t = findItem(d, id); VIEW_KEYS.forEach(function(k){ delete t.props[k]; }); Object.assign(t.props, clone(p.data)); }); });
  ui.toast('Applied \u201C' + p.name + '\u201D');
}
function applyMotionPreset(p){
  const ids = motionIds();
  if (!ids.length){ ui.toast('Select a text box, a shape or an image first'); return; }
  change(function(d){ ids.forEach(function(id){
    const t = findItem(d, id); if (!t) return;
    t.anim = clone(p.data);
    if (t.type !== 'text') t.anim.text = '';
    if (!t.anim.in && !t.anim.loop && !t.anim.text) delete t.anim;
  }); });
  previewItems(ids);
}
/* ---------- View settings of a 3D object (Phase 4a) ----------
   In the 3D panel, above the library, when one 3D object is selected: turn, tilt, zoom, the stop
   pose and spin. Sliders change the slide live (one undo step per slider move); the panel and the
   slide strip are redrawn when the slider is let go. */
const OV = { yaw: ['Turn', -180, 180, 5, 'Left or right around its own middle. Or drag the middle of the object on the slide: across turns it, up and down tilts it (near its edge it moves).'], pitch: ['Tilt', -40, 40, 2, 'Plus looks down from above, minus looks up from below.'],
  zoom: ['Zoom', 50, 150, 5, 'Above 100% it can be cut off at the edges of its box.'], pose: ['Stop pose', 0, 100, 1, 'Where in its loop it stops: shown when Still, paused, exported and here in the editor.'] };
function ovValue(p, k){ return k === 'pose' ? (typeof p.pose === 'number' ? p.pose : defaultPose(p.kind)) : (p[k] == null ? (k === 'zoom' ? 100 : 0) : p[k]); }
function ovText(k, v){ return k === 'zoom' || k === 'pose' ? v + '%' : (v > 0 ? '+' : '') + v + '°'; }
function objViewPanel(it){
  const p = it.props, def = OBJECT_BY_ID[p.kind], changed = !!objectView(p) || !!p.parts;
  return '<h4>Selected object · ' + esc(def ? def.name : p.kind) + '</h4><div class="ed-ov">' + Object.keys(OV).map(function(k){
    const o = OV[k], v = ovValue(p, k);
    return '<div class="ed-ovr"><div class="h"><label for="ed-ov-' + k + '">' + o[0] + '</label><output id="ed-ov-' + k + '-v">' + ovText(k, v) + '</output></div>' +
      '<input type="range" id="ed-ov-' + k + '" data-ov="' + k + '" min="' + o[1] + '" max="' + o[2] + '" step="' + o[3] + '" value="' + v + '">' +
      (k === 'pose' ? '<div class="ed-ovmk"><i style="left:calc(' + defaultPose(p.kind) + '% - 1px)" title="Default stop pose"></i></div>' : '') +
      '<p>' + o[4] + '</p></div>';
  }).join('') +
    '<div class="ed-ovr"><div class="h"><span>Spin</span></div><div class="ed-chips"><button data-ovs="1" aria-pressed="' + (p.spin !== false) + '">On</button><button data-ovs="0" aria-pressed="' + (p.spin === false) + '">Off</button></div>' +
    '<p>The slow turn and sway of the whole object. Its parts still move.</p></div>' + partsPanel(p) + labelsPanel(p) + '<p class="ed-fts ed-pth">My labels</p><button class="btn btn-ghost sm" data-own="open">+ My own labels</button>' +
    '<div class="ed-mbtns"><button class="btn btn-ghost sm" data-ovr="1"' + (changed ? '' : ' disabled') + '>Reset to default</button>' +
    '<button class="btn btn-ghost sm" data-ps="object">Save as preset</button></div>' + presetSave('object', def ? def.name : '') + '</div>';
}
function setObjView(key, raw, live){
  const it = selItem(); if (!it || it.type !== 'object3d' || !OV[key]) return;
  const o = OV[key], v = clamp(Math.round(+raw || 0), o[1], o[2]), id = it.id;
  change(function(d){
    const p = findItem(d, id).props;
    if (key === 'pose') p.pose = v;
    else if (v === (key === 'zoom' ? 100 : 0)) delete p[key];
    else p[key] = v;
  }, { merge: 'ov:' + id + ':' + key, quiet: live });
  if (live){ drawCanvas(); const out = $('ed-ov-' + key + '-v'); if (out) out.textContent = ovText(key, v); }
}
/* A slider let go (or an arrow key step done): the next move is a new undo step. The panel is not
   redrawn, so the slider keeps the keyboard focus; only the slide picture and Reset follow. */
function objViewDone(){
  lastMerge = null; refreshThumb(ed.at);
  const it = selItem(), r = document.querySelector('#ed-fly-in [data-ovr]');
  if (r && it) r.disabled = !objectView(it.props) && (!it.props.parts || it.props.kind === 'logo3d');
}
/* The pictures of the 3D panel are drawn one per frame (1.6.0): more than fifty at once froze it. A
   picture made before comes back at once (engine.js keeps them). */
let objQ = '', objRun = 0;
function paintObjects(accent){
  const run = ++objRun, next = function(){
    if (run !== objRun) return;
    const b = document.querySelector('#ed-fly-in .ed-objg:not([hidden]) .ed-obj:not([hidden]) .ph') || document.querySelector('#ed-fly-in .ed-obj .ph'); if (!b) return;
    const url = objectStill(b.parentNode.dataset.add.slice(4), accent, 160, 160);
    if (url){ const im = document.createElement('img'); im.src = url; im.alt = ''; im.draggable = false; b.replaceWith(im); } else b.className = '';
    requestAnimationFrame(next);
  };
  requestAnimationFrame(next);
}
function findObjects(){
  const words = objQ.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
  document.querySelectorAll('#ed-fly-in .ed-objg').forEach(function(g){
    let any = false; g.querySelectorAll('.ed-obj').forEach(function(b){ const ok = words.every(function(w){ return b.dataset.find.indexOf(w) >= 0; }); b.hidden = !ok; if (ok){ any = true; n++; } }); g.hidden = !any;
  });
  const m = $('ed-obj-msg'); if (m) m.textContent = words.length ? (n ? n + (n === 1 ? ' object' : ' objects') : 'No object found. Try another word, or Icon in 3D.') : '';
}
/* Settings for the object's parts (Phase 4b, parts.js): only for the objects that have them
   (Growth bars, Layer stack, Gyroscope in this pilot). Same rules as the view sliders. A setting
   back at its default is removed, so an untouched object stays exactly as before. */
function partsPanel(p){
  const list = PARTS[p.kind]; if (!list) return '';
  const v = partsOf(p.kind, p.parts);
  return '<p class="ed-fts ed-pth">Parts</p>' + list.map(function(s){
    if (s.kind === 'icon') return '<div class="ed-ovr"><div class="h"><label for="ed-i3-q">' + s.label + '</label><output>' + esc(iconLabel(v[s.key])) + '</output></div>' +
      '<input type="search" id="ed-i3-q" class="ed-icq" placeholder="heart, argent, école..." autocomplete="off" spellcheck="false" value="' + esc(i3Q) + '"><div class="ed-ics ed-i3" id="ed-i3-grid"></div><p class="ed-icm" id="ed-i3-msg" role="status"></p></div>';
    if (s.kind === 'choice') return '<div class="ed-ovr"><div class="h"><span>' + s.label + '</span></div><div class="ed-chips">' + s.options.map(function(c){ return '<button data-opt="' + s.key + '" data-v="' + c[0] + '" aria-pressed="' + (v[s.key] === c[0]) + '">' + c[1] + '</button>'; }).join('') + '</div>' + (s.hint ? '<p>' + s.hint + '</p>' : '') + '</div>';
    if (s.kind === 'toggle') return '<div class="ed-ovr"><div class="h"><span>' + s.label + '</span></div><div class="ed-chips"><button data-opt="' + s.key + '" data-v="1" aria-pressed="' + (v[s.key] === true) + '">On</button><button data-opt="' + s.key + '" data-v="0" aria-pressed="' + (v[s.key] === false) + '">Off</button></div>' + (s.hint ? '<p>' + s.hint + '</p>' : '') + '</div>';
    return '<div class="ed-ovr"><div class="h"><label for="ed-op-' + s.key + '">' + s.label + '</label><output id="ed-op-' + s.key + '-v">' + v[s.key] + s.unit + '</output></div>' +
      '<input type="range" id="ed-op-' + s.key + '" data-opr="' + s.key + '" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '" value="' + v[s.key] + '">' + (s.hint ? '<p>' + s.hint + '</p>' : '') + '</div>';
  }).join('');
}
/* Your labels on the object's parts (0.7.0, parts.js labelSlots): one text field per part, for the
   objects that take labels. Typing updates the slide at once; leaving the field ends the undo step. */
function labelsPanel(p){
  const slots = labelSlots(p.kind, p.parts); if (!slots.length) return '';
  const cur = p.labels || [];
  return '<p class="ed-fts ed-pth">Labels</p><p class="ed-labh">A short text next to each part (up to ' + LABEL_MAX + ' characters). Leave a field empty for no label.</p><div class="ed-labs">' + slots.map(function(name, i){
    return '<label class="ed-lab"><span>' + esc(name) + '</span><input type="text" data-olab="' + i + '" maxlength="' + LABEL_MAX + '" value="' + esc(cur[i] || '') + '" autocomplete="off" spellcheck="true"></label>';
  }).join('') + '</div>';
}
function setObjLabel(i, raw){
  const it = selItem(); if (!it || it.type !== 'object3d') return;
  const id = it.id, n = labelSlots(it.props.kind, it.props.parts).length; i = +i; if (!(i >= 0 && i < n)) return;
  change(function(d){
    const p = findItem(d, id).props, a = (p.labels || []).slice();
    while (a.length < n) a.push('');
    a[i] = String(raw || '').slice(0, LABEL_MAX);
    const kept = labelsKeep(a); if (kept) p.labels = kept; else delete p.labels;
  }, { merge: 'ol:' + id + ':' + i, quiet: true });
  drawCanvas();
}
/* While typing, keep spaces as typed (trimming would eat the space before the next word). */
function labelsKeep(a){ const out = a.slice(); while (out.length && !out[out.length - 1]) out.pop(); return out.some(function(t){ return t.trim(); }) ? out : null; }
/* ---------- My labels (1.9.0, tags.js) ----------
   Your own tags on a 3D object, an icon or a picture: add, name, then drag the point and the words
   on the slide. A point on a 3D object is kept on the model, so it turns with it. */
function ownItem(){ const it = !ed.multi.length && selItem(); return it && TAG_TYPES.indexOf(it.type) >= 0 ? it : null; }
function ownPanel(){
  const it = ownItem();
  if (!it) return '<h4>My labels</h4><p>Select a 3D object, an icon or a picture on the slide, then add labels to it.</p>' + presetList('label');
  const tags = it.props.tags || [], s = normTagStyle(it.props.tagStyle), card = s.box === 'card';
  let h = '<h4>My labels</h4><p>Then <b>drag</b> each point to the part, and the words where you like.</p>' +
    '<button class="btn btn-primary sm" data-own="add"' + (tags.length >= TAG_MAX ? ' disabled' : '') + '>+ Add label</button><div class="ed-labs">' + tags.map(function(t, i){
      return '<div class="ed-own"><b>' + (i + 1) + '</b><input type="text" data-owt="' + i + '" maxlength="' + TAG_LEN + '" value="' + esc(t.t) + '" placeholder="Name" aria-label="Label ' + (i + 1) + '" autocomplete="off">' +
        '<button data-own="del" data-i="' + i + '" title="Remove this label" aria-label="Remove label ' + (i + 1) + '">\u00D7</button>' +
        (card ? '<input type="text" class="more" data-owd="' + i + '" maxlength="' + TAG_MORE + '" value="' + esc(t.d || '') + '" placeholder="One sentence (' + TAG_MORE + ' letters at most)" aria-label="Sentence for label ' + (i + 1) + '" autocomplete="off">' : '') + '</div>';
    }).join('') + '</div>';
  if (!tags.length) return h + presetList('label');
  const on = function(style){ return TAG_CHOICES.every(function(c){ return c[0] === 'circle' || style[c[0]] === s[c[0]]; }); };
  h += '<p class="ed-fts ed-pth">Look</p><div class="ed-chips">' + TAG_LOOKS.map(function(l){ return '<button data-own="look" data-v="' + l[0] + '" aria-pressed="' + on(l[2]) + '">' + l[1] + '</button>'; }).join('') + '</div>' +
    presetList('label') + TAG_CHOICES.filter(function(c){ return c[0] !== 'circle' || s.point === 'area'; }).map(function(c){
      return '<p class="ed-fts ed-pth">' + c[1] + '</p><div class="ed-chips">' + c[2].map(function(o){ return '<button data-own="ch" data-k="' + c[0] + '" data-v="' + o[0] + '" aria-pressed="' + (s[c[0]] === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>';
    }).join('');
  return h + '<p class="ed-fts ed-pth">My own style</p><button class="btn btn-ghost sm" data-ps="label">Save as my style</button>' + presetSave('label', '');
}
/* Where the points of an item's labels show on its still picture (3D points only). */
function ownPoints(it){
  const tags = it.props.tags || [];
  return it.type === 'object3d' ? objectProject(stillQuery(it, ed.deck.theme), tags) : [];
}
function ownPick(it, p){ return it.type === 'object3d' ? objectPick(stillQuery(it, ed.deck.theme), p[0], p[1]) : null; }
/* A starting place for label number n: the point near the middle, the words beside the item,
   inside the slide. */
function ownPlace(it, n, number){
  const p = [[.4, .34], [.6, .34], [.5, .62], [.36, .5], [.64, .5], [.5, .22]][n % 6];
  const q = number ? [.15 + (n % 3) * .35, 1.08 + Math.floor(n / 3) * .13]
    : [n % 2 ? 1.02 : -.02, [.18, .18, .8, .8, .5, .5][n % 6] + Math.floor(n / 6) * .12];
  q[0] = (clamp(it.x + q[0] * it.w, 205, 1715) - it.x) / it.w;
  q[1] = (clamp(it.y + q[1] * it.h, 40, 1015) - it.y) / it.h;
  return { p: p, q: q };
}
function ownEdit(fn, opt){
  const it = ownItem(); if (!it) return;
  const id = it.id;
  change(function(d){
    const p = findItem(d, id).props, tags = (p.tags || []).slice();
    fn(p, tags);
    if (tags.length){ p.tags = tags; p.tagStyle = normTagStyle(p.tagStyle); } else { delete p.tags; delete p.tagStyle; }
  }, opt);
}
function ownAction(t){
  const ds = t.dataset, it = ownItem();
  if (ds.own === 'open'){ ed.fly = 'labels'; draw(); return; }
  if (!it) return;
  if (ds.own === 'add'){
    const n = (it.props.tags || []).length; if (n >= TAG_MAX) return;
    const tag = ownPlace(it, n, normTagStyle(it.props.tagStyle).point === 'number'), m = ownPick(it, tag.p) || ownPick(it, [.5, .45]);
    tag.t = ''; if (m) Object.assign(tag, m);
    ownEdit(function(p, tags){ tags.push(tag); });
    const f = document.querySelector('#ed-fly-in input[data-owt="' + n + '"]'); if (f) f.focus();
  } else if (ds.own === 'del') ownEdit(function(p, tags){ tags.splice(+ds.i, 1); });
  else if (ds.own === 'look'){
    const l = TAG_LOOKS.find(function(x){ return x[0] === ds.v; });
    if (l) ownEdit(function(p, tags){
      const was = normTagStyle(p.tagStyle).point === 'number', now = l[2].point === 'number';
      p.tagStyle = normTagStyle(Object.assign({}, p.tagStyle, l[2]));
      /* Numbers keep their names in a key under the item. Words you have dragged stay put. */
      if (was !== now) tags.forEach(function(g, i){
        const old = ownPlace(it, i, was).q;
        if (Math.abs(g.q[0] - old[0]) < .01 && Math.abs(g.q[1] - old[1]) < .01) tags[i] = Object.assign({}, g, { q: ownPlace(it, i, now).q });
      });
    });
  } else if (ds.own === 'ch'){
    const c = TAG_CHOICES.find(function(x){ return x[0] === ds.k; }), o = c && c[2].find(function(x){ return String(x[0]) === ds.v; });
    if (o) ownEdit(function(p){ p.tagStyle = normTagStyle(p.tagStyle); p.tagStyle[ds.k] = o[0]; });
  }
}
function setOwnText(i, key, raw){
  const it = ownItem(); if (!it) return;
  ownEdit(function(p, tags){ if (tags[i]){ tags[i] = Object.assign({}, tags[i]); if (raw || key === 't') tags[i][key] = raw; else delete tags[i][key]; } }, { merge: 'own:' + it.id + ':' + i + key, quiet: true });
  drawCanvas();
}
/* The point or the words under the pointer (also through the selection frame). */
function ownAt(x, y){
  return document.elementsFromPoint(x, y).find(function(el){ return el.matches('#ed-canvas .u-own .own-p, #ed-canvas .u-own .own-t'); });
}
function dragOwn(e, hit){
  const id = hit.closest('[data-item]').dataset.item, isP = hit.classList.contains('own-p'), i = +(isP ? hit.dataset.op : hit.dataset.ot);
  e.preventDefault();
  stopPreview();
  if (ed.sel !== id || ed.multi.length) setSelection([id]);
  if (ed.fly !== 'labels'){ ed.fly = 'labels'; draw(); }
  const it = findItem(ed.deck, id); if (!it || !it.props.tags || !it.props.tags[i]) return;
  if (it.locked){ lockedHint(e); return; }
  const g = geom(), c = document.querySelector('#ed-canvas .u-box'), box = c.querySelector('[data-item="' + id + '"] .u-own'), key = isP ? 'p' : 'q';
  const points = ownPoints(it), tags = clone(it.props.tags), rot = (it.rot || 0) * RAD, cos = Math.cos(rot), sin = Math.sin(rot);
  const local = function(ev){
    const r = c.getBoundingClientRect(), dx = (ev.clientX - r.left) / g.k - (it.x + it.w / 2), dy = (ev.clientY - r.top) / g.k - (it.y + it.h / 2);
    return [(dx * cos + dy * sin) / it.w + .5, (dy * cos - dx * sin) / it.h + .5];
  };
  const start = local(e), from = (key === 'p' && points[i]) || tags[i][key];
  let moved = false;
  const move = function(ev){
    if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 3) return;
    moved = true;
    const now = local(ev);
    tags[i][key] = [from[0] + now[0] - start[0], from[1] + now[1] - start[1]];
    if (key === 'p') points[i] = null;
    moveTags(box, { tags: tags, tagStyle: it.props.tagStyle }, it.w, it.h, points);
  };
  const up = function(){
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    swallowClick = true; setTimeout(function(){ swallowClick = false; }, 0);
    if (!moved) return;
    const at = tags[i][key], m = key === 'p' ? ownPick(it, at) : null;
    change(function(d){
      const t = findItem(d, id).props.tags[i];
      t[key] = at;
      if (key === 'p'){ delete t.m; delete t.n; if (m) Object.assign(t, m); }
    });
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
/* ---------- Icons (0.7.0, icons.js) ----------
   In the Shapes panel: a search field (English or French words), the groups, and a grid; a click
   adds the icon to the slide. The search text and the group stay while the editor is open. Only
   the grid is redrawn while typing, so the field keeps the keyboard. */
let icQ = '', icG = 0;
function iconsPanel(){
  return '<h4 style="margin-top:22px">Icons</h4><p>Simple pictures in your theme colors. Type a word, in English or French, or pick a group.</p>' +
    '<input type="search" id="ed-icon-q" class="ed-icq" placeholder="heart, argent, école..." autocomplete="off" spellcheck="false" aria-label="Search icons" value="' + esc(icQ) + '">' +
    '<div class="ed-icg" id="ed-icon-groups"></div><div class="ed-ics" id="ed-icon-grid"></div><p class="ed-icm" id="ed-icon-msg" role="status"></p>' +
    '<details class="ed-icn"><summary>Icons by Phosphor Icons, MIT license</summary><pre>' + esc(ICON_NOTICE) + '</pre></details>';
}
function paintIcons(){
  const grid = $('ed-icon-grid'), chips = $('ed-icon-groups'), msg = $('ed-icon-msg'); if (!grid) return;
  const q = icQ.trim(), list = searchIcons(q, q ? -1 : icG), shown = list.slice(0, 120);
  chips.innerHTML = '<button data-icg="-1" aria-pressed="' + (!q && icG < 0) + '">All</button>' + ICON_GROUPS.map(function(g, i){ return '<button data-icg="' + i + '" aria-pressed="' + (!q && icG === i) + '">' + esc(g) + '</button>'; }).join('');
  grid.innerHTML = shown.map(function(n){ return '<button data-add="icon:' + n + '" title="' + esc(iconLabel(n)) + '" aria-label="Add the icon: ' + esc(iconLabel(n)) + '">' + iconSVG(n) + '</button>'; }).join('');
  msg.textContent = !list.length ? 'No icon for “' + q + '”. Try another word, or a group.' : (list.length > shown.length ? 'Showing 120 of ' + list.length + '. Type a word to narrow it down.' : '');
}
/* The icon of a selected "Icon in 3D" (21 Dec 2026): the same search, in the 3D panel. */
let i3Q = '';
function paintIcon3(){
  const grid = $('ed-i3-grid'), it = selItem(); if (!grid || !it || it.type !== 'object3d') return;
  const cur = partsOf(it.props.kind, it.props.parts).icon, list = searchIcons(i3Q.trim(), -1);
  grid.innerHTML = list.map(function(n){ return '<button data-opt="icon" data-v="' + n + '" aria-pressed="' + (n === cur) + '" title="' + esc(iconLabel(n)) + '" aria-label="' + esc(iconLabel(n)) + '">' + iconSVG(n) + '</button>'; }).join('');
  $('ed-i3-msg').textContent = list.length ? '' : 'No icon for “' + i3Q.trim() + '”. Try another word.';
}
/* A flat icon becomes the same icon in 3D, at the same place, in a box big enough to show it. */
function iconTo3D(id){
  change(function(d){
    const list = d.slides[ed.at].items, i = list.findIndex(function(x){ return x.id === id; }); if (i < 0) return;
    const o = list[i], w = Math.max(420, Math.round(Math.max(o.w, o.h) * 1.4)), x = clamp(Math.round(o.x + o.w / 2 - w / 2), 0, Math.max(0, 1920 - w)), y = clamp(Math.round(o.y + o.h / 2 - w / 2), 0, Math.max(0, 1080 - w));
    const n = normItem({ id: o.id, type: 'object3d', x: x, y: y, w: w, h: w, props: { kind: 'icon3d', color: o.props.color, plays: 3, speed: 1, parts: { icon: o.props.name } } }); if (n) list[i] = n;
  });
  setSelection([id]);
}
/* The label on a selected arrow (design pass, 9 Dec 2026). Typing updates the slide; the toolbar is
   not redrawn, so the field keeps the keyboard. */
function setConnLabel(raw){
  const it = selItem(); if (!it || it.type !== 'connector') return;
  const id = it.id, v = String(raw || '').slice(0, 40);
  change(function(d){ const p = findItem(d, id).props; if (v.trim()) p.label = v; else delete p.label; }, { merge: 'cl:' + id, quiet: true });
  drawCanvas();
}
function setObjPart(key, raw, live){
  const it = selItem(); if (!it || it.type !== 'object3d' || !PARTS[it.props.kind]) return;
  const s = PARTS[it.props.kind].find(function(x){ return x.key === key; }); if (!s) return;
  const v = s.kind === 'toggle' ? (raw === true || raw === '1') : s.kind === 'icon' ? (hasIcon(raw) ? raw : s.def) : s.kind === 'choice' ? (s.options.some(function(c){ return c[0] === raw; }) ? raw : s.def) : Math.min(s.max, Math.max(s.min, Math.round(+raw / s.step) * s.step)), id = it.id;
  change(function(d){
    const p = findItem(d, id).props, o = Object.assign({}, p.parts);
    if (v === s.def) delete o[key]; else o[key] = v;
    if (Object.keys(o).length) p.parts = o; else delete p.parts;
  }, { merge: live ? 'op:' + id + ':' + key : null, quiet: live });
  if (live){ drawCanvas(); const out = $('ed-op-' + key + '-v'); if (out) out.textContent = v + s.unit; }
}
function objViewAction(t){
  const it = selItem(); if (!it || it.type !== 'object3d') return;
  const id = it.id;
  change(function(d){
    const p = findItem(d, id).props;
    if (t.dataset.ovr){ delete p.yaw; delete p.pitch; delete p.zoom; delete p.pose; delete p.spin; if (p.kind !== 'logo3d') delete p.parts; }
    else if (t.dataset.ovs === '0') p.spin = false;
    else delete p.spin;
  });
}
/* ---------- Images and GIFs (Phase 3) ---------- */
let imgReplace = null;
/* A new image keeps its own proportions, at most 860 x 600 slide px, and is never made bigger
   than it is. at: where it was dropped (slide px), or the middle of the slide. */
function imageItem(a, at, i){
  /* Tiny images are scaled up just enough that their short side is 40 px, keeping their shape. */
  let k = Math.min(1, 860 / a.w, 600 / a.h); k = Math.max(k, 40 / Math.min(a.w, a.h));
  const w = Math.round(a.w * k), h = Math.round(a.h * k), off = i * 40;
  const x = at ? at.x - w / 2 : (1920 - w) / 2, y = at ? at.y - h / 2 : (1080 - h) / 2;
  return normItem({ type: 'image', x: Math.round(x + off), y: Math.round(y + off), w: w, h: h, props: { asset: a.id, fit: 'cover', radius: 0, opacity: 100 } });
}
/* A new video: its own proportions, at most 1120 x 630 slide px; starts on a click (V), with sound. */
function videoItem(a, at, i){
  const k = Math.min(1120 / a.w, 630 / a.h), w = Math.round(a.w * k), h = Math.round(a.h * k), off = i * 40;
  const x = at ? at.x - w / 2 : (1920 - w) / 2, y = at ? at.y - h / 2 : (1080 - h) / 2;
  if (!at){ const raw = { type: 'video', w: w, h: h, x: x, y: y }; freeSpot(raw, ed.deck.slides[ed.at], off); return normItem({ type: 'video', x: raw.x, y: raw.y, w: raw.w, h: raw.h, props: { asset: a.id, fit: 'cover', radius: 0, start: 'click', loop: false, sound: true } }); }
  return normItem({ type: 'video', x: Math.round(x + off), y: Math.round(y + off), w: w, h: h, props: { asset: a.id, fit: 'cover', radius: 0, start: 'click', loop: false, sound: true } });
}
async function addImageFiles(files, at){
  const list = [].slice.call(files).filter(function(f){ return /^(image|video)\//.test(f.type); }).slice(0, 12);
  if (!list.length){ ui.toast('No image or video found there'); imgReplace = null; return; }
  const added = [];
  if (list.some(function(f){ return /^video\//.test(f.type); })) ui.toast('Adding the video...');
  for (const f of list){ try { added.push(await addAsset(f)); } catch(e){ ui.toast(e && e.message ? e.message : 'Could not add that file'); } }
  if (added.some(function(a){ return a.big; })) setTimeout(function(){ ui.toast('Big video: the deck file and backups get as big as it is'); }, 1600);
  if (!added.length){ imgReplace = null; return; }
  if (imgReplace){
    const rid = imgReplace, a = added[0]; imgReplace = null;
    change(function(d){ const t = findItem(d, rid); if (t && (t.type === 'video') === !!a.video) t.props.asset = a.id; });
    ui.toast(a.video ? 'Video replaced' : 'Image replaced'); return;
  }
  placeImages(added, at);
}
function placeImages(added, at){
  const items = added.map(function(a, i){ return a.video ? videoItem(a, at, i) : imageItem(a, at, i); });
  if (ed.deck.slides[ed.at].items.length + items.length > 60){ ui.toast('A slide holds up to 60 items'); return; }
  /* Never exactly on top of another item: it looked as if nothing had been added. */
  const there = ed.deck.slides[ed.at].items.slice();
  items.forEach(function(it){
    if (!at) for (let k = 0; k < 20 && there.some(function(o){ return Math.abs(o.x - it.x) < 24 && Math.abs(o.y - it.y) < 24; }); k++){ it.x = Math.min(1880 - it.w, it.x + 40); it.y = Math.min(1040 - it.h, it.y + 40); }
    there.push(it);
  });
  change(function(d){ items.forEach(function(it){ d.slides[ed.at].items.push(it); }); });
  setSelection(items.map(function(it){ return it.id; }));
  ui.toast(items.length > 1 ? 'Added ' + items.length + ' files' : (items[0].type === 'video' ? 'Video added' : 'Image added'));
}
function bindImageDrop(){
  const c = $('ed-canvas');
  const isFiles = function(e){ return e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') >= 0; };
  c.addEventListener('dragover', function(e){ if (!isFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; c.classList.add('drop-on'); });
  c.addEventListener('dragleave', function(e){ if (e.target === c) c.classList.remove('drop-on'); });
  c.addEventListener('drop', function(e){
    if (!isFiles(e)) return; e.preventDefault(); c.classList.remove('drop-on');
    const box = c.querySelector('.u-box'), g = geom(); let at = null;
    if (box && g){ const b = box.getBoundingClientRect(); at = { x: (e.clientX - b.left) / g.k, y: (e.clientY - b.top) / g.k }; }
    addImageFiles(e.dataTransfer.files, at);
  });
}
/* Ctrl+V: an image on the clipboard (copied from a browser or a screenshot) becomes an image on the
   slide; otherwise the items you copied in the editor are pasted. Typing keeps the normal paste. */
document.addEventListener('paste', function(e){
  if (view.mode !== 'editor') return;
  const t = e.target, typing = t && t.closest && t.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
  if (typing) return;
  const files = e.clipboardData ? [].slice.call(e.clipboardData.files || []).filter(function(f){ return /^image\//.test(f.type); }) : [];
  if (files.length){ e.preventDefault(); addImageFiles(files, null); return; }
  if (clip){ e.preventDefault(); pasteClip(); }
});

/* ---------- Motion panel (Phase 2) ----------
   For the selected text boxes and shapes: an entrance, a text effect (text boxes) and a looping
   motion, with a delay and a length. For the slide: the transition into it and a title effect.
   Clicking an effect plays it on the canvas at once. 3D objects already move on their own. */
function motionIds(){ return selectedIds().filter(function(id){ const t = findItem(ed.deck, id); return t && t.type !== 'object3d'; }); }
function motionPanel(){
  const s = ed.deck.slides[ed.at], items = motionIds().map(function(id){ return findItem(ed.deck, id); });
  const first = items[0], A = (first && first.anim) || {};
  const same = function(k){ return items.every(function(t){ return ((t.anim || {})[k] || '') === (A[k] || ''); }) ? (A[k] || '') : null; };
  const chips = function(kind, list, cur){
    return '<div class="ed-chips" role="group">' + [{ id: '', name: 'None', about: 'No effect' }].concat(list).map(function(e){
      return '<button data-mk="' + kind + '" data-v="' + e.id + '" title="' + esc(e.about) + '" aria-pressed="' + (cur === e.id) + '">' + esc(e.name) + '</button>';
    }).join('') + '</div>';
  };
  let h = '';
  if (items.length){
    const label = items.length > 1 ? items.length + ' items' : ({ text: 'Text box', shape: 'Shape', image: 'Image' }[first.type] || 'Item');
    const ck = items.every(function(t){ return (t.click || 0) === (first.click || 0); }) ? (first.click || 0) : -1, top = s.items.reduce(function(m, t){ return Math.max(m, t.click || 0); }, 0);
    h += presetList('motion') + '<h4>' + label + '</h4><p class="ed-mh">Appears</p><div class="ed-chips" role="group" aria-label="Appears">' +
      [0].concat(Array.from({ length: Math.min(30, top + 1) }, function(_, i){ return i + 1; })).map(function(n){ return '<button data-mk="click" data-v="' + n + '" aria-pressed="' + (ck === n) + '" title="' + (n ? 'Hidden until press number ' + n + ' of Next on this slide' : 'Shown as soon as the slide opens') + '">' + (n ? 'Click ' + n : 'With the slide') + '</button>'; }).join('') + '</div>' +
      (items.length > 1 ? '<div class="ed-mbtns"><button class="btn btn-ghost sm" data-mo="clicks" title="Each item waits for its own click, top to bottom and left to right. Items grouped together appear together.">One click each</button></div>' : '') +
      '<p class="ed-mh">Effects</p><p>Play when the item appears. Click an effect to see it on the slide.</p>' +
      '<p class="ed-mh">Entrance</p>' + chips('in', ENTRANCES, same('in')) +
      (items.some(function(t){ return t.type === 'text'; }) ? '<p class="ed-mh">Text effect</p>' + chips('text', TEXT_FX, (function(){ const tx = items.filter(function(t){ return t.type === 'text'; }).map(function(t){ return (t.anim || {}).text || ''; }); return tx.every(function(v){ return v === tx[0]; }) ? tx[0] : null; })()) : '') +
      '<p class="ed-mh">Looping</p>' + chips('loop', LOOPS, same('loop')) +
      '<div class="ed-mrow"><label>Delay <input type="number" data-mon="delay" min="0" max="20" step="0.1" value="' + ((A.delay || 0) / 1000) + '" aria-label="Delay in seconds"> s</label>' +
      '<label>Length <input type="number" data-mon="dur" min="0" max="10" step="0.1" placeholder="auto" value="' + (A.dur ? A.dur / 1000 : '') + '" aria-label="Entrance length in seconds"> s</label></div>' +
      fineTune(items, A, same) +
      '<div class="ed-mbtns"><button class="btn btn-ghost sm" data-mo="play">Play</button>' +
      (items.length > 1 ? '<button class="btn btn-ghost sm" data-mo="stagger" title="Each item starts a little after the one before it, left to right and top to bottom">One after another</button>' : '') +
      '<button class="btn btn-ghost sm" data-mo="clear">Remove motion</button>' +
      (first.anim ? '<button class="btn btn-ghost sm" data-ps="motion">Save as preset</button>' : '') + '</div>' + presetSave('motion', '');
  } else {
    h += presetList('motion') + '<h4>Items</h4><p>Select a text box or a shape on the slide to give it an entrance, a text effect or a looping motion. Select several to give them all the same one. 3D objects already move on their own.</p>';
  }
  h += '<h4>This slide</h4><p class="ed-mh">Transition into this slide</p>' + chips('trans', TRANSITIONS, s.trans || '') +
    (s.trans ? tuneRange('tdur', 'Transition length', 200, 3000, 50, s.transDur || 850, 'The usual length is 0.85 s.', false) : '') +
    '<div class="ed-mbtns"><button class="btn btn-ghost sm" data-mo="trans-all">Use for all slides</button></div>' +
    (s.layout !== 'blank' ? '<p class="ed-mh">Title effect</p>' + chips('title', TEXT_FX.filter(function(e){ return !e.loop; }), s.titleFx || '') : '');
  return h;
}
let mprev = [], mprevT = 0, lastMoKey = null;
function stopMotionPreview(){ clearTimeout(mprevT); mprevT = 0; mprev.splice(0).forEach(function(f){ try { f(); } catch(e) {} }); }
/* Play the motion of these items on the canvas, in the same order as when presenting, then stop. */
function previewItems(ids){
  stopMotionPreview();
  let longest = 0;
  ids.forEach(function(id){
    const t = findItem(ed.deck, id), el = document.querySelector('#ed-canvas [data-item="' + id + '"]'); if (!t || !t.anim || !el) return;
    const gp = groupPivot(el, t, ed.deck.slides[ed.at].items);
    const a = t.anim, h = playItem(el, a, gp.base || (t.rot ? 'rotate(' + t.rot + 'deg)' : ''), gp.loopAt);
    let end = h.end; mprev.push(function(){ h.stop(); gp.back(); });
    if (a.text) end += 1800;
    if (a.loop) end += 3500 * 100 / (a.lspeed || 100);
    longest = Math.max(longest, end);
  });
  if (longest) mprevT = setTimeout(stopMotionPreview, longest + 700);
}
function previewTitle(){
  stopMotionPreview();
  const s = ed.deck.slides[ed.at], el = document.querySelector('#ed-canvas .u-tfx'); if (!s.titleFx || !el) return;
  playText(el, s.titleFx, {}); mprev.push(function(){ resetText(el); });
  mprevT = setTimeout(stopMotionPreview, 3200);
}
/* The transition, played on the canvas: the slide before this one turns into this one. */
function previewTransition(){
  stopMotionPreview();
  const s = ed.deck.slides[ed.at], box = document.querySelector('#ed-canvas .u-box'), cur = box && box.querySelector('.us'); if (!s.trans || !cur) return;
  const prev = ed.deck.slides[ed.at - 1] || { id: 'blank', layout: 'blank', content: { eyebrow: '', title: '', subtitle: '', points: [] }, items: [], note: '' };
  const tmp = document.createElement('div'); tmp.innerHTML = slideBox(ed.deck, prev, box.offsetWidth);
  const a = tmp.querySelector('.us'); a.style.pointerEvents = 'none'; box.insertBefore(a, cur);
  const base = 'scale(' + (box.offsetWidth / 1920) + ')';
  ['ed-sel', 'ed-tools'].forEach(function(n){ const x = $(n); if (x) x.style.visibility = 'hidden'; });
  const done = function(){ a.remove(); cur.style.visibility = ''; cur.style.zIndex = ''; ['ed-sel', 'ed-tools'].forEach(function(n){ const x = $(n); if (x) x.style.visibility = ''; }); };
  mprev.push(function(){ cur.getAnimations().forEach(function(x){ x.cancel(); }); box.querySelectorAll('.m-clone').forEach(function(n){ n.remove(); }); done(); });
  playTransition(a, cur, s.trans, { base: base, dur: s.transDur || 0 }).then(function(){ if (a.isConnected) done(); });
}
/* ---------- Fine-tuning (Phase 4c) ----------
   In the Motion panel, a folded "Fine-tune" section (default option B of
   motion-tuning-preview.html). It opens on a click, and by itself when an item is already tuned.
   Entrance: easing, distance and direction; looping: speed and size. Settings that do not apply
   to the chosen effect are greyed out. Sliders: one undo step per move, played on release. */
const TUNE_KEYS = ['ease', 'dist', 'dir', 'lspeed', 'lsize'];
const isTuned = function(a){ return !!a && TUNE_KEYS.some(function(k){ return a[k] != null && a[k] !== ''; }); };
function tuneRange(key, label, min, max, step, val, hint, off){
  return '<div class="ed-ovr' + (off ? ' off' : '') + '"><div class="h"><label for="ed-mt-' + key + '">' + label + '</label><output id="ed-mt-' + key + '-v">' + tuneText(key, val) + '</output></div>' +
    '<input type="range" id="ed-mt-' + key + '" data-mtr="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"' + (off ? ' disabled' : '') + '>' +
    (hint ? '<p>' + hint + '</p>' : '') + '</div>';
}
function tuneText(key, v){ return key === 'tdur' ? (v / 1000).toFixed(2) + ' s' : v + '%'; }
function fineTune(items, A, same){
  const tuned = items.some(function(t){ return isTuned(t.anim); }), open = ed.ftOpen || tuned;
  const hasIn = items.some(function(t){ return t.anim && t.anim.in; }), hasLoop = items.some(function(t){ return t.anim && t.anim.loop; });
  const mv = items.some(function(t){ return t.anim && entranceMoves(t.anim.in); }), turns = items.some(function(t){ return t.anim && entranceTurns(t.anim.in); });
  const sz = items.some(function(t){ return t.anim && loopSizes(t.anim.loop); });
  const opts = function(kind, list, cur, off){
    return '<div class="ed-chips" role="group">' + list.map(function(e){
      return '<button data-mk="' + kind + '" data-v="' + e.id + '" title="' + esc(e.about || e.name) + '" aria-pressed="' + (cur === e.id) + '"' + (off ? ' disabled' : '') + '>' + esc(e.name) + '</button>';
    }).join('') + '</div>';
  };
  return '<div class="ed-ft' + (open ? ' open' : '') + '"><button class="ed-fth" data-mo="tune-fold" aria-expanded="' + open + '">Fine-tune<small>' + (tuned ? 'changed' : (open ? '▾' : '▸')) + '</small></button>' +
    (open ? '<div class="ed-ftb"><p class="ed-fts">Entrance</p><p class="ed-mh">Easing</p>' + opts('ease', EASES, same('ease') || '', !hasIn) +
      tuneRange('dist', 'Distance', 25, 300, 5, A.dist || 100, mv ? 'How far it travels.' : (hasIn ? 'This entrance does not travel.' : ''), !mv) +
      '<p class="ed-mh">Direction</p>' + opts('dir', DIRS, same('dir') || '', !turns) +
      '<p class="ed-fts">Looping</p>' + tuneRange('lspeed', 'Speed', 25, 300, 5, A.lspeed || 100, '', !hasLoop) +
      tuneRange('lsize', 'Size', 25, 300, 5, A.lsize || 100, sz ? 'How far it moves, grows, turns or fades.' : (hasLoop ? 'This loop keeps its size.' : ''), !sz) +
      '<button class="btn btn-ghost sm" data-mo="tune-reset"' + (tuned ? '' : ' disabled') + '>Reset fine-tuning</button></div>' : '') + '</div>';
}
/* A slider moved: stored at once (quietly, one undo step per move); the label follows. */
function setMotionTune(key, raw){
  const v = Math.round(+raw || 0), out = $('ed-mt-' + key + '-v');
  if (out) out.textContent = tuneText(key, v);
  if (key === 'tdur'){
    change(function(d){ const sl = d.slides[ed.at]; if (v === 850) delete sl.transDur; else sl.transDur = clamp(v, 200, 4000); }, { merge: 'mt:' + ed.at + ':tdur', quiet: true });
    return;
  }
  const ids = motionIds(), val = clamp(v, 25, 300);
  change(function(d){ ids.forEach(function(id){ const t = findItem(d, id); if (!t || !t.anim) return; if (val === 100) delete t.anim[key]; else t.anim[key] = val; }); }, { merge: 'mt:' + ids.join() + ':' + key, quiet: true });
}
/* Let go: the next move is a new undo step, the slide picture and the "changed" mark follow, and
   the effect plays. The panel is not redrawn, so the slider keeps the keyboard focus. */
function motionTuneDone(key){
  lastMerge = null; refreshThumb(ed.at);
  if (key === 'tdur'){ previewTransition(); return; }
  const items = motionIds().map(function(id){ return findItem(ed.deck, id); }), tuned = items.some(function(t){ return t && isTuned(t.anim); });
  const mark = document.querySelector('#ed-fly-in .ed-fth small'), r = document.querySelector('#ed-fly-in [data-mo="tune-reset"]');
  if (mark) mark.textContent = tuned ? 'changed' : '▾';
  if (r) r.disabled = !tuned;
  previewItems(motionIds());
}
function setMotion(kind, v){
  if (kind === 'trans' || kind === 'title'){
    const key = kind === 'trans' ? 'trans' : 'titleFx';
    change(function(d){ const sl = d.slides[ed.at]; if (v) sl[key] = v; else delete sl[key]; });
    if (v){ if (kind === 'trans') previewTransition(); else previewTitle(); }
    return;
  }
  const ids = motionIds(); if (!ids.length) return;
  if (kind === 'click'){ change(function(d){ ids.forEach(function(id){ const t = findItem(d, id); if (!t) return; if (+v) t.click = clamp(+v, 1, 30); else delete t.click; }); }); return; }
  change(function(d){ ids.forEach(function(id){
    const t = findItem(d, id); if (!t || (kind === 'text' && t.type !== 'text')) return;
    t.anim = Object.assign({ in: '', loop: '', text: '', delay: 0, dur: 0 }, t.anim); t.anim[kind] = v;
    if (!t.anim.in && !t.anim.loop && !t.anim.text) delete t.anim;
  }); });
  previewItems(ids);
}
function motionAction(act){
  const ids = motionIds(), s = ed.deck.slides[ed.at];
  if (act === 'play'){ previewItems(ids); return; }
  if (act === 'tune-fold'){ ed.ftOpen = !ed.ftOpen; drawFly(); return; }
  if (act === 'tune-reset'){ change(function(d){ ids.forEach(function(id){ const t = findItem(d, id); if (t && t.anim) TUNE_KEYS.forEach(function(k){ delete t.anim[k]; }); }); }); previewItems(ids); return; }
  if (act === 'clear'){ stopMotionPreview(); change(function(d){ ids.forEach(function(id){ const t = findItem(d, id); if (t) delete t.anim; }); }); return; }
  if (act === 'clicks'){
    /* After the clicks already used by the other items of the slide; a group counts as one. */
    const base = s.items.reduce(function(m, t){ return ids.indexOf(t.id) < 0 ? Math.max(m, t.click || 0) : m; }, 0), seen = [];
    const order = ids.map(function(id){ return findItem(ed.deck, id); }).sort(function(p, q){ return Math.round(p.y / 60) - Math.round(q.y / 60) || p.x - q.x; });
    change(function(d){ order.forEach(function(t){ const k = t.group || t.id; if (seen.indexOf(k) < 0) seen.push(k); findItem(d, t.id).click = Math.min(30, base + seen.indexOf(k) + 1); }); });
    ui.toast(seen.length + ' clicks: press Next ' + seen.length + ' times to show them'); return;
  }
  if (act === 'stagger'){
    /* By position: rows from top to bottom, then left to right. */
    const order = ids.map(function(id){ return findItem(ed.deck, id); }).filter(function(t){ return t.anim; })
      .sort(function(p, q){ return Math.round(p.y / 60) - Math.round(q.y / 60) || p.x - q.x; }).map(function(t){ return t.id; });
    if (!order.length){ ui.toast('Give them an effect first'); return; }
    change(function(d){ order.forEach(function(id, i){ findItem(d, id).anim.delay = i * 180; }); });
    previewItems(order); return;
  }
  if (act === 'trans-all'){
    const v = s.trans || '', len = v && s.transDur;
    change(function(d){ d.slides.forEach(function(sl){ if (v) sl.trans = v; else delete sl.trans; if (len) sl.transDur = len; else delete sl.transDur; }); });
    ui.toast(v ? 'Every slide now uses ' + TRANSITIONS.find(function(x){ return x.id === v; }).name : 'Transitions removed from every slide');
  }
}
function setMotionNumber(key, raw){
  const ids = motionIds(), v = Math.round(clamp(+raw || 0, 0, key === 'delay' ? 20 : 10) * 1000);
  change(function(d){ ids.forEach(function(id){ const t = findItem(d, id); if (t && t.anim) t.anim[key] = v; }); });
}

/* The Theme panel: presets, the two fonts, five color roles, and the readability check. */
function themePanel(){
  const t = ed.deck.theme;
  const filter = ed.themeFilter || 'all';
  const presets = '<div class="tg-filter" role="group" aria-label="Show themes">' + [['all', 'All'], ['dark', 'Dark'], ['light', 'Light'], ['classic', 'Classic']].map(function(f){
    return '<button data-tf="' + f[0] + '" aria-pressed="' + (filter === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
    THEME_GROUPS.filter(function(g){ return filter === 'all' || filter === g[0]; }).map(function(g){
      return '<p class="tg-h">' + g[1] + '</p><div class="ed-presets">' + Object.keys(THEMES).filter(function(k){ return THEMES[k].group === g[0]; }).map(function(k){
        return '<button class="ed-preset" data-preset="' + k + '" title="' + esc(THEMES[k].about || THEMES[k].label) + '" aria-pressed="' + (t.preset === k) + '">' + themeSwatch(k) + themeName(k) + '</button>';
      }).join('') + '</div>';
    }).join('');
  const fontSel = function(key, label){
    return '<label class="ed-field"><span>' + label + '</span><select data-font="' + key + '">' + FONTS.map(function(f){
      return '<option value="' + f + '"' + (t[key] === f ? ' selected' : '') + '>' + f + '</option>';
    }).join('') + '</select></label>';
  };
  const roles = ROLES.map(function(r){
    const role = r[0], cur = t[role].toUpperCase(), inPal = PALETTE[role].some(function(p){ return p[1] === cur; });
    return '<div class="ed-role"><div class="ed-role-h"><span>' + r[1] + '</span><code id="ed-code-' + role + '">' + cur + '</code></div><div class="ed-sw">' +
      PALETTE[role].map(function(p){ return '<button data-role="' + role + '" data-color="' + p[1] + '" title="' + p[0] + '" aria-label="' + r[1] + ': ' + p[0] + '" aria-pressed="' + (p[1] === cur) + '" style="background:' + p[1] + '"></button>'; }).join('') +
      '<label class="ed-cust" title="Custom color" aria-pressed="' + !inPal + '"' + (inPal ? '' : ' style="--c:' + cur + '"') + '><input type="color" data-role="' + role + '" value="' + cur.toLowerCase() + '" aria-label="' + r[1] + ': custom color"></label>' +
      '</div></div>';
  }).join('');
  return '<h4>Theme</h4>' + presets +
    '<h4>Fonts</h4>' + fontSel('fontDisplay', 'Titles') + fontSel('fontBody', 'Body text') +
    '<h4>Colors</h4>' + roles + '<div class="ed-issues" id="ed-issues" aria-live="polite">' + issuesHTML() + '</div>';
}
function issuesHTML(){
  const list = themeIssues(ed.deck.theme);
  if (!list.length) return '<p class="ok">Readable and calm. Good for a projector.</p>';
  return list.map(function(i){ return '<p><b>' + ROLE_NAME[i.role] + '</b> · ' + esc(i.text) + '</p>'; }).join('') + '<p class="keep">These are suggestions. You can keep any color.</p>';
}
function setThemeColor(role, hex, live){
  hex = hex.toUpperCase();
  if (!/^#[0-9A-F]{6}$/.test(hex) || ed.deck.theme[role] === hex) return;
  change(function(d){ d.theme[role] = hex; }, { merge: 'theme:' + role, quiet: !!live });
  if (live){
    /* While the system picker is open, only redraw the slide, the strip and the check, so the
       picker itself is not replaced. The full panel redraws when the picker closes. */
    drawCanvas(); drawStrip();
    const code = $('ed-code-' + role); if (code) code.textContent = hex;
    const box = $('ed-issues'); if (box) box.innerHTML = issuesHTML();
  }
}

/* A small filled-in example of each layout, for the Layouts panel. */
function sampleSlide(layout){
  const fr = ed.deck.lang !== 'EN';
  return normSlide({ layout: layout, content: {
    eyebrow: fr ? 'Sujet' : 'Topic', title: layout === 'end' ? (fr ? 'Merci.' : 'Thanks.') : (fr ? 'Titre' : 'Title'),
    subtitle: layout === 'title-points' ? '' : (fr ? 'Sous-titre' : 'Subtitle'),
    points: fr ? ['Premier point', 'Deuxième point', 'Troisième point'] : ['First point', 'Second point', 'Third point'] } });
}

/* ---------- slide actions ---------- */
function newSlide(){
  return normSlide({ layout: 'title-points', content: { title: '', points: [] }, note: '' });
}
function addSlide(){ change(function(d){ d.slides.splice(ed.at + 1, 0, newSlide()); ed.at = ed.at + 1; }); }
/* New ids for copied items; an arrow copied with its boxes joins the copies, not the originals. */
function renewIds(items){
  const to = {}; items.forEach(function(it){ const id = uid('i'); to[it.id] = id; it.id = id; });
  items.forEach(function(it){ if (it.type === 'connector'){ it.props.from = to[it.props.from] || it.props.from; it.props.to = to[it.props.to] || it.props.to; } });
  return items;
}
function dupSlide(i){
  change(function(d){
    const c = clone(d.slides[i]); c.id = uid('s'); delete c.quiz; renewIds(c.items);
    d.slides.splice(i + 1, 0, c); ed.at = i + 1;
  });
}
function delSlide(i){
  if (ed.deck.slides.length < 2) return;
  change(function(d){ d.slides.splice(i, 1); if (ed.at >= i && ed.at > 0) ed.at--; });
  ui.toast('Slide deleted · Ctrl+Z to undo');
}
function moveSlide(from, to){
  if (from === to || from + 1 === to) return;
  change(function(d){
    const s = d.slides.splice(from, 1)[0], at = to > from ? to - 1 : to;
    d.slides.splice(at, 0, s); ed.at = at;
  });
}
function go(i){ stopPreview(); stopPainting(); closeMenu(); ed.at = clamp(i, 0, ed.deck.slides.length - 1); ed.sel = null; ed.multi = []; ed.fsel = null; draw(); }

/* ---------- text editing on the slide (B3) ----------
   Click a template text (eyebrow, title, subtitle, a point) and type in place. The element
   itself becomes editable, so what you see while typing is exactly the final slide. Each
   keystroke updates the deck quietly (no redraw, so the cursor never jumps), refreshes that
   slide's thumbnail and saves; a burst of typing in one field is one undo step.
     Enter        finish (title, subtitle, eyebrow) or start the next point (points)
     Shift+Enter  line break
     Backspace    at the start of a point: join it to the point above (or remove it if empty)
     Esc          finish */
const MAXLEN = { eyebrow: 120, title: 200, subtitle: 400, point: 300 };
const PLAIN = (function(){ try { const d = document.createElement('div'); d.contentEditable = 'plaintext-only'; return d.contentEditable === 'plaintext-only'; } catch(e) { return false; } })();
let editing = null;
const isPoint = function(f){ return f.indexOf('points.') === 0; };
const pointIndex = function(f){ return +f.slice(7); };
function fieldValue(s, f){ return isPoint(f) ? (s.content.points[pointIndex(f)] || '') : (s.content[f] || ''); }
function setField(d, at, f, v){
  const c = d.slides[at].content;
  if (isPoint(f)){ const i = pointIndex(f); while (c.points.length <= i) c.points.push(''); c.points[i] = v; }
  else c[f] = v;
}
function readText(el){ return el.innerText.replace(/ /g, ' ').replace(/\n+$/, ''); }
function caretTo(el, atEnd){
  const r = document.createRange(); r.selectNodeContents(el); r.collapse(!atEnd);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
}
function caretOffset(el){
  const s = getSelection(); if (!s.rangeCount) return 0;
  const cur = s.getRangeAt(0), r = document.createRange();
  r.selectNodeContents(el); r.setEnd(cur.startContainer, cur.startOffset);
  return r.toString().length;
}
function refreshThumb(i){
  const box = document.querySelector('#ed-strip [data-go="' + i + '"] .u-box');
  if (box) box.outerHTML = slideBox(ed.deck, ed.deck.slides[i], 160);
}
function startEdit(el, x, y){
  if (editing && editing.el === el) return;
  if (editing) endEdit();
  const field = el.dataset.f;
  ed.fsel = isPoint(field) ? 'points' : field; ed.sel = null; ed.multi = [];
  editing = { el: el, field: field, at: ed.at, sid: ed.deck.slides[ed.at].id };
  el.setAttribute('contenteditable', PLAIN ? 'plaintext-only' : 'true');
  el.setAttribute('spellcheck', 'true');
  el.classList.add('is-editing');
  el.addEventListener('input', onFieldInput);
  el.addEventListener('keydown', onFieldKey);
  el.addEventListener('blur', endEdit);
  el.addEventListener('paste', onFieldPaste);
  el.focus();
  let placed = false;
  if (x != null && !el.classList.contains('u-ph') && document.caretRangeFromPoint){
    const r = document.caretRangeFromPoint(x, y);
    if (r && el.contains(r.startContainer)){ const s = getSelection(); s.removeAllRanges(); s.addRange(r); placed = true; }
  }
  if (!placed) caretTo(el, true);
  drawSelection(); showHint();
}
function endEdit(){
  if (!editing) return;
  const el = editing.el;
  el.removeEventListener('input', onFieldInput); el.removeEventListener('keydown', onFieldKey);
  el.removeEventListener('blur', endEdit); el.removeEventListener('paste', onFieldPaste);
  el.removeAttribute('contenteditable'); el.classList.remove('is-editing');
  if (!readText(el)){ el.textContent = ''; el.classList.add('u-ph'); }
  editing = null; lastMerge = null;
  hideHint();
}
/* Never more text on the slide than what is kept: what goes over is taken out where it was typed. */
let toldAt = 0;
function fitText(el, max){
  const raw = readText(el); if (raw.length <= max) return raw;
  const flat = el.textContent.replace(/\u00a0/g, ' ').replace(/\n+$/, ''), off = flat === raw ? caretOffset(el) : raw.length, after = raw.slice(off);
  const before = raw.slice(0, off).slice(0, Math.max(0, max - after.length)), v = (before + after).slice(0, max);
  el.textContent = v;
  const r = document.createRange(), n = el.firstChild; if (n){ r.setStart(n, Math.min(before.length, v.length)); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  if (Date.now() - toldAt > 4000){ toldAt = Date.now(); ui.toast('This text holds up to ' + max + ' characters'); }
  return v;
}
function onFieldInput(){
  const el = editing.el, f = editing.field, at = editing.at;
  const v = fitText(el, MAXLEN[isPoint(f) ? 'point' : f] || 400);
  el.classList.toggle('u-ph', !v);
  change(function(d){ setField(d, at, f, v); }, { merge: 'f:' + editing.sid + ':' + f, quiet: true });
  refreshThumb(at); drawSelection(); showHint();
}
function onFieldPaste(e){
  if (PLAIN) return;
  e.preventDefault();
  const t = (e.clipboardData && e.clipboardData.getData('text/plain')) || '';
  document.execCommand('insertText', false, t);
}
/* Re-open editing on a point after the slide was redrawn (new point, joined point). */
function editPointAt(i, offset){
  const el = document.querySelector('#ed-canvas [data-f="points.' + i + '"]'); if (!el) return;
  startEdit(el);
  if (offset === 0) caretTo(el, false);
  else if (offset > 0){
    const tn = el.firstChild;
    if (tn && tn.nodeType === 3){ const r = document.createRange(); r.setStart(tn, Math.min(offset, tn.length)); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  }
}
function onFieldKey(e){
  const el = editing.el, f = editing.field, at = editing.at;
  if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); el.blur(); return; }
  if (e.key === 'Enter' && !e.shiftKey){
    e.preventDefault();
    if (!isPoint(f)){ el.blur(); return; }
    /* Split the point at the cursor: the text after it becomes the next point. */
    const i = pointIndex(f), text = readText(el), off = caretOffset(el);
    if (ed.deck.slides[at].content.points.length >= 8){ ui.toast('A slide holds up to 8 points'); return; }
    endEdit();
    change(function(d){ const p = d.slides[at].content.points; while (p.length <= i) p.push(''); p[i] = text.slice(0, off); p.splice(i + 1, 0, text.slice(off)); });
    editPointAt(i + 1, 0);
    return;
  }
  if (e.key === 'Backspace' && isPoint(f) && caretOffset(el) === 0 && !getSelection().toString()){
    const i = pointIndex(f), pts = ed.deck.slides[at].content.points;
    if (i === 0 || pts.length < 2) return;
    e.preventDefault();
    const text = readText(el), prev = pts[i - 1] || '';
    endEdit();
    change(function(d){ const p = d.slides[at].content.points; p[i - 1] = (prev + text).slice(0, MAXLEN.point); p.splice(i, 1); });
    editPointAt(i - 1, prev.length);
  }
}
/* A small bar above the text being edited, reminding the keys. */
function showHint(){
  if (!editing) return;
  const c = $('ed-canvas'); let h = $('ed-hint');
  if (!h){ h = document.createElement('div'); h.id = 'ed-hint'; h.className = 'ed-hint'; c.appendChild(h); }
  const pt = isPoint(editing.field);
  h.innerHTML = (pt ? '<span><kbd>Enter</kbd>new point</span><span><kbd>⌫</kbd>at start: join</span>' : '<span><kbd>Enter</kbd>done</span>') +
    '<span><kbd>Shift</kbd>+<kbd>Enter</kbd>new line</span><span><kbd>Esc</kbd>done</span>';
  /* Positions are in the canvas content (it scrolls when zoomed in), kept inside the visible part. */
  const r = editing.el.getBoundingClientRect(), cr = c.getBoundingClientRect(), sl = c.scrollLeft, st = c.scrollTop;
  /* At the bottom of the visible canvas, or at its top when the text is down there: never on the slide's
     other texts, and it lets clicks through. */
  const low = r.bottom - cr.top > c.clientHeight - h.offsetHeight - 60;
  h.style.left = sl + Math.max(8, (c.clientWidth - h.offsetWidth) / 2) + 'px';
  h.style.top = (low ? st + 8 : st + c.clientHeight - h.offsetHeight - 8) + 'px';
}
function hideHint(){ const h = $('ed-hint'); if (h) h.remove(); }

/* ---------- free text boxes and shapes (B5) ----------
   Items sit on top of the layout (slide.items, in drawing order: later = in front). Click one to
   select it: a frame with 8 handles and a floating toolbar appear. Drag to move, drag a handle
   to resize; edges and centers snap to the slide edges, its center, the layout margins and other
   items, with a guide line. Double-click a text box to type. Each drag, resize or typing burst
   is one undo step. Positions are slide pixels (1920x1080), whatever the canvas size. */
const SNAP_PX = 7;
const SNAP_X = [0, 140, 960, 1780, 1920], SNAP_Y = [0, 120, 540, 960, 1080];
let itemEditing = null, guides = [], measures = []; measures = [];
function findItem(d, id){ return d.slides[ed.at].items.find(function(i){ return i.id === id; }); }
function selItem(){ return ed.sel ? findItem(ed.deck, ed.sel) : null; }
/* ---- Selecting several items (Canva style) ----
   ed.sel is the one selected item; ed.multi holds the ids when two or more are selected (then
   ed.sel is null). Shift + click adds or removes an item; dragging on empty space draws a
   selection box; Ctrl + A selects every item on the slide. */
function multiItems(){ return ed.multi.map(function(id){ return findItem(ed.deck, id); }).filter(Boolean); }
function selectedIds(){ return ed.multi.length ? ed.multi.slice() : (ed.sel ? [ed.sel] : []); }
function setSelection(ids){
  const seen = {}, list = ids.filter(function(id){ if (seen[id] || !findItem(ed.deck, id)) return false; seen[id] = 1; return true; });
  ed.multi = list.length > 1 ? list : []; ed.sel = list.length === 1 ? list[0] : null;
  if (list.length) ed.fsel = null;
  drawSelection();
}
/* The box an item covers on the slide, its rotation included (the same as x, y, w, h when it is
   not rotated). Selection frames, snapping, the selection box and align all use what you see. */
const RAD = Math.PI / 180;
function visRect(i){
  if (!i.rot) return { x: i.x, y: i.y, w: i.w, h: i.h };
  const a = i.rot * RAD, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = i.w * c + i.h * s, h = i.w * s + i.h * c;
  return { x: i.x + i.w / 2 - w / 2, y: i.y + i.h / 2 - h / 2, w: w, h: h };
}
/* Shift while moving: keep only the larger of the two moves, so the item goes in a straight line. */
function lockAxis(ev, dx, dy){ if (!ev.shiftKey) return [dx, dy]; return Math.abs(dx) >= Math.abs(dy) ? [dx, 0] : [0, dy]; }
/* Hold Ctrl (Cmd on a Mac) while dragging to place freely, without snapping. */
function noSnap(ev){ return ev.ctrlKey || ev.metaKey; }
function bboxOf(list){
  const b = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
  list.forEach(function(i){ const v = visRect(i); b.x1 = Math.min(b.x1, v.x); b.y1 = Math.min(b.y1, v.y); b.x2 = Math.max(b.x2, v.x + v.w); b.y2 = Math.max(b.y2, v.y + v.h); });
  b.w = b.x2 - b.x1; b.h = b.y2 - b.y1; return b;
}
/* ---- Lock ----
   Lock position (Canva's lock): the item can still be selected, restyled and typed in, but not
   moved, resized, turned or deleted. Copies of a locked item are not locked. */
const LOCKED = 'Locked. Unlock it first: right-click, Unlock';
function lockedIn(ids){ return ids.some(function(id){ const t = findItem(ed.deck, id); return t && t.locked; }); }
function toggleLock(){
  const ids = selectedIds(); if (!ids.length) return;
  const lock = !lockedIn(ids);
  change(function(d){ ids.forEach(function(id){ const t = findItem(d, id); if (t){ if (lock) t.locked = true; else delete t.locked; } }); });
  setSelection(ids); ui.toast(lock ? 'Locked: it stays where it is' : 'Unlocked');
}
/* Pressing on a locked item and dragging: nothing moves; say why once the pointer really moves. */
function lockedHint(e){
  e.preventDefault();
  const x0 = e.clientX, y0 = e.clientY;
  const done = function(){ removeEventListener('pointermove', mv); removeEventListener('pointerup', done); removeEventListener('pointercancel', done); };
  const mv = function(ev){ if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 4){ done(); ui.toast(LOCKED); } };
  addEventListener('pointermove', mv); addEventListener('pointerup', done); addEventListener('pointercancel', done);
}

/* ---- Layer order ----
   fwd / back move every selected item one step (keeping their order); front / bottom move them to
   the top or the bottom of the slide. Ctrl + ] and Ctrl + [, with Shift for all the way. */
function layer(how){
  const ids = selectedIds(); if (!ids.length) return;
  const a = ed.deck.slides[ed.at].items, isSel = function(i){ return ids.indexOf(i.id) >= 0; };
  let order = a.slice();
  const swap = function(i, j){ const t = order[i]; order[i] = order[j]; order[j] = t; };
  if (how === 'front') order = a.filter(function(i){ return !isSel(i); }).concat(a.filter(isSel));
  else if (how === 'bottom') order = a.filter(isSel).concat(a.filter(function(i){ return !isSel(i); }));
  else if (how === 'fwd'){ for (let i = order.length - 2; i >= 0; i--) if (isSel(order[i]) && !isSel(order[i + 1])) swap(i, i + 1); }
  else { for (let i = 1; i < order.length; i++) if (isSel(order[i]) && !isSel(order[i - 1])) swap(i, i - 1); }
  if (order.every(function(it, i){ return it === a[i]; })){ ui.toast(how === 'front' || how === 'fwd' ? 'Already in front' : 'Already at the back'); return; }
  const ids2 = order.map(function(i){ return i.id; });
  change(function(d){ const s = d.slides[ed.at], by = {}; s.items.forEach(function(i){ by[i.id] = i; }); s.items = ids2.map(function(id){ return by[id]; }); });
}

/* ---- Align to the slide (right-click menu) ----
   Moves the selection as one block, so several items keep their layout. */
function alignToSlide(how){
  const ids = selectedIds(), list = ids.map(function(id){ return findItem(ed.deck, id); }).filter(Boolean); if (!list.length) return;
  if (lockedIn(ids)){ ui.toast(LOCKED); return; }
  const B = bboxOf(list);
  const dx = { left: -B.x1, hcenter: 960 - (B.x1 + B.w / 2), right: 1920 - B.x2 }[how] || 0;
  const dy = { top: -B.y1, vmiddle: 540 - (B.y1 + B.h / 2), bottom: 1080 - B.y2 }[how] || 0;
  change(function(d){ ids.forEach(function(id){ const t = findItem(d, id); if (t){ t.x = Math.round(t.x + dx); t.y = Math.round(t.y + dy); } }); });
}

/* ---- Distance labels while dragging ----
   The gap from the moving box to the nearest item on each side (only items level with it on that
   side), drawn as a thin line with the distance in slide pixels. */
function measureGaps(r, skip){
  const near = { l: null, r: null, t: null, b: null };
  const keep = function(k, d, o){ if (d >= 1 && (!near[k] || d < near[k].d)) near[k] = { d: d, o: o }; };
  ed.deck.slides[ed.at].items.forEach(function(it){
    if (skip.indexOf(it.id) >= 0) return;
    const o = visRect(it);
    if (o.y < r.y + r.h && o.y + o.h > r.y){ keep('l', r.x - (o.x + o.w), o); keep('r', o.x - (r.x + r.w), o); }
    if (o.x < r.x + r.w && o.x + o.w > r.x){ keep('t', r.y - (o.y + o.h), o); keep('b', o.y - (r.y + r.h), o); }
  });
  const out = [];
  const midY = function(o){ return (Math.max(r.y, o.y) + Math.min(r.y + r.h, o.y + o.h)) / 2; }, midX = function(o){ return (Math.max(r.x, o.x) + Math.min(r.x + r.w, o.x + o.w)) / 2; };
  if (near.l){ const y = midY(near.l.o); out.push({ x1: r.x - near.l.d, y1: y, x2: r.x, y2: y, d: near.l.d }); }
  if (near.r){ const y = midY(near.r.o); out.push({ x1: r.x + r.w, y1: y, x2: r.x + r.w + near.r.d, y2: y, d: near.r.d }); }
  if (near.t){ const x = midX(near.t.o); out.push({ x1: x, y1: r.y - near.t.d, x2: x, y2: r.y, d: near.t.d }); }
  if (near.b){ const x = midX(near.b.o); out.push({ x1: x, y1: r.y + r.h, x2: x, y2: r.y + r.h + near.b.d, d: near.b.d }); }
  return out;
}

/* ---- Right-click menu ----
   On an item (or the selection): copy, cut, paste, duplicate, styles, group, layer order, align to
   the slide, lock, delete. On empty space: paste, select all, unlock all. Arrow keys move through
   it, Enter picks, Esc closes. */
const PG = [['left', 'al-left', 'Left edge of the slide'], ['hcenter', 'al-hcenter', 'Center of the slide (left to right)'], ['right', 'al-right', 'Right edge of the slide'],
  ['top', 'al-top', 'Top of the slide'], ['vmiddle', 'al-vmiddle', 'Middle of the slide (top to bottom)'], ['bottom', 'al-bottom', 'Bottom of the slide']];
function menuHTML(){
  const ids = selectedIds(), n = ids.length, locked = lockedIn(ids), items = ed.deck.slides[ed.at].items;
  const row = function(m, label, k, off){ return '<button class="mi" role="menuitem" data-m="' + m + '"' + (off ? ' disabled' : '') + '>' + label + (k ? '<span class="k">' + k + '</span>' : '') + '</button>'; };
  const sep = '<div class="sep" role="separator"></div>';
  if (!n) return row('paste', 'Paste', 'Ctrl+V', !clip) + row('selall', 'Select all', 'Ctrl+A', !items.length) +
    (items.some(function(i){ return i.locked; }) ? sep + row('unlockall', 'Unlock all') : '');
  return row('copy', 'Copy', 'Ctrl+C') + row('cut', 'Cut', 'Ctrl+X', locked) + row('paste', 'Paste', 'Ctrl+V', !clip) + row('dup', 'Duplicate', 'Ctrl+D') + sep +
    (n === 1 ? row('cstyle', 'Copy style', 'Ctrl+Alt+C') : '') + row('pstyle', 'Paste style', 'Ctrl+Alt+V', !styleClip) + sep +
    (n > 1 ? (selectedGroup() ? row('ungroup', 'Ungroup', 'Ctrl+Shift+G') : row('group', 'Group', 'Ctrl+G')) + sep : '') +
    row('front', 'Bring to front', 'Ctrl+Shift+]') + row('fwd', 'Bring forward', 'Ctrl+]') + row('back', 'Send backward', 'Ctrl+[') + row('bottom', 'Send to back', 'Ctrl+Shift+[') + sep +
    '<div class="cap">Align to slide</div><div class="row">' + PG.map(function(p){ return '<button class="ic" role="menuitem" data-m="pg-' + p[0] + '" title="' + p[2] + '" aria-label="' + p[2] + '"' + (locked ? ' disabled' : '') + '>' + AL(ALIGN[p[1]][1]) + '</button>'; }).join('') + '</div>' + sep +
    row('lock', locked ? 'Unlock' : 'Lock position', 'Alt+Shift+L') + row('del', 'Delete', 'Del', locked);
}
function openMenu(x, y){
  closeMenu();
  const m = document.createElement('div'); m.id = 'ed-menu'; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', 'Item actions');
  m.innerHTML = menuHTML(); document.body.appendChild(m);
  m.style.left = Math.max(6, Math.min(x, innerWidth - m.offsetWidth - 6)) + 'px';
  m.style.top = Math.max(6, Math.min(y, innerHeight - m.offsetHeight - 6)) + 'px';
  m.addEventListener('click', onMenuClick); m.addEventListener('keydown', onMenuKey);
  const first = m.querySelector('button:not([disabled])'); if (first) first.focus({ preventScroll: true });
  setTimeout(function(){ addEventListener('pointerdown', onMenuAway, true); addEventListener('wheel', closeMenu, true); addEventListener('resize', closeMenu); addEventListener('blur', closeMenu); addEventListener('hashchange', closeMenu); }, 0);
}
function closeMenu(){
  const m = $('ed-menu'); if (!m) return;
  m.remove();
  removeEventListener('pointerdown', onMenuAway, true); removeEventListener('wheel', closeMenu, true); removeEventListener('resize', closeMenu); removeEventListener('blur', closeMenu); removeEventListener('hashchange', closeMenu);
}
function onMenuAway(e){ if (!(e.target.closest && e.target.closest('#ed-menu'))) closeMenu(); }
function onMenuKey(e){
  const bs = [].slice.call($('ed-menu').querySelectorAll('button:not([disabled])')), i = bs.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === 'ArrowLeft'){
    e.preventDefault(); e.stopPropagation();
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
    if (bs.length) bs[(i + step + bs.length) % bs.length].focus();
  } else if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); closeMenu(); }
  else if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Tab'){ closeMenu(); }
}
function onMenuClick(e){
  const b = e.target.closest('button[data-m]'); if (!b || b.disabled) return;
  closeMenu(); menuAction(b.dataset.m);
}
function menuAction(m){
  const ids = selectedIds(), several = ed.multi.length > 1;
  if (m === 'copy') copySel(false);
  else if (m === 'cut') copySel(true);
  else if (m === 'paste') pasteClip();
  else if (m === 'dup'){ if (several) multiAction('dup'); else itemAction('dup'); }
  else if (m === 'del'){ if (several) multiAction('del'); else itemAction('del'); }
  else if (m === 'cstyle'){ if (copyStyle()) ui.toast('Style copied. Paste it with right-click, Paste style'); }
  else if (m === 'pstyle') pasteStyle(ids);
  else if (m === 'group') groupSel();
  else if (m === 'ungroup') ungroupSel();
  else if (m === 'front' || m === 'fwd' || m === 'back' || m === 'bottom') layer(m);
  else if (m.indexOf('pg-') === 0) alignToSlide(m.slice(3));
  else if (m === 'lock') toggleLock();
  else if (m === 'selall') setSelection(ed.deck.slides[ed.at].items.map(function(i){ return i.id; }));
  else if (m === 'unlockall') change(function(d){ d.slides[ed.at].items.forEach(function(i){ delete i.locked; }); });
}

/* ---- Groups ----
   Grouped items share item.group. A click on any of them selects the whole group; a second click
   (without dragging) on one item of the selected group picks just that item. Ctrl + G groups,
   Ctrl + Shift + G ungroups. */
function groupOf(id){ const it = findItem(ed.deck, id); return it && it.group ? it.group : null; }
function groupMembers(g){ return ed.deck.slides[ed.at].items.filter(function(i){ return i.group === g; }).map(function(i){ return i.id; }); }
function withGroups(ids){
  const out = [];
  ids.forEach(function(id){ const g = groupOf(id); (g ? groupMembers(g) : [id]).forEach(function(x){ if (out.indexOf(x) < 0) out.push(x); }); });
  return out;
}
/* The group id when the selection is exactly one whole group, else null. */
function selectedGroup(){
  const ids = selectedIds(); if (ids.length < 2) return null;
  const g = groupOf(ids[0]); if (!g || !ids.every(function(id){ return groupOf(id) === g; })) return null;
  return groupMembers(g).length === ids.length ? g : null;
}
function groupSel(){
  const ids = selectedIds(); if (ids.length < 2){ ui.toast('Select two or more items to group them'); return; }
  const g = uid('g');
  change(function(d){ ids.forEach(function(id){ const t = findItem(d, id); if (t) t.group = g; }); tidyGroups(d.slides[ed.at].items); });
  setSelection(ids); ui.toast('Grouped');
}
function ungroupSel(){
  const ids = selectedIds(); if (!ids.some(function(id){ return groupOf(id); })) return;
  change(function(d){ ids.forEach(function(id){ const t = findItem(d, id); if (t) delete t.group; }); tidyGroups(d.slides[ed.at].items); });
  setSelection(ids); ui.toast('Ungrouped');
}
/* Copies of items with new ids, moved by dx, dy. A group copied whole stays a group (with a new id);
   one item copied out of a group is copied on its own. */
function copiesOf(list, dx, dy){
  const n = {}, map = {};
  list.forEach(function(i){ if (i.group) n[i.group] = (n[i.group] || 0) + 1; });
  return renewIds(list.map(function(i){
    const c = clone(i); c.x = Math.min(Math.round(c.x + dx), 1880); c.y = Math.min(Math.round(c.y + dy), 1040);
    if (c.group){ if (n[c.group] > 1) c.group = map[c.group] || (map[c.group] = uid('g')); else delete c.group; }
    delete c.locked;
    return c;
  }));
}

/* ---- Copy, cut, paste ----
   The clipboard lives in the page, so items can be pasted on another slide or into another deck
   (colors are theme roles, so they take the new deck's theme). Pasting on the slide they came
   from offsets each copy by 40 px; on another slide the first paste keeps the same position. */
let clip = null;
function copySel(cut){
  const ids = selectedIds(), order = ed.deck.slides[ed.at].items;
  const list = order.filter(function(i){ return ids.indexOf(i.id) >= 0; });
  if (!list.length) return;
  if (cut && lockedIn(ids)){ ui.toast(LOCKED); return; }
  clip = { items: clone(list), slide: cut ? null : ed.deck.slides[ed.at].id, pastes: {} };
  const what = list.length > 1 ? list.length + ' items' : '1 item';
  if (cut){
    ed.sel = null; ed.multi = [];
    change(function(d){ const s = d.slides[ed.at]; s.items = tidyGroups(s.items.filter(function(i){ return ids.indexOf(i.id) < 0; })); });
    ui.toast('Cut ' + what + '. Ctrl + V to paste');
  } else ui.toast('Copied ' + what + '. Ctrl + V to paste');
}
function pasteClip(){
  if (!clip) return;
  const s = ed.deck.slides[ed.at];
  if (s.items.length + clip.items.length > 60){ ui.toast('A slide holds up to 60 items'); return; }
  const n = clip.pastes[s.id] = (clip.pastes[s.id] || 0) + 1, off = 40 * (s.id === clip.slide ? n : n - 1);
  const copies = copiesOf(clip.items, off, off);
  change(function(d){ copies.forEach(function(c){ d.slides[ed.at].items.push(c); }); });
  setSelection(copies.map(function(c){ return c.id; }));
}

/* ---- Copy style (Canva's paint roller) ----
   The look of one item, without its text or its object; then click another item of the same
   kind to give it that look. Ctrl + Alt + C copies the style, Ctrl + Alt + V pastes it onto the
   selected items. */
const STYLE_KEYS = { text: ['font', 'size', 'weight', 'color', 'align'], shape: ['fill', 'radius', 'style', 'stroke', 'dash', 'arrows'], object3d: ['color', 'speed', 'plays', 'yaw', 'pitch', 'zoom', 'pose', 'spin', 'parts'], image: ['fit', 'radius', 'opacity'], code: ['lang', 'size', 'lines', 'frame'], chart: ['kind', 'color', 'values', 'grid'], video: ['fit', 'radius', 'start', 'loop', 'sound'], connector: ['path', 'arrows', 'dash', 'width', 'color'], icon: ['color'] };
const TYPE_ONE = { text: 'a text box', shape: 'a shape', object3d: 'a 3D object', image: 'an image', code: 'a code block', chart: 'a chart', video: 'a video', connector: 'an arrow', icon: 'an icon' };
const TYPE_ALL = { text: 'text boxes', shape: 'shapes', object3d: '3D objects', image: 'images', code: 'code blocks', chart: 'charts', video: 'videos', connector: 'arrows', icon: 'icons' };
let styleClip = null, painting = false;
function copyStyle(it){
  it = it || selItem(); if (!it){ ui.toast('Select one item to copy its style'); return false; }
  const p = {}; STYLE_KEYS[it.type].forEach(function(k){ p[k] = it.props[k]; });
  styleClip = { type: it.type, props: p, logo: it.props.kind === 'logo3d' }; return true;
}
function pasteStyle(ids){
  if (!styleClip){ ui.toast('Copy a style first: Ctrl + Alt + C, or the paint roller'); return; }
  const sc = styleClip, hits = ids.filter(function(id){ const t = findItem(ed.deck, id); return t && t.type === sc.type; });
  if (!hits.length){ if (ids.length) ui.toast('This style is for ' + TYPE_ALL[sc.type]); return; }
  /* A setting the copied item does not have (a view setting left at its default) is removed. */
  change(function(d){ hits.forEach(function(id){ const p = findItem(d, id).props; STYLE_KEYS[sc.type].forEach(function(k){ if (k === 'parts' && (sc.logo || p.kind === 'logo3d')) return; /* a logo's parts are its outlines, not a style */ if (sc.props[k] === undefined) delete p[k]; else p[k] = clone(sc.props[k]); }); }); });
}
function startPainting(){
  painting = true; $('ed-canvas').classList.add('painting'); drawSelection();
  ui.toast('Click ' + TYPE_ONE[styleClip.type] + ' to give it this style. Esc to stop');
}
function stopPainting(){
  if (!painting) return;
  painting = false; const c = $('ed-canvas'); if (c) c.classList.remove('painting'); drawSelection();
}

/* The item under a screen point, even if it sits under the selection frame. */
function itemAt(x, y){
  const els = document.elementsFromPoint(x, y);
  for (let i = 0; i < els.length; i++){ const it = els[i].closest && els[i].closest('#ed-canvas .us [data-item]'); if (it) return it.dataset.item; }
  return null;
}
const AL = function(p){ return svg(p, 16); };
/* Align icons, shared by the multi-select toolbar and the right-click menu. */
const ALIGN = {
  'al-left': ['Align left edges', '<path d="M3 2.5v11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><rect x="5" y="4" width="8" height="3" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="5" y="9" width="5" height="3" rx="1" stroke="currentColor" stroke-width="1.3"/>'],
  'al-hcenter': ['Align centers (left to right)', '<path d="M8 2v12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><rect x="3" y="4" width="10" height="3" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="5" y="9" width="6" height="3" rx="1" stroke="currentColor" stroke-width="1.3"/>'],
  'al-right': ['Align right edges', '<path d="M13 2.5v11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><rect x="3" y="4" width="8" height="3" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="6" y="9" width="5" height="3" rx="1" stroke="currentColor" stroke-width="1.3"/>'],
  'al-top': ['Align top edges', '<path d="M2.5 3h11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><rect x="4" y="5" width="3" height="8" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="5" width="3" height="5" rx="1" stroke="currentColor" stroke-width="1.3"/>'],
  'al-vmiddle': ['Align middles (top to bottom)', '<path d="M2 8h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><rect x="4" y="3" width="3" height="10" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="5" width="3" height="6" rx="1" stroke="currentColor" stroke-width="1.3"/>'],
  'al-bottom': ['Align bottom edges', '<path d="M2.5 13h11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><rect x="4" y="3" width="3" height="8" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="6" width="3" height="5" rx="1" stroke="currentColor" stroke-width="1.3"/>']
};
function multiToolsHTML(n, grouped){
  const b = function(v, title, icon){ return '<button data-ip="' + v + '" title="' + title + '">' + AL(icon) + '</button>'; };
  return '<span class="lbl">' + (grouped ? 'Group of ' + n : n + ' selected') + '</span>' +
    (grouped ? '<button data-ip="ungroup" title="Ungroup (Ctrl+Shift+G)">Ungroup</button>' : '<button data-ip="group" title="Group (Ctrl+G)">Group</button>') +
    (n === 2 ? '<button data-ip="connect" title="Draw an arrow from the first to the second; it stays attached when they move">' + svg('<path d="M2.5 12.5L11 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M6.5 3.5H11.5V8.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>', 16) + 'Connect</button>' : '') +
    '<span class="d"></span>' +
    b('al-left', ALIGN['al-left'][0], ALIGN['al-left'][1]) +
    b('al-hcenter', ALIGN['al-hcenter'][0], ALIGN['al-hcenter'][1]) +
    b('al-right', ALIGN['al-right'][0], ALIGN['al-right'][1]) +
    '<span class="d"></span>' +
    b('al-top', ALIGN['al-top'][0], ALIGN['al-top'][1]) +
    b('al-vmiddle', ALIGN['al-vmiddle'][0], ALIGN['al-vmiddle'][1]) +
    b('al-bottom', ALIGN['al-bottom'][0], ALIGN['al-bottom'][1]) +
    (n >= 3 ? '<span class="d"></span>' +
      b('dist-h', 'Space evenly, left to right', '<path d="M2 2.5v11M14 2.5v11" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><rect x="6" y="5" width="4" height="6" rx="1" stroke="currentColor" stroke-width="1.3"/>') +
      b('dist-v', 'Space evenly, top to bottom', '<path d="M2.5 2h11M2.5 14h11" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><rect x="5" y="6" width="6" height="4" rx="1" stroke="currentColor" stroke-width="1.3"/>') : '') +
    '<span class="d"></span><button data-ip="motion" title="Motion for all of them">' + svg(ICON.motion) + '</button><button data-ip="dup" title="Duplicate (Ctrl+D)">' + svg(ICON.dup, 16) + '</button><button data-ip="del" title="Delete (Del)">' + svg(ICON.del, 16) + '</button>';
}
function drawMulti(list, g, c, grouped){
  list.forEach(function(it){
    const o = document.createElement('div'); o.className = 'ed-msel';
    o.style.cssText = 'left:' + (g.ox + it.x * g.k) + 'px;top:' + (g.oy + it.y * g.k) + 'px;width:' + (it.w * g.k) + 'px;height:' + (it.h * g.k) + 'px' + (it.rot ? ';transform:rotate(' + it.rot + 'deg)' : '');
    c.appendChild(o);
  });
  const B = bboxOf(list), s = document.createElement('div'); s.id = 'ed-sel'; s.className = grouped ? 'multi group' : 'multi';
  s.style.cssText = 'left:' + (g.ox + B.x1 * g.k) + 'px;top:' + (g.oy + B.y1 * g.k) + 'px;width:' + (B.w * g.k) + 'px;height:' + (B.h * g.k) + 'px';
  s.innerHTML = ['nw', 'ne', 'se', 'sw'].map(function(h){ return '<span data-h="' + h + '" class="h-' + h + '"></span>'; }).join('');
  c.appendChild(s);
  return B;
}
function geom(){
  const box = document.querySelector('#ed-canvas .u-box'), us = box && box.querySelector('.us');
  return box ? { k: +us.dataset.k || 1, ox: box.offsetLeft, oy: box.offsetTop, w: box.offsetWidth, h: box.offsetHeight } : null;
}
function dot(role){ return '<span class="dot" style="background:' + ed.deck.theme[role] + '"></span>'; }
function toolsHTML(it){
  const p = it.props, pr = function(cond){ return ' aria-pressed="' + !!cond + '"'; };
  const tail = '<span class="d"></span>' + (TAG_TYPES.indexOf(it.type) >= 0 ? '<button data-ip="labels" title="My labels: add names that point at parts"' + pr(!!p.tags) + '>Labels</button>' : '') + '<button data-ip="cstyle" title="Copy style (Ctrl+Alt+C), then click an item to paste it"' + pr(painting) + '>' + svg('<rect x="2.5" y="2.5" width="9" height="4" rx="1.2" stroke="currentColor" stroke-width="1.4"/><path d="M11.5 4.5H13.5V8H8v2.5" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><rect x="6.8" y="10.5" width="2.4" height="3.5" rx=".8" fill="currentColor"/>', 16) + '</button>' +
    (it.type !== 'object3d' ? '<button data-ip="motion" title="Motion: entrance, text effect, looping"' + pr(!!it.anim) + '>' + svg(ICON.motion) + '</button>' : '') +
    '<button data-ip="lock" title="' + (it.locked ? 'Unlock' : 'Lock position') + ' (Alt+Shift+L)"' + pr(it.locked) + '>' + svg(it.locked ? '<rect x="3.5" y="7" width="9" height="6.5" rx="1.5" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" stroke-width="1.4"/>' : '<rect x="3.5" y="7" width="9" height="6.5" rx="1.5" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 7V5a2.5 2.5 0 0 1 4.8-1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>', 16) + '</button>' +
    '<button data-ip="front" title="Bring forward (Ctrl+])">' + svg('<path d="M8 12V4M4.5 7.5L8 4l3.5 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>', 16) + '</button>' +
    '<button data-ip="back" title="Send backward (Ctrl+[)">' + svg('<path d="M8 4v8M4.5 8.5L8 12l3.5-3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>', 16) + '</button>' +
    '<button data-ip="dup" title="Duplicate (Ctrl+D)">' + svg(ICON.dup, 16) + '</button><button data-ip="del" title="Delete (Del)">' + svg(ICON.del, 16) + '</button>';
  if (it.type === 'text'){
    return '<span class="seg"><button data-ip="font" data-v="display"' + pr(p.font === 'display') + '>Display</button><button data-ip="font" data-v="body"' + pr(p.font === 'body') + '>Body</button><button data-ip="font" data-v="mono"' + pr(p.font === 'mono') + '>Mono</button></span>' +
      '<span class="d"></span><span class="num"><button data-ip="size" data-v="-" title="Smaller">−</button><input type="number" data-ipn="size" min="12" max="400" value="' + p.size + '" aria-label="Text size"><button data-ip="size" data-v="+" title="Larger">+</button></span>' +
      '<button data-ip="weight" title="Bold"' + pr(p.weight >= 600) + '><b>B</b></button>' +
      '<span class="d"></span><button data-ip="color" data-v="fg" title="Text color"' + pr(p.color === 'fg') + '>' + dot('fg') + '</button><button data-ip="color" data-v="muted" title="Secondary text color"' + pr(p.color === 'muted') + '>' + dot('muted') + '</button><button data-ip="color" data-v="accent" title="Accent color"' + pr(p.color === 'accent') + '>' + dot('accent') + '</button>' +
      '<span class="d"></span><button data-ip="align" data-v="left" title="Align left"' + pr(p.align === 'left') + '>' + svg('<path d="M3 4h10M3 8h6M3 12h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>', 16) + '</button>' +
      '<button data-ip="align" data-v="center" title="Center"' + pr(p.align === 'center') + '>' + svg('<path d="M3 4h10M5 8h6M4 12h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>', 16) + '</button>' +
      '<button data-ip="align" data-v="right" title="Align right"' + pr(p.align === 'right') + '>' + svg('<path d="M3 4h10M7 8h6M5 12h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>', 16) + '</button>' + tail;
  }
  if (it.type === 'shape'){
    const isLine = p.kind === 'line', outl = p.style === 'outline' || p.kind === 'arc';
    const num = function(act, label, title){ return '<span class="num"><button data-ip="' + act + '" data-v="-" title="' + title + ': less">−</button><span class="lbl">' + label + '</span><button data-ip="' + act + '" data-v="+" title="' + title + ': more">+</button></span>'; };
    return '<select data-ipsel="skind" aria-label="Shape">' + SHAPE_KINDS.map(function(k){ return '<option value="' + k[0] + '"' + (k[0] === p.kind ? ' selected' : '') + '>' + k[1] + '</option>'; }).join('') + '</select>' +
      '<span class="d"></span>' + ['surface', 'accent', 'muted', 'fg'].map(function(r){ return '<button data-ip="fill" data-v="' + r + '" title="' + { surface: 'Surface', accent: 'Accent', muted: 'Secondary', fg: 'Text' }[r] + ' color"' + pr(p.fill === r) + '>' + dot(r) + '</button>'; }).join('') +
      (!isLine && p.kind !== 'arc' ? '<span class="d"></span><span class="seg"><button data-ip="sstyle" data-v="fill" title="Filled"' + pr(!outl) + '>Filled</button><button data-ip="sstyle" data-v="outline" title="Only the outline"' + pr(outl) + '>Outline</button></span>' : '') +
      (outl ? num('sstroke', p.stroke + ' px', 'Outline thickness') : '') +
      (outl || isLine ? '<button data-ip="sdash" title="Dashed"' + pr(p.dash) + '>Dashed</button>' : '') +
      (isLine ? '<span class="d"></span><span class="seg"><button data-ip="sarrows" data-v="none" title="No arrowhead"' + pr(!p.arrows) + '>—</button><button data-ip="sarrows" data-v="end" title="Arrowhead at the end"' + pr(p.arrows === 'end') + '>→</button><button data-ip="sarrows" data-v="both" title="Arrowheads at both ends"' + pr(p.arrows === 'both') + '>↔</button></span>' : '') +
      (p.kind === 'polygon' ? '<span class="d"></span>' + num('ssides', p.sides + ' sides', 'Sides') : '') +
      (p.kind === 'star' ? '<span class="d"></span>' + num('spoints', p.points + ' points', 'Points') : '') +
      (p.kind === 'rect' ? '<span class="d"></span>' + num('radius', 'Corners', 'Corners') : '') + tail;
  }
  if (it.type === 'image'){
    return '<span class="seg"><button data-ip="fit" data-v="cover" title="Fill the box (the edges may be cut)"' + pr(p.fit === 'cover') + '>Fill</button><button data-ip="fit" data-v="contain" title="Show the whole image"' + pr(p.fit === 'contain') + '>Fit</button></span>' +
      '<span class="d"></span><span class="num"><button data-ip="radius" data-v="-" title="Sharper corners">−</button><span class="lbl">Corners</span><button data-ip="radius" data-v="+" title="Rounder corners">+</button></span>' +
      '<span class="d"></span><span class="num"><button data-ip="opacity" data-v="-" title="More see-through">−</button><span class="lbl">' + p.opacity + '%</span><button data-ip="opacity" data-v="+" title="Less see-through">+</button></span>' +
      '<span class="d"></span><button data-ip="natural" title="Give the box the image\'s own proportions">Original shape</button><button data-ip="replace" title="Replace the image">Replace</button>' + tail;
  }
  if (it.type === 'code'){
    return '<button data-ip="editcode" title="Change the code (double-click or Enter)">' + svg('<path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>', 16) + 'Edit code</button>' +
      '<select data-ipsel="clang" aria-label="Language">' + LANGS.map(function(l){ return '<option value="' + l[0] + '"' + (l[0] === p.lang ? ' selected' : '') + '>' + esc(l[1]) + '</option>'; }).join('') + '</select>' +
      '<span class="d"></span><span class="num"><button data-ip="csize" data-v="-" title="Smaller">−</button><input type="number" data-ipn="size" min="12" max="80" value="' + p.size + '" aria-label="Code size"><button data-ip="csize" data-v="+" title="Larger">+</button></span>' +
      '<span class="d"></span><span class="seg"><button data-ip="frame" data-v="window" title="In an editor window"' + pr(p.frame === 'window') + '>Window</button><button data-ip="frame" data-v="plain" title="Only the code"' + pr(p.frame === 'plain') + '>Plain</button></span>' +
      '<button data-ip="lines" title="Line numbers"' + pr(p.lines) + '>1 2 3</button>' +
      '<span class="d"></span><span class="lbl">Highlight line</span><span class="num"><input type="number" data-ipn="hl" min="0" max="999" value="' + p.hl + '" aria-label="Highlighted line (0 for none)" title="The line to highlight (0 for none)"></span>' + tail;
  }
  if (it.type === 'connector'){
    return '<span class="seg"><button data-ip="cpath" data-v="straight" title="Straight"' + pr(p.path === 'straight') + '>Straight</button><button data-ip="cpath" data-v="elbow" title="Right angles"' + pr(p.path === 'elbow') + '>Angled</button></span>' +
      '<span class="d"></span><span class="seg"><button data-ip="carrows" data-v="none" title="No arrowhead"' + pr(p.arrows === 'none') + '>—</button><button data-ip="carrows" data-v="end" title="Arrowhead at the end"' + pr(p.arrows === 'end') + '>→</button><button data-ip="carrows" data-v="both" title="Both ends"' + pr(p.arrows === 'both') + '>↔</button></span>' +
      '<button data-ip="cflip" title="Turn the arrow around">Flip</button><button data-ip="cdash" title="Dashed"' + pr(p.dash) + '>Dashed</button><button data-ip="cflow" title="Dots keep travelling along the arrow, to show a flow"' + pr(!!p.flow) + '>Flow</button>' +
      '<span class="d"></span><input class="ed-clab" data-clabel="1" maxlength="40" placeholder="Label" aria-label="Label on the arrow" title="A short text on the middle of the arrow" value="' + esc(p.label || '') + '">' +
      '<span class="d"></span><span class="num"><button data-ip="cwidth" data-v="-" title="Thinner">−</button><span class="lbl">' + p.width + ' px</span><button data-ip="cwidth" data-v="+" title="Thicker">+</button></span>' +
      '<span class="d"></span><button data-ip="color" data-v="muted" title="Secondary color"' + pr(p.color === 'muted') + '>' + dot('muted') + '</button><button data-ip="color" data-v="accent" title="Accent color"' + pr(p.color === 'accent') + '>' + dot('accent') + '</button><button data-ip="color" data-v="fg" title="Text color"' + pr(p.color === 'fg') + '>' + dot('fg') + '</button>' + tail;
  }
  if (it.type === 'video'){
    return '<span class="seg"><button data-ip="fit" data-v="cover" title="Fill the box (the edges may be cut)"' + pr(p.fit === 'cover') + '>Fill</button><button data-ip="fit" data-v="contain" title="Show the whole video"' + pr(p.fit === 'contain') + '>Fit</button></span>' +
      '<span class="d"></span><span class="num"><button data-ip="radius" data-v="-" title="Sharper corners">−</button><span class="lbl">Corners</span><button data-ip="radius" data-v="+" title="Rounder corners">+</button></span>' +
      '<span class="d"></span><span class="lbl">Starts</span><span class="seg"><button data-ip="vstart" data-v="click" title="Plays when you click it or press V"' + pr(p.start === 'click') + '>On click</button><button data-ip="vstart" data-v="open" title="Plays as soon as the slide opens"' + pr(p.start === 'open') + '>With the slide</button></span>' +
      '<button data-ip="vloop" title="Play it again and again"' + pr(p.loop) + '>Loop</button><button data-ip="vsound" title="Sound on or off"' + pr(p.sound) + '>Sound</button>' +
      '<span class="d"></span><button data-ip="natural" title="Give the box the video\'s own proportions">Original shape</button><button data-ip="replace" title="Replace the video">Replace</button>' + tail;
  }
  if (it.type === 'icon'){
    return '<span class="lbl">' + esc(iconLabel(p.name)) + '</span><span class="d"></span>' + [['accent', 'Accent color'], ['fg', 'Text color'], ['muted', 'Secondary color']].map(function(c){ return '<button data-ip="color" data-v="' + c[0] + '" title="' + c[1] + '"' + pr(p.color === c[0]) + '>' + dot(c[0]) + '</button>'; }).join('') +
      '<span class="d"></span><button data-ip="icon3d" title="Turn it into a 3D object">' + svg(ICON.obj) + 'Make it 3D</button>' + tail;
  }
  if (it.type === 'chart'){
    return '<button data-ip="editchart" title="Change the numbers (double-click or Enter)">' + svg('<path d="M3 13V8M8 13V3M13 13V6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>', 16) + 'Edit data</button>' +
      '<span class="d"></span><span class="seg">' + CHART_KINDS.map(function(k){ return '<button data-ip="ckind" data-v="' + k[0] + '"' + pr(p.kind === k[0]) + '>' + k[1] + '</button>'; }).join('') + '</span>' +
      '<span class="d"></span><button data-ip="color" data-v="accent" title="Accent color"' + pr(p.color === 'accent') + '>' + dot('accent') + '</button><button data-ip="color" data-v="fg" title="Text color"' + pr(p.color === 'fg') + '>' + dot('fg') + '</button><button data-ip="color" data-v="muted" title="Secondary color"' + pr(p.color === 'muted') + '>' + dot('muted') + '</button>' +
      '<span class="d"></span><button data-ip="cvalues" title="Show the numbers"' + pr(p.values) + '>Values</button>' + (p.kind === 'line' ? '<button data-ip="csmooth" title="A smooth curve through the points"' + pr(!!p.smooth) + '>Smooth</button>' : '') + (p.kind !== 'donut' ? '<button data-ip="cgrid" title="Grid lines with a scale"' + pr(p.grid) + '>Grid</button>' : '') + tail;
  }
  if (it.type === 'object3d'){
    return '<select data-ipsel="okind\" aria-label="Which 3D object">' + (p.kind === 'logo3d' ? OBJECTS.concat(OBJECT_BY_ID.logo3d) : OBJECTS).map(function(o){ return '<option value="' + o.id + '"' + (o.id === p.kind ? ' selected' : '') + '>' + esc(o.name) + '</option>'; }).join('') + '</select>' +
      '<span class="d"></span><button data-ip="color" data-v="accent" title="Accent color"' + pr(p.color === 'accent') + '>' + dot('accent') + '</button><button data-ip="color" data-v="fg" title="Text color"' + pr(p.color === 'fg') + '>' + dot('fg') + '</button><button data-ip="color" data-v="muted" title="Secondary color"' + pr(p.color === 'muted') + '>' + dot('muted') + '</button>' +
      '<span class="d"></span><span class="lbl">Speed</span><span class="seg">' + [.5, 1, 1.5, 2].map(function(v){ return '<button data-ip="speed" data-v="' + v + '"' + pr(Math.abs(p.speed - v) < .01) + '>' + v + '×</button>'; }).join('') + '</span>' +
      '<span class="d"></span><span class="lbl">Motion</span><span class="seg">' + [[0, 'Still'], [3, 'Moving']].map(function(v){ return '<button data-ip="plays" data-v="' + v[0] + '"' + pr(v[0] ? p.plays > 0 : p.plays === 0) + ' title="' + (v[0] ? 'Moves without end while presenting (Pause with P)' : 'No animation, just the rest pose') + '">' + v[1] + '</button>'; }).join('') + '</span>' +
      '<span class="d"></span><button data-ip="play" class="play" title="Preview the animation here">' + svg('<path d="M5 3.5v9l7-4.5-7-4.5z" fill="currentColor"/>', 16) + 'Play</button>' + tail;
  }
  return tail;
}
/* Selecting a 3D object opens the 3D panel, where its view settings are (the author's choice,
   19 Nov 2026). Once per selection, so closing the panel is respected; not over the Theme panel.
   If the pointer is still down (the object may be dragged), it waits for the release, because
   the panel narrows the canvas and the slide would move under the pointer. */
let autoObj = null, ptrDown = false;
document.addEventListener('pointerdown', function(){ ptrDown = true; }, true);
['pointerup', 'pointercancel'].forEach(function(n){ document.addEventListener(n, function(){ ptrDown = false; }, true); });
function autoOpenObj(){
  const it = selItem();
  if (!it || it.type !== 'object3d' || ed.multi.length){ autoObj = null; return; }
  if (it.id === autoObj) return;
  autoObj = it.id;
  const id = it.id, go = function(){ if (view.mode === 'editor' && ed.sel === id && ed.fly !== 'obj' && ed.fly !== 'theme' && ed.fly !== 'labels' && ed.fly !== 'quiz'){ ed.fly = 'obj'; draw(); } };
  if (ed.fly === 'obj' || ed.fly === 'theme' || ed.fly === 'labels' || ed.fly === 'quiz') return;
  if (ptrDown) window.addEventListener('pointerup', go, { once: true }); else go();
}
function drawSelection(){
  autoOpenObj();
  if (ed.fly === 'motion' || ed.fly === 'obj' || ed.fly === 'labels'){ const key = ed.fly + ':' + ed.at + ':' + selectedIds().join(); if (key !== lastMoKey){ lastMoKey = key; const fi = $('ed-fly-in'), top = fi.scrollTop; drawFly(); fi.scrollTop = top; } }
  ['ed-sel', 'ed-tools', 'ed-fsel'].forEach(function(id){ const n = $(id); if (n) n.remove(); });
  document.querySelectorAll('#ed-canvas .ed-guide, #ed-canvas .ed-msel, #ed-canvas .ed-measure, #ed-canvas .ed-mtag').forEach(function(n){ n.remove(); });
  const g = geom(), c = $('ed-canvas');
  if (ed.multi.length){
    const ms = multiItems();
    if (ms.length > 1 && g){ const gr = !!selectedGroup(), B = drawMulti(ms, g, c, gr); drawGuides(g, c); placeTools(multiToolsHTML(ms.length, gr), gr ? 'Group' : 'Selection', B.x1, B.y1, B.h, g, c); return; }
    ed.sel = ms.length ? ms[0].id : null; ed.multi = [];
  }
  const it = selItem();
  if (!it || !g){ if (ed.sel && !it) ed.sel = null; if (g && ed.fsel) drawBlock(g, c); return; }
  ed.fsel = null;
  const s = document.createElement('div'); s.id = 'ed-sel'; if (itemEditing) s.classList.add('typing');
  s.style.cssText = 'left:' + (g.ox + it.x * g.k) + 'px;top:' + (g.oy + it.y * g.k) + 'px;width:' + (it.w * g.k) + 'px;height:' + (it.h * g.k) + 'px' + (it.rot ? ';transform:rotate(' + it.rot + 'deg)' : '');
  /* 3D objects are drawn upright by the 3D engine, so they have no rotate handle. */
  const canTurn = it.type !== 'object3d' && !it.locked;
  if (it.locked) s.classList.add('locked');
  /* A selected 3D object: the middle of its frame turns and tilts it (beginTurn); the band near
     the edge and the handles still move and resize it. */
  const turnZone = it.type === 'object3d' && !it.locked ? '<i class="ed-turnz" data-turn="1"></i>' : '';
  s.innerHTML = turnZone + (it.locked ? [] : ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']).map(function(h){ return '<span data-h="' + h + '" class="h-' + h + '"></span>'; }).join('') +
    (canTurn ? '<span data-h="rot" class="h-rot" title="Rotate (Shift: 15° steps). Double-click to straighten">' + svg('<path d="M12.5 8a4.5 4.5 0 1 1-1.3-3.2M12.5 2.8v2.6H9.9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>', 16) + '</span>' : '');
  c.appendChild(s);
  drawGuides(g, c);
  const v = visRect(it);
  placeTools(toolsHTML(it), ({ text: 'Text box', shape: 'Shape', image: 'Image' }[it.type] || '3D object'), v.x, v.y, v.h, g, c, canTurn ? 34 : 0);
}
function drawGuides(g, c){
  measures.forEach(function(m){
    const hz = m.y1 === m.y2, l = document.createElement('div'), t = document.createElement('span');
    l.className = 'ed-measure ' + (hz ? 'h' : 'v');
    l.style.cssText = 'left:' + (g.ox + m.x1 * g.k) + 'px;top:' + (g.oy + m.y1 * g.k) + 'px;' + (hz ? 'width:' + ((m.x2 - m.x1) * g.k) + 'px' : 'height:' + ((m.y2 - m.y1) * g.k) + 'px');
    t.className = 'ed-mtag'; t.textContent = Math.round(m.d);
    t.style.cssText = 'left:' + (g.ox + (m.x1 + m.x2) / 2 * g.k) + 'px;top:' + (g.oy + (m.y1 + m.y2) / 2 * g.k) + 'px';
    c.appendChild(l); c.appendChild(t);
  });
  guides.forEach(function(gd){
    const l = document.createElement('div'); l.className = 'ed-guide ' + gd.axis;
    l.style.cssText = gd.axis === 'x' ? 'left:' + (g.ox + gd.v * g.k) + 'px;top:' + g.oy + 'px;height:' + g.h + 'px' : 'top:' + (g.oy + gd.v * g.k) + 'px;left:' + g.ox + 'px;width:' + g.w + 'px';
    c.appendChild(l);
  });
}
/* The floating toolbar: above the selection, or below it if there is no room. */
function placeTools(html, label, x, y, h, g, c, below){
  const t = document.createElement('div'); t.id = 'ed-tools'; t.className = 'ed-tools'; t.setAttribute('role', 'toolbar'); t.setAttribute('aria-label', label);
  t.innerHTML = html; c.appendChild(t);
  const top = g.oy + y * g.k, bottom = top + h * g.k;
  /* Above the item, or below it if there is no room; always inside the visible part of the canvas. */
  const sl = c.scrollLeft, st = c.scrollTop;
  let ty = top - t.offsetHeight - 14; if (ty < st + 6) ty = Math.min(bottom + 14 + (below || 0), st + c.clientHeight - t.offsetHeight - 6);
  t.style.left = clamp(g.ox + x * g.k, sl + 6, Math.max(sl + 6, sl + c.clientWidth - t.offsetWidth - 6)) + 'px'; t.style.top = Math.max(st + 6, ty) + 'px';
}
/* While a box is dragged or resized, the arrows joined to it are drawn again in place. */
function redrawConns(){
  const items = ed.deck.slides[ed.at].items;
  items.forEach(function(it){
    if (it.type !== 'connector') return;
    const el = document.querySelector('#ed-canvas [data-item="' + it.id + '"]'); if (!el) return;
    const h = connectorHTML(it, items, it.anim); if (!h || el._cn === h) return;
    const t = document.createElement('div'); t.innerHTML = h; const n = t.firstElementChild; if (!n) return;
    n._cn = h; el.replaceWith(n);
  });
}
function placeItemEl(it){
  const el = document.querySelector('#ed-canvas [data-item="' + it.id + '"]'); if (!el) return;
  el.style.left = it.x + 'px'; el.style.top = it.y + 'px'; el.style.width = it.w + 'px'; el.style.height = it.h + 'px';
  el.style.transform = it.rot ? 'rotate(' + it.rot + 'deg)' : '';
}
/* Snap the moving edges of r to the slide edges, center, layout margins and the other items. */
function snapRect(r, mode, id, k){
  const th = SNAP_PX / k, xs = SNAP_X.slice(), ys = SNAP_Y.slice(), out = [], skip = Array.isArray(id) ? id : [id];
  ed.deck.slides[ed.at].items.forEach(function(o){ if (skip.indexOf(o.id) < 0){ const v = visRect(o); xs.push(v.x, v.x + v.w / 2, v.x + v.w); ys.push(v.y, v.y + v.h / 2, v.y + v.h); } });
  const best = function(cands, targets){
    let b = null;
    cands.forEach(function(cd){ targets.forEach(function(t){ const d = t - cd.v; if (Math.abs(d) <= th && (!b || Math.abs(d) < Math.abs(b.d))) b = { d: d, t: t, edge: cd.edge }; }); });
    return b;
  };
  if (mode === 'move'){
    const bx = best([{ v: r.x, edge: 'l' }, { v: r.x + r.w / 2, edge: 'c' }, { v: r.x + r.w, edge: 'r' }], xs);
    if (bx){ r.x += bx.d; out.push({ axis: 'x', v: bx.t }); }
    const by = best([{ v: r.y, edge: 't' }, { v: r.y + r.h / 2, edge: 'c' }, { v: r.y + r.h, edge: 'b' }], ys);
    if (by){ r.y += by.d; out.push({ axis: 'y', v: by.t }); }
  } else {
    if (mode.indexOf('e') >= 0){ const b = best([{ v: r.x + r.w }], xs); if (b){ r.w += b.d; out.push({ axis: 'x', v: b.t }); } }
    if (mode.indexOf('w') >= 0){ const b = best([{ v: r.x }], xs); if (b){ r.x += b.d; r.w -= b.d; out.push({ axis: 'x', v: b.t }); } }
    if (mode.indexOf('s') >= 0){ const b = best([{ v: r.y + r.h }], ys); if (b){ r.h += b.d; out.push({ axis: 'y', v: b.t }); } }
    if (mode.indexOf('n') >= 0){ const b = best([{ v: r.y }], ys); if (b){ r.y += b.d; r.h -= b.d; out.push({ axis: 'y', v: b.t }); } }
  }
  return out;
}
/* Move or resize one item.
   Move: Shift keeps it on a straight line; Alt drags out a copy and leaves the item in place.
   Resize: corners keep the proportions (text size grows with the box), Shift + corner stretches
   freely, side handles stretch one way. A rotated item resizes along its own turned sides.
   Ctrl turns snapping off. */
function beginDrag(e, id, mode){
  const it = findItem(ed.deck, id), g = geom(); if (!it || !g) return;
  e.preventDefault();
  if (it.locked){ lockedHint(e); return; }
  if (mode === 'rot'){ beginRotate(e, it); return; }
  const c = $('ed-canvas'), st = { x: e.clientX, y: e.clientY, ix: it.x, iy: it.y, iw: it.w, ih: it.h, size: it.type === 'text' ? it.props.size : 0 }, key = 'drag:' + id + ':' + Date.now();
  const line = it.type === 'shape' && it.props.kind === 'line', minH = line ? 2 : 20, minW = 20;
  const rot = it.rot || 0, cos = Math.cos(rot * RAD), sin = Math.sin(rot * RAD), corner = mode.length === 2, copy = mode === 'move' && e.altKey;
  let moved = false;
  try { c.setPointerCapture(e.pointerId); } catch(err) {}
  const move = function(ev){
    if (!moved && Math.hypot(ev.clientX - st.x, ev.clientY - st.y) < 3) return;
    if (!moved && copy){
      /* Alt + drag: the copy is made on the first real move, so an Alt + click alone changes nothing.
         Making it and dragging it are one undo step. */
      if (ed.deck.slides[ed.at].items.length >= 60){ ui.toast('A slide holds up to 60 items'); return; }
      const cp = copiesOf([it], 0, 0)[0];
      change(function(d){ const a = d.slides[ed.at].items; a.splice(a.findIndex(function(i){ return i.id === id; }) + 1, 0, cp); }, { merge: key });
      id = cp.id; ed.sel = id; ed.multi = [];
    }
    moved = true;
    const dx = (ev.clientX - st.x) / g.k, dy = (ev.clientY - st.y) / g.k;
    const r = { x: st.ix, y: st.iy, w: st.iw, h: st.ih };
    let size = st.size;
    if (mode === 'move'){
      const l = lockAxis(ev, dx, dy); r.x += l[0]; r.y += l[1];
      guides = []; measures = [];
      if (!noSnap(ev)){
        /* Snap the outline you see (turned, if the item is rotated). */
        const v = visRect({ x: r.x, y: r.y, w: r.w, h: r.h, rot: rot }), v0 = { x: v.x, y: v.y };
        guides = snapRect(v, 'move', id, g.k);
        if (ev.shiftKey){
          if (l[1] === 0){ v.y = v0.y; guides = guides.filter(function(gd){ return gd.axis === 'x'; }); }
          else { v.x = v0.x; guides = guides.filter(function(gd){ return gd.axis === 'y'; }); }
        }
        r.x += v.x - v0.x; r.y += v.y - v0.y;
      }
    } else {
      /* The pointer's move along the item's own sides (the same as dx, dy when not rotated). */
      const lx = dx * cos + dy * sin, ly = -dx * sin + dy * cos;
      if (mode.indexOf('e') >= 0) r.w = st.iw + lx;
      if (mode.indexOf('s') >= 0) r.h = st.ih + ly;
      if (mode.indexOf('w') >= 0){ r.x = st.ix + lx; r.w = st.iw - lx; }
      if (mode.indexOf('n') >= 0){ r.y = st.iy + ly; r.h = st.ih - ly; }
      guides = rot || noSnap(ev) ? [] : snapRect(r, mode, id, g.k);
      if (corner && !line && !ev.shiftKey){
        const s = Math.max(r.w / st.iw, r.h / st.ih, minW / st.iw, minH / st.ih);
        r.w = st.iw * s; r.h = st.ih * s;
        r.x = mode.indexOf('w') >= 0 ? st.ix + st.iw - r.w : st.ix;
        r.y = mode.indexOf('n') >= 0 ? st.iy + st.ih - r.h : st.iy;
        /* Keep only the guides an edge still sits on after keeping the proportions. */
        guides = guides.filter(function(gd){ const vs = gd.axis === 'x' ? [r.x, r.x + r.w] : [r.y, r.y + r.h]; return vs.some(function(v){ return Math.abs(v - gd.v) < .5; }); });
        if (size) size = clamp(Math.round(st.size * s), 12, 400);
      }
      if (r.w < minW){ if (mode.indexOf('w') >= 0) r.x = st.ix + st.iw - minW; r.w = minW; }
      if (r.h < minH){ if (mode.indexOf('n') >= 0) r.y = st.iy + st.ih - minH; r.h = minH; }
      if (rot){
        /* Keep the opposite side still: move the center by the change along the item's sides, turned back. */
        const ddx = r.x + r.w / 2 - (st.ix + st.iw / 2), ddy = r.y + r.h / 2 - (st.iy + st.ih / 2);
        const cx = st.ix + st.iw / 2 + ddx * cos - ddy * sin, cy = st.iy + st.ih / 2 + ddx * sin + ddy * cos;
        r.x = cx - r.w / 2; r.y = cy - r.h / 2;
      }
    }
    ['x', 'y', 'w', 'h'].forEach(function(p){ r[p] = Math.round(r[p]); });
    measures = mode === 'move' ? measureGaps(visRect({ x: r.x, y: r.y, w: r.w, h: r.h, rot: rot }), [id]) : [];
    change(function(d){ const t = findItem(d, id); Object.assign(t, r); if (size) t.props.size = size; }, { merge: key, quiet: true });
    if (size && size !== st.size) drawCanvas(); else { placeItemEl(findItem(ed.deck, id)); redrawConns(); drawSelection(); }
  };
  const up = function(){
    c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up);
    guides = []; measures = [];
    if (moved){ lastMerge = null; refreshThumb(ed.at); }
    drawSelection();
    if (!moved && mode === 'move' && !copy) secondPress(id);
  };
  c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
}
/* A double-click on an item opens its text, code or numbers. Counted here: the browser often reports
   no double-click, because the frame under the pointer is drawn again between the two presses. */
let lastPress = { id: '', t: 0 };
function secondPress(id){
  const now = performance.now(), twice = lastPress.id === id && now - lastPress.t < 500;
  lastPress = { id: id, t: twice ? 0 : now };
  const it = twice && ed.sel === id && findItem(ed.deck, id); if (!it) return;
  if (it.type === 'text') startItemEdit(id, false);
  else if (it.type === 'code') openCodeEditor(id);
  else if (it.type === 'chart') openChartEditor(id);
}
/* Drag to turn (Phase 4a, decided by the author on 24 Nov 2026): on a selected 3D object, a drag in
   the middle of its frame turns it (across: Turn, yaw) and tilts it (up and down: Tilt, pitch),
   within the slider ranges. Turn snaps to every 45 degrees and Tilt to level when within a few
   degrees (Ctrl: no snapping). The picture and the 3D panel sliders follow live; the whole drag
   is one undo step, even with pauses. A press without a real move changes nothing. */
function beginTurn(e, it){
  if (!it) return;
  e.preventDefault();
  const c = $('ed-canvas'), id = it.id, yaw0 = it.props.yaw || 0, pit0 = it.props.pitch || 0, x0 = e.clientX, y0 = e.clientY, key = 'turn:' + id + ':' + Date.now();
  let moved = false, raf = 0, cur = { yaw: yaw0, pitch: pit0 }, at = { x: x0, y: y0 };
  try { c.setPointerCapture(e.pointerId); } catch(err) {}
  c.classList.add('ed-turning');
  const paint = function(){
    drawCanvas();
    ['yaw', 'pitch'].forEach(function(k){
      const inp = $('ed-ov-' + k), out = $('ed-ov-' + k + '-v');
      if (inp) inp.value = cur[k]; if (out) out.textContent = ovText(k, cur[k]);
    });
    let tag = $('ed-angle'); if (!tag){ tag = document.createElement('div'); tag.id = 'ed-angle'; c.appendChild(tag); }
    const cr = c.getBoundingClientRect();
    tag.textContent = 'Turn ' + ovText('yaw', cur.yaw) + ' · Tilt ' + ovText('pitch', cur.pitch);
    tag.style.left = (at.x - cr.left + c.scrollLeft + 18) + 'px'; tag.style.top = (at.y - cr.top + c.scrollTop + 18) + 'px';
  };
  const move = function(ev){
    if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 3) return;
    moved = true; at = { x: ev.clientX, y: ev.clientY };
    let yaw = Math.round(yaw0 + (ev.clientX - x0) * .5), pit = clamp(Math.round(pit0 + (ev.clientY - y0) * .25), -40, 40);
    if (!noSnap(ev)){ const n = Math.round(yaw / 45) * 45; if (Math.abs(yaw - n) <= 3) yaw = n; if (Math.abs(pit) <= 2) pit = 0; }
    yaw = ((yaw % 360) + 540) % 360 - 180; if (yaw === -180) yaw = 180;
    if (yaw === cur.yaw && pit === cur.pitch) return;
    cur = { yaw: yaw, pitch: pit };
    /* Keep one undo step for the whole drag, even after a pause longer than the merge window. */
    if (lastMerge === key) lastMergeT = Date.now();
    change(function(d){
      const q = findItem(d, id).props;
      if (yaw) q.yaw = yaw; else delete q.yaw;
      if (pit) q.pitch = pit; else delete q.pitch;
    }, { merge: key, quiet: true });
    if (!raf) raf = requestAnimationFrame(function(){ raf = 0; paint(); });
  };
  const up = function(){
    c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up);
    if (raf){ cancelAnimationFrame(raf); raf = 0; }
    c.classList.remove('ed-turning');
    if (moved){ paint(); objViewDone(); }
    const tag = $('ed-angle'); if (tag) tag.remove();
  };
  c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
}
/* The rotate handle: turn the item around its center. It snaps to every 45 degrees when it comes
   within 3 degrees; with Shift it turns in 15 degree steps. The angle shows next to the pointer. */
function beginRotate(e, it){
  const c = $('ed-canvas'), el = document.querySelector('#ed-canvas [data-item="' + it.id + '"]'); if (!el) return;
  const b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
  const id = it.id, r0 = it.rot || 0, a0 = Math.atan2(e.clientY - cy, e.clientX - cx) / RAD, key = 'rot:' + id + ':' + Date.now();
  let moved = false;
  try { c.setPointerCapture(e.pointerId); } catch(err) {}
  const move = function(ev){
    moved = true;
    let a = r0 + Math.atan2(ev.clientY - cy, ev.clientX - cx) / RAD - a0;
    if (ev.shiftKey) a = Math.round(a / 15) * 15;
    else { const n = Math.round(a / 45) * 45; a = Math.abs(a - n) <= 3 ? n : Math.round(a); }
    a = ((a % 360) + 540) % 360 - 180; if (a === -180) a = 180;
    change(function(d){ findItem(d, id).rot = a; }, { merge: key, quiet: true });
    placeItemEl(findItem(ed.deck, id)); drawSelection();
    let tag = $('ed-angle'); if (!tag){ tag = document.createElement('div'); tag.id = 'ed-angle'; c.appendChild(tag); }
    const cr = c.getBoundingClientRect();
    tag.textContent = a + '°';
    tag.style.left = (ev.clientX - cr.left + c.scrollLeft + 18) + 'px'; tag.style.top = (ev.clientY - cr.top + c.scrollTop + 18) + 'px';
  };
  const up = function(){
    c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up);
    const tag = $('ed-angle'); if (tag) tag.remove();
    if (moved){ lastMerge = null; refreshThumb(ed.at); }
    drawSelection();
  };
  c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
}
/* Move or resize several items together. Moving snaps the selection's outer box; resizing from a
   corner scales everything in proportion around the opposite corner (text sizes too). */
function beginMultiDrag(e, mode, onClick){
  const g = geom(), list = multiItems(); if (!g || list.length < 2) return;
  if (list.some(function(i){ return i.locked; })){ if (onClick){ const done = function(){ removeEventListener('pointerup', done); onClick(); }; addEventListener('pointerup', done); } lockedHint(e); return; }
  e.preventDefault();
  const c = $('ed-canvas'), B = bboxOf(list), key = 'mdrag:' + Date.now(), copy = mode === 'move' && e.altKey;
  let ids = list.map(function(i){ return i.id; });
  const start = list.map(function(i){ return { id: i.id, x: i.x, y: i.y, w: i.w, h: i.h, size: i.type === 'text' ? i.props.size : null, line: i.type === 'shape' && i.props.kind === 'line' }; });
  const sx = e.clientX, sy = e.clientY; let moved = false;
  try { c.setPointerCapture(e.pointerId); } catch(err) {}
  const move = function(ev){
    if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 3) return;
    if (!moved && copy){
      /* Alt + drag: drag out copies (a group stays a group); the originals stay where they were. */
      if (ed.deck.slides[ed.at].items.length + list.length > 60){ ui.toast('A slide holds up to 60 items'); return; }
      const copies = copiesOf(list, 0, 0);
      change(function(d){ copies.forEach(function(cp){ d.slides[ed.at].items.push(cp); }); }, { merge: key });
      copies.forEach(function(cp, i){ start[i].id = cp.id; });
      ids = copies.map(function(cp){ return cp.id; }); ed.multi = ids.slice(); ed.sel = null;
    }
    moved = true;
    const dx = (ev.clientX - sx) / g.k, dy = (ev.clientY - sy) / g.k;
    if (mode === 'move'){
      const l = lockAxis(ev, dx, dy), r = { x: B.x1 + l[0], y: B.y1 + l[1], w: B.w, h: B.h };
      guides = noSnap(ev) ? [] : snapRect(r, 'move', ids, g.k);
      if (ev.shiftKey){
        if (l[1] === 0){ r.y = B.y1; guides = guides.filter(function(gd){ return gd.axis === 'x'; }); }
        else { r.x = B.x1; guides = guides.filter(function(gd){ return gd.axis === 'y'; }); }
      }
      const ox = Math.round(r.x - B.x1), oy = Math.round(r.y - B.y1);
      measures = measureGaps({ x: B.x1 + ox, y: B.y1 + oy, w: B.w, h: B.h }, ids);
      change(function(d){ start.forEach(function(s){ const t = findItem(d, s.id); t.x = s.x + ox; t.y = s.y + oy; }); }, { merge: key, quiet: true });
      multiItems().forEach(placeItemEl); redrawConns();
      drawSelection();
    } else {
      const ax = mode.indexOf('w') >= 0 ? B.x2 : B.x1, ay = mode.indexOf('n') >= 0 ? B.y2 : B.y1;
      const nw = mode.indexOf('w') >= 0 ? B.w - dx : B.w + dx, nh = mode.indexOf('n') >= 0 ? B.h - dy : B.h + dy;
      const s = Math.max(.05, Math.max(nw / B.w, nh / B.h));
      guides = []; measures = [];
      change(function(d){ start.forEach(function(o){
        const t = findItem(d, o.id);
        t.x = Math.round(ax + (o.x - ax) * s); t.y = Math.round(ay + (o.y - ay) * s);
        t.w = Math.max(8, Math.round(o.w * s)); t.h = Math.max(o.line ? 2 : 8, Math.round(o.h * s));
        if (o.size) t.props.size = clamp(Math.round(o.size * s), 12, 400);
      }); }, { merge: key, quiet: true });
      drawCanvas();
    }
  };
  const up = function(){
    c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up);
    guides = []; measures = [];
    if (moved){ lastMerge = null; refreshThumb(ed.at); }
    drawSelection();
    if (!moved && onClick) onClick();
  };
  c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
}
/* A selection box drawn by dragging on empty space. A plain click (no drag) keeps working as
   before, so clicking a template text still starts typing in it. */
let swallowClick = false;
function beginMarquee(e, additive){
  const g = geom(); if (!g) return;
  const c = $('ed-canvas'), cr = c.getBoundingClientRect();
  const px = function(ev){ return ev.clientX - cr.left + c.scrollLeft; }, py = function(ev){ return ev.clientY - cr.top + c.scrollTop; };
  const x0 = px(e), y0 = py(e), before = additive ? selectedIds() : [];
  let box = null;
  const move = function(ev){
    const x1 = px(ev), y1 = py(ev);
    if (!box){ if (Math.hypot(x1 - x0, y1 - y0) < 5) return; box = document.createElement('div'); box.id = 'ed-marquee'; c.appendChild(box); if (editing) editing.el.blur(); }
    const l = Math.min(x0, x1), t = Math.min(y0, y1), w = Math.abs(x1 - x0), h = Math.abs(y1 - y0);
    box.style.cssText = 'left:' + l + 'px;top:' + t + 'px;width:' + w + 'px;height:' + h + 'px';
    const r = { x1: (l - g.ox) / g.k, y1: (t - g.oy) / g.k, x2: (l + w - g.ox) / g.k, y2: (t + h - g.oy) / g.k };
    const hit = ed.deck.slides[ed.at].items.filter(function(i){ const v = visRect(i); return v.x < r.x2 && v.x + v.w > r.x1 && v.y < r.y2 && v.y + v.h > r.y1; }).map(function(i){ return i.id; });
    setSelection(before.concat(withGroups(hit)));
  };
  const up = function(){
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    if (box){ box.remove(); swallowClick = true; setTimeout(function(){ swallowClick = false; }, 0); }
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function multiAction(act){
  const list = multiItems(); if (list.length < 2) return;
  const ids = list.map(function(i){ return i.id; }), B = bboxOf(list);
  if (/^(del|al-|dist-)/.test(act) && lockedIn(ids)){ ui.toast(LOCKED); return; }
  if (act === 'motion'){ ed.fly = 'motion'; draw(); return; }
  if (act === 'group'){ groupSel(); return; }
  if (act === 'connect' && list.length === 2){
    if (list.some(function(i){ return i.type === 'connector'; })){ ui.toast('Select two boxes, not an arrow'); return; }
    const exists = ed.deck.slides[ed.at].items.some(function(i){ return i.type === 'connector' && ((i.props.from === ids[0] && i.props.to === ids[1]) || (i.props.from === ids[1] && i.props.to === ids[0])); });
    if (exists){ ui.toast('These two are already connected'); return; }
    const cn = normItem({ type: 'connector', x: 0, y: 0, w: 8, h: 8, props: { from: ids[0], to: ids[1], path: 'straight', arrows: 'end', width: 5, color: 'muted' } });
    change(function(d){ d.slides[ed.at].items.unshift(cn); });
    setSelection([cn.id]); ui.toast('Connected. The arrow follows when you move either box'); return;
  }
  if (act === 'ungroup'){ ungroupSel(); return; }
  if (act === 'del'){ ed.multi = []; change(function(d){ d.slides[ed.at].items = tidyGroups(d.slides[ed.at].items.filter(function(i){ return ids.indexOf(i.id) < 0; })); }); return; }
  if (act === 'dup'){
    const copies = copiesOf(list, 40, 40);
    if (ed.deck.slides[ed.at].items.length + copies.length > 60){ ui.toast('A slide holds up to 60 items'); return; }
    change(function(d){ copies.forEach(function(c){ d.slides[ed.at].items.push(c); }); });
    setSelection(copies.map(function(c){ return c.id; })); return;
  }
  change(function(d){
    /* Everything works on the outline you see, so rotated items line up by their visible edges. */
    const its = ids.map(function(id){ return findItem(d, id); });
    const vis = function(t){ const v = visRect(t); return { x1: v.x, y1: v.y, x2: v.x + v.w, y2: v.y + v.h, w: v.w, h: v.h }; };
    const shift = function(t, ddx, ddy){ t.x = Math.round(t.x + ddx); t.y = Math.round(t.y + ddy); };
    if (act === 'al-left') its.forEach(function(t){ shift(t, B.x1 - vis(t).x1, 0); });
    else if (act === 'al-hcenter') its.forEach(function(t){ const v = vis(t); shift(t, B.x1 + B.w / 2 - (v.x1 + v.x2) / 2, 0); });
    else if (act === 'al-right') its.forEach(function(t){ shift(t, B.x2 - vis(t).x2, 0); });
    else if (act === 'al-top') its.forEach(function(t){ shift(t, 0, B.y1 - vis(t).y1); });
    else if (act === 'al-vmiddle') its.forEach(function(t){ const v = vis(t); shift(t, 0, B.y1 + B.h / 2 - (v.y1 + v.y2) / 2); });
    else if (act === 'al-bottom') its.forEach(function(t){ shift(t, 0, B.y2 - vis(t).y2); });
    else if (act === 'dist-h' || act === 'dist-v'){
      const X = act === 'dist-h', lo = X ? 'x1' : 'y1', sz = X ? 'w' : 'h';
      const mid = function(t){ const v = vis(t); return v[lo] + v[sz] / 2; };
      const to = function(t, at){ const v = vis(t)[lo]; if (X) shift(t, at - v, 0); else shift(t, 0, at - v); };
      const sorted = its.slice().sort(function(a, b){ return mid(a) - mid(b); });
      const total = sorted.reduce(function(s, t){ return s + vis(t)[sz]; }, 0), span = X ? B.w : B.h, gap = (span - total) / (sorted.length - 1);
      if (gap >= 0){
        /* Equal gaps between the items' edges. */
        let at = X ? B.x1 : B.y1;
        sorted.forEach(function(t){ const s = vis(t)[sz]; to(t, at); at += s + gap; });
      } else {
        /* They overlap too much for equal gaps: space their centers evenly instead. */
        const n = sorted.length, c0 = mid(sorted[0]), c1 = mid(sorted[n - 1]);
        sorted.forEach(function(t, i){ to(t, c0 + (c1 - c0) * i / (n - 1) - vis(t)[sz] / 2); });
      }
    }
  });
}
function bindItems(){
  const c = $('ed-canvas');
  c.addEventListener('pointerdown', function(e){
    if (e.button !== 0) return;
    swallowClick = false;
    /* A point or the words of one of your own labels. */
    const lab = !painting && !e.shiftKey && !e.target.closest('#ed-tools') && ownAt(e.clientX, e.clientY);
    if (lab){ if (editing) editing.el.blur(); dragOwn(e, lab); return; }
    /* The floating toolbar can cover another item: Shift + click on it reaches the item below
       (and the toolbar button under the pointer does not fire). */
    if (e.target.closest('#ed-tools')){
      if (!(e.shiftKey && itemAt(e.clientX, e.clientY))) return;
      /* Only the click of this press is swallowed: the flag clears itself once the pointer is up,
         even if that click never arrives (the toolbar is redrawn under the pointer). */
      swallowClick = true;
      addEventListener('pointerup', function(){ setTimeout(function(){ swallowClick = false; }, 0); }, { once: true });
    }
    /* Copy style: the next click on an item gives it the copied look. */
    if (painting && !e.target.closest('#ed-tools')){
      const pid = itemAt(e.clientX, e.clientY);
      stopPainting();
      if (pid){ e.preventDefault(); if (editing) editing.el.blur(); pasteStyle([pid]); setSelection([pid]); return; }
    }
    const h = e.target.closest('#ed-sel [data-h]');
    if (h){ if (ed.multi.length) beginMultiDrag(e, h.dataset.h); else beginDrag(e, ed.sel, h.dataset.h); return; }
    /* Shift + click: add the item under the pointer to the selection, or take it out. */
    if (e.shiftKey){
      const id = itemAt(e.clientX, e.clientY);
      if (id){
        e.preventDefault();
        if (editing) editing.el.blur();
        /* A grouped item comes in or goes out with its whole group. */
        const ids = selectedIds(), grp = withGroups([id]);
        if (ids.indexOf(id) >= 0) setSelection(ids.filter(function(x){ return grp.indexOf(x) < 0; }));
        else setSelection(ids.concat(grp));
        return;
      }
      if (!e.target.closest('#ed-sel')){ beginMarquee(e, true); return; }
    }
    /* Inside a selected group, a click without dragging picks the one item under the pointer. */
    const pickOne = function(){ const one = selectedGroup() && itemAt(e.clientX, e.clientY); return one ? function(){ setSelection([one]); } : null; };
    /* A selected 3D object: the middle turns it (Alt + drag still drags out a copy). */
    if (!ed.multi.length && !e.altKey && e.target.closest('#ed-sel [data-turn]')){ beginTurn(e, selItem()); return; }
    if (e.target.closest('#ed-sel')){ if (ed.multi.length) beginMultiDrag(e, 'move', pickOne()); else beginDrag(e, ed.sel, 'move'); return; }
    const el = e.target.closest('.us [data-item]');
    if (el){
      if (itemEditing && itemEditing.id === el.dataset.item) return;
      if (editing) editing.el.blur();
      if (ed.multi.indexOf(el.dataset.item) >= 0){ beginMultiDrag(e, 'move', pickOne()); return; }
      const grp = withGroups([el.dataset.item]);
      if (grp.length > 1){ setSelection(grp); beginMultiDrag(e, 'move'); return; }
      setSelection([el.dataset.item]); beginDrag(e, ed.sel, 'move'); return;
    }
    /* A template text: a drag moves it, a click types in it (onClick). While typing in it, the mouse
       selects words as usual, and the round button under the frame moves it. */
    const fh = e.target.closest('#ed-fsel [data-fh]');
    if (fh && ed.fsel){ beginBlock(e, ed.fsel, fh.dataset.fh); return; }
    /* The text itself and a band around it (blockAt), so no one has to aim at a thin border. */
    const hit = blockAt(e.clientX, e.clientY);
    if (editing && editing.el.contains(e.target) && (!hit || hit.inside)) return;
    if (hit){ if (!hit.inside) e.preventDefault(); beginBlock(e, hit.key, 'move'); return; }
    if (ed.sel || ed.multi.length || ed.fsel){ ed.sel = null; ed.multi = []; ed.fsel = null; drawSelection(); }
    beginMarquee(e, false);
  });
  /* The move cursor says that a drag from here moves the text. */
  c.addEventListener('pointermove', function(e){
    if (e.buttons) return;
    const t = e.target, hit = !t.closest('#ed-tools,#ed-fsel span,#ed-sel,.us [data-item]') && blockAt(e.clientX, e.clientY);
    c.classList.toggle('ed-can-move', !!hit && !(hit.inside && editing && editing.el.contains(t)));
  });
  c.addEventListener('pointerleave', function(){ c.classList.remove('ed-can-move'); });
  c.addEventListener('contextmenu', function(e){
    /* While typing, the browser's own menu stays (spelling, paste as text). */
    if (e.target.closest('[contenteditable]:not([contenteditable="false"])')) return;
    e.preventDefault();
    if (e.target.closest('#ed-tools')) return;
    if (editing) editing.el.blur();
    stopPainting();
    const id = itemAt(e.clientX, e.clientY);
    /* On an item: it (or its group) becomes the selection, unless it is already part of it.
       Inside the selection frame (even between items) the selection stays. Elsewhere: none. */
    if (id){ if (selectedIds().indexOf(id) < 0) setSelection(withGroups([id])); }
    else if (!e.target.closest('#ed-sel')) setSelection([]);
    openMenu(e.clientX, e.clientY);
  });
  c.addEventListener('dblclick', function(e){
    /* The pointer is captured while an item is pressed, so the event names the canvas: ask what is under it. */
    const hit = document.elementFromPoint(e.clientX, e.clientY) || e.target;
    if (hit.closest('#ed-sel .h-rot')){ const it = selItem(); if (it && it.rot){ const id = it.id; change(function(d){ findItem(d, id).rot = 0; }); } }
  });
}
/* Where a new chart, code block or video goes (found by using the app: they landed on the title).
   On a slide whose layout has text (cover, title + points), the free space is the right half, like
   3D objects; on a statement or end slide (centered text), the band under the middle; a blank slide
   keeps the centered place. The item keeps its shape and is made smaller to fit; a code block's text
   gets smaller with it. */
function freeSpot(raw, s, off){
  const L = s && s.layout;
  if (!L || L === 'blank') return;
  const box = L === 'statement' || L === 'end' ? { x: 360, y: 640, w: 1200, h: 380 } : { x: 1010, y: 200, w: 820, h: 700 };
  const k = Math.min(1, box.w / raw.w, box.h / raw.h);
  raw.w = Math.round(raw.w * k); raw.h = Math.round(raw.h * k);
  raw.x = Math.round(Math.min(1880 - raw.w, box.x + (box.w - raw.w) / 2 + (off || 0))); raw.y = Math.round(Math.min(1040 - raw.h, box.y + (box.h - raw.h) / 2 + (off || 0)));
  if (raw.type === 'code') raw.props.size = Math.max(16, Math.round(raw.props.size * Math.max(k, .75)));
}
function addItem(kind, props){
  const fr = ed.deck.lang !== 'EN', n = ed.deck.slides[ed.at].items.length, off = (n % 6) * 40;
  const T = function(text, w, h, size, weight, color, font){ return { type: 'text', x: 560 + off, y: 440 + off, w: w, h: h, props: { text: text, size: size, weight: weight, color: color, align: 'left', font: font } }; };
  const S = function(k, w, h, fill, radius){ return { type: 'shape', x: (1920 - w) / 2 + off, y: (1080 - h) / 2 + off, w: w, h: h, props: { kind: k, fill: fill, radius: radius } }; };
  let raw = {
    title: T(fr ? 'Votre titre' : 'Your title', 800, 140, 110, 800, 'fg', 'display'),
    body: T(fr ? 'Votre texte' : 'Your text', 720, 110, 40, 400, 'muted', 'body'),
    label: T(fr ? 'ÉTIQUETTE' : 'LABEL', 600, 50, 26, 500, 'accent', 'mono'),
    rect: S('rect', 420, 260, 'surface', 0), rounded: S('rect', 420, 260, 'surface', 28),
    circle: S('circle', 300, 300, 'accent', 0), line: S('line', 520, 6, 'accent', 0),
    triangle: S('triangle', 320, 280, 'accent', 0), star: S('star', 300, 300, 'accent', 0), polygon: Object.assign(S('polygon', 300, 300, 'accent', 0), { props: { kind: 'polygon', fill: 'accent', radius: 0, sides: 6 } }),
    arrow: S('arrow', 420, 200, 'accent', 0), aline: Object.assign(S('line', 520, 6, 'accent', 0), { props: { kind: 'line', fill: 'accent', radius: 0, arrows: 'end' } }),
    dline: Object.assign(S('line', 520, 6, 'muted', 0), { props: { kind: 'line', fill: 'muted', radius: 0, dash: true } }),
    ring: Object.assign(S('circle', 300, 300, 'accent', 0), { props: { kind: 'circle', fill: 'accent', radius: 0, style: 'outline', stroke: 6 } }),
    arc: Object.assign(S('arc', 400, 200, 'accent', 0), { props: { kind: 'arc', fill: 'accent', radius: 0, stroke: 6 } }),
    code: { type: 'code', x: 160 + off, y: 300 + off, w: 1000, h: 420, props: { code: 'function hello(name) {\n  return "Hello, " + name;\n}\n\nhello("class");', lang: 'javascript', size: 32, lines: true, frame: 'window', hl: 0 } }
  }[kind];
  if (kind.indexOf('chart:') === 0){
    const ck = kind.slice(6), demo = fr ? [['Lundi', 12], ['Mardi', 19], ['Mercredi', 15], ['Jeudi', 24]] : [['Mon', 12], ['Tue', 19], ['Wed', 15], ['Thu', 24]];
    raw = { type: 'chart', x: 160 + off, y: 300 + off, w: ck === 'donut' ? 1100 : 1000, h: 560, props: { kind: ck, rows: demo.map(function(r){ return { l: r[0], v: r[1] }; }), unit: '', values: true, grid: ck === 'bar', color: 'accent' } };
  }
  if (kind.indexOf('icon:') === 0) raw = { type: 'icon', x: 860 + off, y: 440 + off, w: 200, h: 200, props: { name: kind.slice(5), color: 'accent' } };
  if (kind.indexOf('obj:') === 0){
    const oid = kind.slice(4); if (!OBJECT_BY_ID[oid]) return;
    /* New objects start on the right: text on the left, 3D on the right, clear of a theme's card. */
    raw = { type: 'object3d', x: 1240 - off, y: Math.round((1080 - 560) / 2) + off, w: 560, h: 560, props: Object.assign({ kind: oid, color: 'accent', plays: 3, speed: 1 }, props || {}) };
  }
  if (raw && (raw.type === 'code' || raw.type === 'chart')) freeSpot(raw, ed.deck.slides[ed.at], off);
  const it = normItem(raw); if (!it) return;
  if (ed.deck.slides[ed.at].items.length >= 60){ ui.toast('A slide holds up to 60 items'); return; }
  change(function(d){ d.slides[ed.at].items.push(it); });
  setSelection([it.id]);
  if (it.type === 'text') startItemEdit(it.id, true);
  if (it.type === 'code') openCodeEditor(it.id);
  if (it.type === 'chart') openChartEditor(it.id);
}
function itemAction(act, v){
  if (ed.fsel && !ed.sel){ blockAction(act, v); return; }
  const it = selItem(); if (!it) return;
  const id = it.id;
  if (act === 'del' && it.locked){ ui.toast(LOCKED); return; }
  if (act === 'icon3d'){ if (it.locked) ui.toast(LOCKED); else iconTo3D(id); return; }
  if (act === 'del'){ ed.sel = null; change(function(d){ const a = d.slides[ed.at].items; a.splice(a.findIndex(function(i){ return i.id === id; }), 1); tidyGroups(a); }); return; }
  if (act === 'cstyle'){ if (painting) stopPainting(); else if (copyStyle(it)) startPainting(); return; }
  if (act === 'motion'){ ed.fly = 'motion'; draw(); return; }
  if (act === 'labels'){ ed.fly = 'labels'; draw(); return; }
  if (act === 'replace'){ imgReplace = id; $(it.type === 'video' ? 'ed-vid-file' : 'ed-img-file').click(); return; }
  if (act === 'natural'){
    const m = assetMeta(it.props.asset); if (!m){ ui.toast('The image is not in this browser'); return; }
    change(function(d){ const t = findItem(d, id); t.h = Math.max(20, Math.round(t.w * m.h / m.w)); }); return;
  }
  if (act === 'dup'){
    const c = copiesOf([it], 40, 40)[0];
    change(function(d){ const a = d.slides[ed.at].items; a.splice(a.findIndex(function(i){ return i.id === id; }) + 1, 0, c); });
    setSelection([c.id]); return;
  }
  if (act === 'play'){ previewObject(it); return; }
  if (act === 'editcode'){ openCodeEditor(id); return; }
  if (act === 'editchart'){ openChartEditor(id); return; }
  if (act === 'front' || act === 'back'){ layer(act === 'front' ? 'fwd' : 'back'); return; }
  if (act === 'lock'){ toggleLock(); return; }
  change(function(d){
    const t = findItem(d, id), p = t.props;
    if (act === 'font' || act === 'color' || act === 'align' || act === 'fill' || act === 'fit') p[act] = v;
    else if (act === 'opacity') p.opacity = clamp(p.opacity + (v === '+' ? 10 : -10), 10, 100);
    else if (act === 'size'){ const step = p.size < 40 ? 2 : (p.size < 100 ? 4 : 10); p.size = clamp(p.size + (v === '+' ? step : -step), 12, 400); }
    else if (act === 'size-set'){ const n = Math.round(+v); if (isFinite(n)) p.size = clamp(n, 12, t.type === 'code' ? 80 : 400); }
    else if (act === 'csize') p.size = clamp(p.size + (v === '+' ? 2 : -2), 12, 80);
    else if (act === 'hl-set'){ const n = Math.round(+v); p.hl = isFinite(n) ? clamp(n, 0, 999) : 0; }
    else if (act === 'lines') p.lines = !p.lines;
    else if (act === 'ckind' && CHART_KINDS.some(function(k){ return k[0] === v; })) p.kind = v;
    else if (act === 'cvalues') p.values = !p.values;
    else if (act === 'vstart') p.start = v === 'open' ? 'open' : 'click';
    else if (act === 'cpath') p.path = v === 'elbow' ? 'elbow' : 'straight';
    else if (act === 'carrows') p.arrows = ['none', 'end', 'both'].indexOf(v) >= 0 ? v : 'end';
    else if (act === 'cflip'){ const f = p.from; p.from = p.to; p.to = f; }
    else if (act === 'cdash') p.dash = !p.dash;
    else if (act === 'cflow'){ if (p.flow) delete p.flow; else p.flow = true; }
    else if (act === 'cwidth') p.width = clamp(p.width + (v === '+' ? 1 : -1), 2, 20);
    else if (act === 'vloop') p.loop = !p.loop;
    else if (act === 'vsound') p.sound = !p.sound;
    else if (act === 'cgrid') p.grid = !p.grid;
    else if (act === 'csmooth'){ if (p.smooth) delete p.smooth; else p.smooth = true; }
    else if (act === 'frame') p.frame = v === 'plain' ? 'plain' : 'window';
    else if (act === 'clang' && LANGS.some(function(l){ return l[0] === v; })) p.lang = v;
    else if (act === 'weight') p.weight = p.weight >= 600 ? 400 : (p.font === 'display' ? 800 : 700);
    else if (act === 'radius') p.radius = clamp(p.radius + (v === '+' ? 8 : -8), 0, 400);
    else if (act === 'speed') p.speed = clamp(+v || 1, .1, 4);
    else if (act === 'plays') p.plays = clamp(Math.round(+v), 0, 99);
    /* The stop pose is a point in the old object's loop, so a new object starts at its own. */
    else if (act === 'okind' && OBJECT_BY_ID[v]){ if (p.kind !== v){ delete p.pose; delete p.parts; } p.kind = v; }
    else if (act === 'sstyle'){ if (v === 'outline'){ p.style = 'outline'; p.stroke = p.stroke || 6; } else { delete p.style; if (p.kind !== 'arc') delete p.stroke; delete p.dash; } }
    else if (act === 'sstroke') p.stroke = clamp((p.stroke || 6) + (v === '+' ? 2 : -2), 1, 40);
    else if (act === 'sdash') p.dash = !p.dash;
    else if (act === 'sarrows'){ if (v === 'none') delete p.arrows; else p.arrows = v; }
    else if (act === 'ssides') p.sides = clamp((p.sides || 6) + (v === '+' ? 1 : -1), 3, 12);
    else if (act === 'spoints') p.points = clamp((p.points || 5) + (v === '+' ? 1 : -1), 4, 12);
    else if (act === 'skind' && SHAPE_KINDS.some(function(k){ return k[0] === v; }) && v !== p.kind){
      if (v === 'line' && p.kind !== 'line'){
        wasBox[id] = { h: t.h, fill: p.fill }; t.y += Math.round(t.h / 2) - 3; t.h = 6; delete p.style; delete p.stroke;
        if (p.fill === 'surface') p.fill = 'muted';   /* a line in the surface color can hardly be seen */
      }
      else if (v !== 'line' && p.kind === 'line'){
        /* Back to a shape: the size it had before it was a line. */
        const b = wasBox[id], h = b && t.h === 6 ? b.h : Math.max(t.h, v === 'circle' ? t.w : 200);
        if (b && b.fill === 'surface' && p.fill === 'muted') p.fill = b.fill;
        t.y = Math.round(t.y + t.h / 2 - h / 2); t.h = h; delete wasBox[id]; delete p.arrows; if (!p.style) delete p.dash;
      }
      if (v === 'circle'){ const s = Math.round(clamp(Math.max(t.w, t.h), 40, 600)); t.w = s; t.h = s; }
      if (v === 'polygon' && !p.sides) p.sides = 6;
      if (v === 'star' && !p.points) p.points = 5;
      if (v === 'arc') p.stroke = p.stroke || 6;
      p.kind = v;
    }
    else if (act === 'kind'){
      if (v === 'line' && p.kind !== 'line'){ t.y += Math.round(t.h / 2) - 3; t.h = 6; }
      else if (v !== 'line' && p.kind === 'line'){ t.h = Math.max(t.h, v === 'circle' ? t.w : 200); }
      if (v === 'circle'){ const s = Math.round(clamp(Math.max(t.w, t.h), 40, 600)); t.w = s; t.h = s; }
      p.kind = v;
    }
  }, { merge: act === 'size' || act === 'csize' ? 'size:' + id : null });
}
/* Play: animate a 3D object live, right on top of its still picture, then go back to the still.
   The shared 3D canvas is lifted above the editor for the preview (it is transparent everywhere
   except the object's box, and never catches clicks), so the object can be watched in place,
   even while it is dragged. "Still" objects preview one play. */
const wasBox = {};
let playing = null, playT = 0;
function previewObject(it){
  stopPreview();
  const id = it.id, p = it.props, sel = '#ed-canvas [data-item="' + id + '"]';
  const el = document.querySelector(sel); if (!el) return;
  playing = id; el.classList.add('is-playing');
  const gl = $('gl'); gl.style.zIndex = 6; gl.style.opacity = 1;
  showObjects([{ key: 'ed:' + id, kind: p.kind, color: ed.deck.theme[p.color] || ed.deck.theme.accent, look: themeD3(ed.deck.theme), dark: themeIsDark(ed.deck.theme), plays: 1, speed: p.speed, view: objectView(p), parts: p.parts,
    labels: p.labels, onAnchors: p.labels ? function(pts){ placeTags(document.querySelector(sel), pts); } : null,
    onFrame: p.tags ? function(project){ floatTags(id, document.querySelector(sel), p, p.tags.map(project)); } : null,
    getRect: function(){ const e = document.querySelector(sel); return e && e.getBoundingClientRect(); } }]);
  playT = setInterval(function(){ if (!objectsMoving()) stopPreview(); }, 250);
}
function stopPreview(){
  if (!playing && !playT) return;
  clearInterval(playT); playT = 0; playing = null;
  hideObjects();
  const gl = $('gl'); gl.style.zIndex = ''; if (view.mode === 'editor') gl.style.opacity = 0;
  document.querySelectorAll('#ed-canvas .is-playing').forEach(function(n){ n.classList.remove('is-playing'); });
}

/* A chart's numbers: a window with one row per bar (label and number), up to 12, and the unit.
   Done (Enter or Ctrl+Enter) saves as one undo step; Cancel or Esc leaves the chart as it was. */
function openChartEditor(id){
  const it = findItem(ed.deck, id); if (!it || it.type !== 'chart') return;
  let box = $('ed-chart'); if (box) box.remove();
  const P = it.props, donut = P.kind === 'donut';
  /* The window's own copy; written back on Done. two: a second number column (bars and line). */
  const st = { rows: clone(P.rows), unit: P.unit, two: !!P.two && !donut, names: P.names ? P.names.slice() : ['', ''], hl: P.hl || 0, zero: P.zero !== false };
  box = document.createElement('div'); box.id = 'ed-chart'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Chart data');
  document.body.appendChild(box);
  const numOf = function(s){ const v = parseFloat(String(s).replace(',', '.').replace('−', '-')); return isFinite(v) ? v : 0; };
  const read = function(){
    st.rows = Array.prototype.map.call(box.querySelectorAll('.ed-chart-row'), function(r){
      const o = { l: r.querySelector('[data-cl]').value.slice(0, 40), v: numOf(r.querySelector('[data-cv]').value) };
      const v2 = r.querySelector('[data-cv2]'); if (v2) o.v2 = numOf(v2.value);
      return o;
    });
    const u = $('ed-chart-unit'); if (u) st.unit = u.value.slice(0, 8);
    const n1 = $('ed-chart-n1'), n2 = $('ed-chart-n2'); if (n1) st.names = [n1.value.slice(0, 24), n2.value.slice(0, 24)];
    const h = $('ed-chart-hl'); if (h) st.hl = +h.value || 0;
    const z = $('ed-chart-zero'); if (z) st.zero = z.checked;
  };
  const paint = function(focusLast){
    box.innerHTML = '<div class="ed-chart-in"><b>Chart data</b>' +
      (st.two ? '<div class="ed-chart-names"><span></span><input id="ed-chart-n1" maxlength="24" placeholder="Series 1 name" value="' + esc(st.names[0]) + '" aria-label="Name of series 1"><input id="ed-chart-n2" maxlength="24" placeholder="Series 2 name" value="' + esc(st.names[1]) + '" aria-label="Name of series 2"><span></span></div>' : '') +
      '<div class="ed-chart-rows' + (st.two ? ' two' : '') + '">' + st.rows.map(function(r, i){
        return '<div class="ed-chart-row"><span>' + (i + 1) + '</span><input data-cl maxlength="40" value="' + esc(r.l) + '" aria-label="Label ' + (i + 1) + '" placeholder="Label"><input data-cv inputmode="decimal" value="' + esc(String(r.v)) + '" aria-label="Number ' + (i + 1) + '">' +
          (st.two ? '<input data-cv2 inputmode="decimal" value="' + esc(String(r.v2 || 0)) + '" aria-label="Second number ' + (i + 1) + '">' : '') +
          '<button type="button" data-cdel="' + i + '" title="Remove this row" aria-label="Remove row ' + (i + 1) + '"' + (st.rows.length < 2 ? ' disabled' : '') + '>×</button></div>';
      }).join('') + '</div>' +
      '<div class="ed-chart-opts"><button class="btn btn-ghost sm" type="button" data-cadd' + (st.rows.length >= 12 ? ' disabled' : '') + '>Add a row</button><span class="grow"></span><label for="ed-chart-unit">Unit after the numbers</label><input id="ed-chart-unit" maxlength="8" placeholder="%, h, $" value="' + esc(st.unit) + '"></div>' +
      (donut ? '' : '<div class="ed-chart-opts">' +
        '<label class="ed-chart-check"><input type="checkbox" id="ed-chart-two"' + (st.two ? ' checked' : '') + '> A second series</label>' +
        '<label class="ed-chart-check"><input type="checkbox" id="ed-chart-zero"' + (st.zero ? ' checked' : '') + '> Axis starts at 0</label>' +
        '<label for="ed-chart-hl">Highlight</label><select id="ed-chart-hl"><option value="0">None</option>' + st.rows.map(function(r, i){ return '<option value="' + (i + 1) + '"' + (st.hl === i + 1 ? ' selected' : '') + '>' + esc(r.l || ('Row ' + (i + 1))) + '</option>'; }).join('') + '</select></div>') +
      '<div class="ed-chart-foot"><span>Up to 12 rows · Enter saves · Esc cancels</span><span class="grow"></span><button class="btn btn-ghost sm" type="button" data-chart="cancel">Cancel</button><button class="btn btn-primary sm" type="button" data-chart="done">Done</button></div></div>';
    const ins = box.querySelectorAll('[data-cl]'); if (ins.length) (focusLast ? ins[ins.length - 1] : ins[0]).focus();
  };
  const close = function(save){
    if (save){
      read();
      const rs = st.rows.slice(0, 12), two = st.two, names = st.names.slice(), unit = st.unit, hl = st.hl <= rs.length ? st.hl : 0, zero = st.zero;
      change(function(d){
        const t = findItem(d, id); if (!t) return;
        t.props.rows = rs.length ? rs.map(function(r){ const o = { l: r.l, v: r.v }; if (two) o.v2 = r.v2 || 0; return o; }) : [{ l: '', v: 0 }];
        t.props.unit = unit;
        if (two){ t.props.two = true; t.props.names = names; } else { delete t.props.two; delete t.props.names; }
        if (hl) t.props.hl = hl; else delete t.props.hl;
        if (zero) delete t.props.zero; else t.props.zero = false;
      });
    }
    box.remove();
  };
  box.addEventListener('keydown', function(e){
    e.stopPropagation();
    if (e.key === 'Escape'){ e.preventDefault(); close(false); }
    else if (e.key === 'Enter' && !(e.target.closest && e.target.closest('button,select'))){ e.preventDefault(); close(true); }
  });
  box.addEventListener('change', function(e){ if (e.target.id === 'ed-chart-two'){ read(); st.two = e.target.checked; paint(false); } });
  box.addEventListener('click', function(e){
    const b = e.target.closest('[data-chart],[data-cadd],[data-cdel]');
    if (!b){ if (e.target === box) close(false); return; }
    if (b.hasAttribute('data-chart')){ close(b.dataset.chart === 'done'); return; }
    read();
    if (b.hasAttribute('data-cadd') && st.rows.length < 12){ st.rows.push({ l: '', v: 0, v2: 0 }); paint(true); }
    else if (b.hasAttribute('data-cdel') && st.rows.length > 1){ st.rows.splice(+b.dataset.cdel, 1); if (st.hl > st.rows.length) st.hl = 0; paint(false); }
  });
  paint(false);
}

/* Changing a code block's code: a window with a big text area (monospace, Tab adds spaces).
   Done (or Ctrl+Enter) saves it as one undo step; Cancel or Esc leaves it as it was. */
function openCodeEditor(id){
  const it = findItem(ed.deck, id); if (!it || it.type !== 'code') return;
  let box = $('ed-code'); if (box) box.remove();
  box = document.createElement('div'); box.id = 'ed-code'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Edit code');
  box.innerHTML = '<div class="ed-code-in"><div class="ed-code-top"><b>Edit code</b><select id="ed-code-lang" aria-label="Language">' + LANGS.map(function(l){ return '<option value="' + l[0] + '"' + (l[0] === it.props.lang ? ' selected' : '') + '>' + esc(l[1]) + '</option>'; }).join('') + '</select><span class="grow"></span><span class="ed-code-n" id="ed-code-n"></span></div>' +
    '<textarea id="ed-code-text" spellcheck="false" autocomplete="off" aria-label="Code"></textarea>' +
    '<div class="ed-code-foot"><span>Tab adds 2 spaces · Ctrl+Enter saves · Esc cancels</span><span class="grow"></span><button class="btn btn-ghost sm" type="button" data-code="cancel">Cancel</button><button class="btn btn-primary sm" type="button" data-code="done">Done</button></div></div>';
  document.body.appendChild(box);
  const ta = $('ed-code-text'), count = function(){ $('ed-code-n').textContent = ta.value.length + ' / 6000'; };
  ta.value = it.props.code; count();
  const close = function(save){
    if (save){ const code = ta.value.slice(0, 6000), lang = $('ed-code-lang').value; change(function(d){ const t = findItem(d, id); if (t){ t.props.code = code; if (LANGS.some(function(l){ return l[0] === lang; })) t.props.lang = lang; } }); }
    box.remove();
  };
  ta.addEventListener('input', count);
  box.addEventListener('keydown', function(e){
    e.stopPropagation();
    if (e.key === 'Escape'){ e.preventDefault(); close(false); }
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); close(true); }
    else if (e.key === 'Tab' && e.target === ta && !e.shiftKey){ e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); count(); }
  });
  box.addEventListener('click', function(e){ const b = e.target.closest('[data-code]'); if (b) close(b.dataset.code === 'done'); else if (e.target === box) close(false); });
  ta.focus();
}

/* Typing in a text box: same in-place editing as template text. An emptied box is removed. */
function startItemEdit(id, selectAll){
  stopMotionPreview();
  const el = document.querySelector('#ed-canvas [data-item="' + id + '"]'); if (!el) return;
  if (editing) editing.el.blur();
  itemEditing = { id: id, el: el, at: ed.at };
  el.setAttribute('contenteditable', PLAIN ? 'plaintext-only' : 'true'); el.setAttribute('spellcheck', 'true'); el.classList.add('is-editing');
  const s = $('ed-sel'); if (s) s.classList.add('typing');
  el.addEventListener('input', onItemInput); el.addEventListener('keydown', onItemKey); el.addEventListener('blur', endItemEdit); el.addEventListener('paste', onFieldPaste);
  el.focus();
  if (selectAll){ const r = document.createRange(); r.selectNodeContents(el); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(r); }
  else caretTo(el, true);
}
function onItemInput(){
  const id = itemEditing.id, at = itemEditing.at, v = fitText(itemEditing.el, 2000);
  change(function(d){ const t = d.slides[at].items.find(function(i){ return i.id === id; }); if (t) t.props.text = v; }, { merge: 'it:' + id, quiet: true });
  refreshThumb(at);
}
function onItemKey(e){ if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); itemEditing.el.blur(); } }
function endItemEdit(){
  if (!itemEditing) return;
  const ie = itemEditing, el = ie.el;
  el.removeEventListener('input', onItemInput); el.removeEventListener('keydown', onItemKey);
  el.removeEventListener('blur', endItemEdit); el.removeEventListener('paste', onFieldPaste);
  el.removeAttribute('contenteditable'); el.classList.remove('is-editing');
  itemEditing = null; lastMerge = null;
  const s = $('ed-sel'); if (s) s.classList.remove('typing');
  const t = ed.deck.slides[ie.at] && ed.deck.slides[ie.at].items.find(function(i){ return i.id === ie.id; });
  if (t && !t.props.text.trim()){
    if (ed.sel === ie.id) ed.sel = null;
    change(function(d){ const a = d.slides[ie.at].items; a.splice(a.findIndex(function(i){ return i.id === ie.id; }), 1); tidyGroups(a); });
  }
}

/* ---------- moving and styling the template texts (1.5.2) ----------
   ed.fsel is the selected block of the layout: eyebrow, title, subtitle, points or rule (the thin
   line of the cover). It stays part of the layout; slide.fmt[layout][block] only holds what you
   changed (store.js, normFmt), and "Default" removes it. Drag to move (same snapping as items: Ctrl
   turns it off, Shift keeps a straight line), side handles for the width, the corner for the text size. */
const BLOCK_NAME = { eyebrow: 'Small line', title: 'Title', subtitle: 'Subtitle', points: 'Points', rule: 'Accent line' };
function blockEl(key){ return document.querySelector('#ed-canvas .us [data-fb="' + key + '"]'); }
function blockFmt(key){ const s = ed.deck.slides[ed.at], L = s.fmt && s.fmt[s.layout]; return (L && L[key]) || {}; }
/* The block's box on the slide. A title's own box is as wide as the layout allows; the frame and the
   snapping use the width of the words, so a short title can really be centered. */
function blockRect(el, g){
  const r = el.getBoundingClientRect(), b = document.querySelector('#ed-canvas .u-box').getBoundingClientRect(), key = el.dataset.fb;
  let l = r.left, w = r.width;
  if (key !== 'points' && key !== 'rule' && !blockFmt(key).w && el.firstChild && !el.classList.contains('u-ph')){
    const q = document.createRange(); q.selectNodeContents(el); const t = q.getBoundingClientRect();
    if (t.width > 4){ l = Math.max(r.left, t.left); w = Math.min(r.right, t.right) - l; }
  }
  return { x: (l - b.left) / g.k, y: (r.top - b.top) / g.k, w: w / g.k, h: r.height / g.k };
}
/* Change some values of a block; a value of null goes back to the theme's. */
function setBlock(key, part, opt){
  change(function(d){
    const s = d.slides[ed.at], all = s.fmt || {}, L = all[s.layout] || {}, f = Object.assign({}, L[key], part);
    Object.keys(f).forEach(function(k){ if (f[k] === null || f[k] === false || ((k === 'x' || k === 'y') && !f[k])) delete f[k]; });
    if (typeof f.x === 'number') f.x = clamp(Math.round(f.x), -1920, 1920);
    if (typeof f.y === 'number') f.y = clamp(Math.round(f.y), -1080, 1080);
    if (Object.keys(f).length) L[key] = f; else delete L[key];
    if (Object.keys(L).length) all[s.layout] = L; else delete all[s.layout];
    if (Object.keys(all).length) s.fmt = all; else delete s.fmt;
  }, opt);
}
/* What the block looks like now: your values, or the ones the theme gives it. */
function blockLook(key){
  const f = blockFmt(key), el = blockEl(key), t = el && key === 'points' ? el.querySelector('.u-pt') || el : el, cs = t ? getComputedStyle(t) : null;
  const al = cs ? cs.textAlign : 'left';
  return { size: f.size || (cs ? Math.round(parseFloat(cs.fontSize)) : 40), weight: f.weight || (cs ? +cs.fontWeight || 400 : 400), align: f.align || (al === 'center' || al === 'right' ? al : 'left'),
    font: f.font || (key === 'title' ? 'display' : (key === 'eyebrow' ? 'mono' : 'body')), color: f.color || { eyebrow: 'accent', title: 'fg', subtitle: 'muted', points: 'muted', rule: 'accent' }[key] };
}
function blockTools(key){
  const p = blockLook(key), changed = Object.keys(blockFmt(key)).length, pr = function(c){ return ' aria-pressed="' + !!c + '"'; };
  const colors = ['fg', 'muted', 'accent'].map(function(r){ return '<button data-ip="color" data-v="' + r + '" title="' + { fg: 'Text', muted: 'Secondary text', accent: 'Accent' }[r] + ' color"' + pr(p.color === r) + '>' + dot(r) + '</button>'; }).join('');
  const tail = '<span class="d"></span><button data-ip="reset" title="Back to the place and look of the layout"' + (changed ? '' : ' disabled') + '>Default</button><button data-ip="del" title="' + (key === 'rule' ? 'Hide this line' : 'Delete this text') + ' (Del)">' + svg(ICON.del, 16) + '</button>';
  if (key === 'rule') return colors + tail;
  const al = function(v, title, d){ return '<button data-ip="align" data-v="' + v + '" title="' + title + '"' + pr(p.align === v) + '>' + svg('<path d="' + d + '" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>', 16) + '</button>'; };
  return '<span class="seg"><button data-ip="font" data-v="display"' + pr(p.font === 'display') + '>Display</button><button data-ip="font" data-v="body"' + pr(p.font === 'body') + '>Body</button><button data-ip="font" data-v="mono"' + pr(p.font === 'mono') + '>Mono</button></span>' +
    '<span class="d"></span><span class="num"><button data-ip="size" data-v="-" title="Smaller">−</button><input type="number" data-ipn="size" min="12" max="400" value="' + p.size + '" aria-label="Text size"><button data-ip="size" data-v="+" title="Larger">+</button></span>' +
    '<button data-ip="weight" title="Bold"' + pr(p.weight >= 600) + '><b>B</b></button><span class="d"></span>' + colors + '<span class="d"></span>' +
    al('left', 'Align left', 'M3 4h10M3 8h6M3 12h8') + al('center', 'Center', 'M3 4h10M5 8h6M4 12h8') + al('right', 'Align right', 'M3 4h10M7 8h6M5 12h8') + tail;
}
function groupRect(g){
  let y1 = Infinity, y2 = -Infinity;
  document.querySelectorAll('#ed-canvas .us [data-fb]').forEach(function(el){ const r = blockRect(el, g); y1 = Math.min(y1, r.y); y2 = Math.max(y2, r.y + r.h); });
  return { y1: y1, y2: y2 };
}
/* The template text under the pointer, or within GRAB screen px of it. Inside one beats near one;
   between equals, the selected one wins. */
const GRAB = 14;
function blockAt(x, y){
  const g = geom(), box = document.querySelector('#ed-canvas .u-box'); if (!g || !box) return null;
  const b = box.getBoundingClientRect(); let best = null;
  box.querySelectorAll('.us [data-fb]').forEach(function(el){
    const r = blockRect(el, g), l = b.left + r.x * g.k, t = b.top + r.y * g.k, key = el.dataset.fb;
    const d = Math.hypot(Math.max(l - x, 0, x - l - r.w * g.k), Math.max(t - y, 0, y - t - r.h * g.k));
    if (d <= GRAB && (!best || d < best.d || (d === best.d && key === ed.fsel))) best = { key: key, d: d, inside: d === 0 };
  });
  return best;
}
function drawBlock(g, c){
  const key = ed.fsel, el = blockEl(key); if (!el){ ed.fsel = null; return; }
  const r = blockRect(el, g), pad = key === 'rule' ? 10 : 6, s = document.createElement('div'); s.id = 'ed-fsel';
  s.style.cssText = 'left:' + (g.ox + r.x * g.k - pad) + 'px;top:' + (g.oy + r.y * g.k - pad) + 'px;width:' + (r.w * g.k + pad * 2) + 'px;height:' + (r.h * g.k + pad * 2) + 'px';
  s.innerHTML = (key === 'rule' ? '' : '<span class="h-w" data-fh="w" title="Width"></span><span class="h-e" data-fh="e" title="Width"></span><span class="h-se" data-fh="se" title="Text size"></span>') +
    '<span class="h-move" data-fh="move" title="Move (or drag the text). Ctrl: no snapping">' + svg('<path d="M8 2v12M2 8h12M8 2L6.3 3.7M8 2l1.7 1.7M8 14l-1.7-1.7M8 14l1.7-1.7M2 8l1.7-1.7M2 8l1.7 1.7M14 8l-1.7-1.7M14 8l-1.7 1.7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>', 16) + '</span>';
  c.appendChild(s); drawGuides(g, c);
  /* The texts of a layout are stacked, so the toolbar goes above all of them (or below all of them):
     over the selected one only, it would cover the text above it. */
  const all = groupRect(g);
  placeTools(blockTools(key), BLOCK_NAME[key], r.x, all.y1 - pad / g.k, all.y2 - all.y1 + pad * 2 / g.k, g, c, 34);
}
function beginBlock(e, key, mode){
  const g = geom(), el = blockEl(key), c = $('ed-canvas'); if (!g || !el) return;
  const f0 = Object.assign({}, blockFmt(key)), r0 = blockRect(el, g), size0 = blockLook(key).size, sx = e.clientX, sy = e.clientY, mk = 'fdrag:' + key + ':' + Date.now();
  const mid = getComputedStyle(el.parentNode).alignItems === 'center';
  let moved = false;
  if (e.target.closest('#ed-fsel')) e.preventDefault();
  const move = function(ev){
    if (!moved){
      if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
      moved = true; if (editing) editing.el.blur();
      ed.sel = null; ed.multi = []; ed.fsel = key; getSelection().removeAllRanges(); document.body.classList.add('ed-noselect');
      try { c.setPointerCapture(e.pointerId); } catch(err) {}
    }
    const dx = (ev.clientX - sx) / g.k, dy = (ev.clientY - sy) / g.k, part = {};
    if (mode === 'move'){
      const l = lockAxis(ev, dx, dy), r = { x: r0.x + l[0], y: r0.y + l[1], w: r0.w, h: r0.h }; guides = [];
      if (!noSnap(ev)){
        const v = { x: r.x, y: r.y }; guides = snapRect(r, 'move', [], g.k);
        if (ev.shiftKey){ if (l[1] === 0){ r.y = v.y; guides = guides.filter(function(q){ return q.axis === 'x'; }); } else { r.x = v.x; guides = guides.filter(function(q){ return q.axis === 'y'; }); } }
      }
      /* A corner of the text always stays on the slide, so it can be taken back. */
      r.x = clamp(r.x, 60 - r.w, 1860); r.y = clamp(r.y, 40 - r.h, 1040);
      part.x = (f0.x || 0) + r.x - r0.x; part.y = (f0.y || 0) + r.y - r0.y;
    } else if (mode === 'se'){
      part.size = clamp(Math.round(size0 * Math.max(.1, (r0.h + dy) / r0.h, (r0.w + dx) / r0.w)), 12, 400);
      if (dx < 0 || dy < 0) part.size = clamp(Math.round(size0 * Math.max(.1, Math.min((r0.h + Math.min(dy, 0)) / r0.h, (r0.w + Math.min(dx, 0)) / r0.w))), 12, 400);
    } else {
      /* Centered layouts grow on both sides; the others from the side you hold. */
      const d = mode === 'e' ? dx : -dx, w = clamp(r0.w + 4 + d * (mid ? 2 : 1), 80, 1920);
      part.w = Math.round(w); if (mode === 'w' && !mid) part.x = (f0.x || 0) - (w - r0.w);
    }
    setBlock(key, part, { merge: mk, quiet: true });
    const n = blockEl(key); if (n) n.style.cssText = fmtStyle(blockFmt(key), key);
    drawSelection();
  };
  const up = function(){
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    guides = []; document.body.classList.remove('ed-noselect');
    if (moved){ lastMerge = null; swallowClick = true; setTimeout(function(){ swallowClick = false; }, 0); refreshThumb(ed.at); drawSelection(); }
    else if (key === 'rule' || mode !== 'move' || e.target.closest('#ed-fsel') || !el.contains(e.target)){
      if (editing && !el.contains(editing.el)) editing.el.blur();
      ed.sel = null; ed.multi = []; ed.fsel = key; drawSelection();
    }
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function blockAction(act, v){
  const key = ed.fsel, p = blockLook(key);
  if (act === 'reset'){ change(function(d){ const s = d.slides[ed.at], L = s.fmt && s.fmt[s.layout]; if (!L) return; delete L[key]; if (!Object.keys(L).length) delete s.fmt[s.layout]; if (!Object.keys(s.fmt).length) delete s.fmt; }); return; }
  if (act === 'del'){
    ed.fsel = null;
    if (key === 'rule') setBlock('rule', { off: true });
    else change(function(d){ const ct = d.slides[ed.at].content; if (key === 'points') ct.points = []; else ct[key] = ''; });
    ui.toast('Removed. Ctrl + Z brings it back'); return;
  }
  if (act === 'font' || act === 'align' || act === 'color'){
    const q = {}, f = blockFmt(key); q[act] = v;
    /* Centering or right-aligning needs a width: the whole text area of the slide, so the words go to
       its middle or its right side. */
    if (act === 'align' && !f.w && key !== 'points' && getComputedStyle(blockEl(key).parentNode).alignItems !== 'center' && v !== 'left') q.w = f.x ? Math.round(blockEl(key).offsetWidth) : 1640;
    if (act === 'align' && v === 'left' && f.w === 1640) q.w = null;
    setBlock(key, q);
  }
  else if (act === 'weight') setBlock(key, { weight: p.weight >= 600 ? 400 : (p.font === 'display' ? 800 : 700) });
  else if (act === 'size'){ const st = p.size < 40 ? 2 : (p.size < 100 ? 4 : 10); setBlock(key, { size: clamp(p.size + (v === '+' ? st : -st), 12, 400) }, { merge: 'fsize:' + key }); }
  else if (act === 'size-set'){ const n = Math.round(+v); if (isFinite(n) && n) setBlock(key, { size: clamp(n, 12, 400) }); }
}

/* ---------- events ---------- */
function onClick(e){
  const t = e.target;
  const sa = t.closest('[data-sa]');
  if (sa){ e.stopPropagation(); const i = +sa.closest('[data-go]').dataset.go; if (sa.dataset.sa === 'dup') dupSlide(i); else delSlide(i); return; }
  if (swallowClick && t.closest('#ed-canvas')){ swallowClick = false; return; }
  const fe = t.closest('#ed-canvas [data-f]'); if (fe){ startEdit(fe, e.clientX, e.clientY); return; }
  const g = t.closest('[data-go]'); if (g){ go(+g.dataset.go); return; }
  if (swallowClick && t.closest('#ed-canvas')){ swallowClick = false; return; }
  const ip = t.closest('#ed-tools [data-ip]'); if (ip){ if (ed.multi.length) multiAction(ip.dataset.ip); else itemAction(ip.dataset.ip, ip.dataset.v); return; }
  const qp = t.closest('[data-qp]'); if (qp){ quizPanelClick(qp, quizApi); return; }
  const qs = t.closest('[data-qs]'); if (qs){ ed.fly = 'quiz'; go(+qs.dataset.qs); return; }
  const own = t.closest('[data-own]'); if (own){ ownAction(own); return; }
  const icChip = t.closest('[data-icg]'); if (icChip){ icG = +icChip.dataset.icg; icQ = ''; const f = $('ed-icon-q'); if (f) f.value = ''; paintIcons(); return; }
  const ad = t.closest('[data-add]'); if (ad){ addItem(ad.dataset.add); return; }
  const ia = t.closest('[data-img]'); if (ia){ imgReplace = null; $('ed-img-file').click(); return; }
  const va = t.closest('[data-vid]'); if (va){ imgReplace = null; $('ed-vid-file').click(); return; }
  const ig = t.closest('[data-img-add]'); if (ig){ const m = assetMeta(ig.dataset.imgAdd); if (m) placeImages([{ id: ig.dataset.imgAdd, w: m.w, h: m.h }], null); return; }
  const mk = t.closest('[data-mk]'); if (mk){ setMotion(mk.dataset.mk, mk.dataset.v); return; }
  const ov = t.closest('[data-ovs],[data-ovr]'); if (ov){ objViewAction(ov); return; }
  const opt = t.closest('[data-opt]'); if (opt){ setObjPart(opt.dataset.opt, opt.dataset.v, false); return; }
  const pst = t.closest('[data-ps],[data-pa],[data-pd],[data-psok],[data-psno],[data-pexp]'); if (pst){ presetAction(pst); return; }
  const mo = t.closest('[data-mo]'); if (mo){ motionAction(mo.dataset.mo); return; }
  const tf = t.closest('[data-tf]'); if (tf){ ed.themeFilter = tf.dataset.tf; drawFly(); $('ed-fly-in').scrollTop = 0; return; }
  const pr = t.closest('[data-preset]');
  if (pr){
    const k = pr.dataset.preset, p = THEMES[k];
    change(function(d){ d.theme = { preset: k, fontDisplay: p.fontDisplay, fontBody: p.fontBody, bg: p.bg, surface: p.surface, fg: p.fg, muted: p.muted, accent: p.accent }; });
    return;
  }
  const sw = t.closest('button[data-color]'); if (sw){ setThemeColor(sw.dataset.role, sw.dataset.color, false); lastMerge = null; return; }
  const l = t.closest('[data-lay]');
  if (l){ const id = l.dataset.lay; if (ed.deck.slides[ed.at].layout !== id) change(function(d){ d.slides[ed.at].layout = id; }); return; }
  const f = t.closest('[data-fly]'); if (f){ ed.fly = ed.fly === f.dataset.fly ? null : f.dataset.fly; draw(); return; }
  const a = t.closest('[data-ed]'); if (!a) return;
  const act = a.dataset.ed;
  if (act === 'undo' || act === 'redo'){ quizApi[act](); return; }
  if (act === 'hub'){ location.hash = 'hub'; }
  else if (act === 'show-rule') setBlock('rule', { off: null });
  else if (act === 'undo') undo();
  else if (act === 'redo') redo();
  else if (act === 'add') addSlide();
  else if (act === 'zoom-in') zoomStep(1);
  else if (act === 'zoom-out') zoomStep(-1);
  else if (act === 'zoom-fit') setZoom(null);
  else if (act === 'present' && ed.deck.quizOnly){ quizApi.play(); }
  else if (act === 'present'){
    /* Save, close the editor, and present full screen from the current slide. Esc returns here. */
    const id = ed.id, at = ed.at;
    stopPreview(); flush();
    if (view.closeEditor) view.closeEditor();
    openDeck(id, at, true, 'edit:' + id);
  }
  else if (act === 'notes'){ ed.notes = !ed.notes; draw(); if (ed.notes) $('ed-notes-text').focus(); }
}
function onNotes(e){
  const v = e.target.value, at = ed.at;
  change(function(d){ d.slides[at].note = v.slice(0, 4000); }, { merge: 'note:' + d0(at), quiet: true });
}
function d0(i){ return ed.deck.slides[i].id; }
/* Drag a thumbnail to reorder. The blue bar shows where it will land. */
function bindDrag(){
  const strip = $('ed-strip'); let from = -1;
  const clear = function(){ strip.querySelectorAll('.drop-before,.drop-after,.drag').forEach(function(n){ n.classList.remove('drop-before', 'drop-after', 'drag'); }); };
  const slot = function(e){
    const th = e.target.closest && e.target.closest('.ed-th'); if (!th) return null;
    const r = th.getBoundingClientRect(), before = e.clientX < r.left + r.width / 2;
    return { th: th, to: +th.dataset.go + (before ? 0 : 1), before: before };
  };
  strip.addEventListener('dragstart', function(e){
    const th = e.target.closest('.ed-th'); if (!th) return;
    from = +th.dataset.go; th.classList.add('drag');
    e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(from)); } catch(err) {}
  });
  strip.addEventListener('dragover', function(e){
    if (from < 0) return; const s = slot(e); if (!s) return;
    e.preventDefault(); clear(); strip.querySelector('[data-go="' + from + '"]').classList.add('drag');
    s.th.classList.add(s.before ? 'drop-before' : 'drop-after');
  });
  strip.addEventListener('drop', function(e){ if (from < 0) return; const s = slot(e); e.preventDefault(); clear(); if (s) moveSlide(from, s.to); from = -1; });
  strip.addEventListener('dragend', function(){ clear(); from = -1; });
  strip.addEventListener('keydown', function(e){
    const th = e.target.closest('.ed-th'); if (!th) return;
    if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); go(+th.dataset.go); }
  });
}
document.addEventListener('keydown', function(e){
  /* A key already handled (Enter or Backspace in a text being typed, which can redraw the slide under
     the event) must not also act on the selection. */
  if (view.mode !== 'editor' || e.defaultPrevented) return;
  const typing = e.target.closest && e.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (mod && !typing && k === 'z' && !e.shiftKey){ e.preventDefault(); undo(); return; }
  if (mod && !typing && (k === 'y' || (k === 'z' && e.shiftKey))){ e.preventDefault(); redo(); return; }
  /* Zoom keys work even while typing (otherwise the browser would zoom the whole page). */
  if (mod && (k === '=' || k === '+' || e.code === 'NumpadAdd')){ e.preventDefault(); zoomStep(1); return; }
  if (mod && (k === '-' || e.code === 'NumpadSubtract')){ e.preventDefault(); zoomStep(-1); return; }
  if (mod && (k === '0' || e.code === 'Numpad0')){ e.preventDefault(); setZoom(null); return; }
  if (typing) return;
  if (mod && k === 'a'){ e.preventDefault(); setSelection(ed.deck.slides[ed.at].items.map(function(i){ return i.id; })); return; }
  if (painting && e.key === 'Escape'){ stopPainting(); return; }
  /* Copy, cut, paste, copy style, group. With Alt, e.code is used: some keyboards change e.key. */
  const code = e.code || '';
  if (mod && e.altKey && code === 'KeyC'){ e.preventDefault(); if (copyStyle()) ui.toast('Style copied. Ctrl + Alt + V pastes it on the selection'); return; }
  if (mod && e.altKey && code === 'KeyV'){ e.preventDefault(); pasteStyle(selectedIds()); return; }
  if (mod && !e.altKey && k === 'c' && selectedIds().length){ e.preventDefault(); copySel(false); return; }
  if (mod && !e.altKey && k === 'x' && selectedIds().length){ e.preventDefault(); copySel(true); return; }
  /* Ctrl+V is handled by the paste event (below the images code), so a copied image can be pasted too. */
  if (mod && k === 'g'){ e.preventDefault(); if (e.shiftKey || selectedGroup()) ungroupSel(); else groupSel(); return; }
  /* Layer order: Ctrl + ] forward, Ctrl + [ backward, with Shift all the way. Lock: Alt + Shift + L. */
  if (mod && (code === 'BracketRight' || code === 'BracketLeft') && selectedIds().length){ e.preventDefault(); layer(code === 'BracketRight' ? (e.shiftKey ? 'front' : 'fwd') : (e.shiftKey ? 'bottom' : 'back')); return; }
  if (!mod && e.altKey && e.shiftKey && code === 'KeyL' && selectedIds().length){ e.preventDefault(); toggleLock(); return; }
  if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')){
    /* The keyboard's menu key opens the right-click menu at the selection. */
    e.preventDefault(); const s = $('ed-sel'), r = (s || $('ed-canvas')).getBoundingClientRect(); openMenu(r.left + r.width / 2, r.top + r.height / 2); return;
  }
  /* With several items selected, keys act on all of them. */
  if (ed.multi.length > 1){
    const step = e.shiftKey ? 10 : 1, nudge = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key], ids = ed.multi.slice();
    if (nudge && lockedIn(ids)){ e.preventDefault(); ui.toast(LOCKED); return; }
    if (nudge){ e.preventDefault(); change(function(d){ ids.forEach(function(id){ const t = findItem(d, id); if (t){ t.x = Math.round(t.x + nudge[0]); t.y = Math.round(t.y + nudge[1]); } }); }, { merge: 'mnudge:' + ids.join() }); return; }
    if (e.key === 'Delete' || e.key === 'Backspace'){ e.preventDefault(); multiAction('del'); return; }
    if (mod && k === 'd'){ e.preventDefault(); multiAction('dup'); return; }
    if (e.key === 'Escape'){ setSelection([]); return; }
  }
  /* A template text is selected (and not being typed in). */
  if (ed.fsel && !ed.sel){
    const step = e.shiftKey ? 10 : 1, nudge = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key], key = ed.fsel;
    if (nudge){ e.preventDefault(); const f = blockFmt(key); setBlock(key, { x: (f.x || 0) + nudge[0], y: (f.y || 0) + nudge[1] }, { merge: 'fnudge:' + key }); return; }
    if (e.key === 'Delete' || e.key === 'Backspace'){ e.preventDefault(); blockAction('del'); return; }
    if (e.key === 'Enter' && !e.target.closest('button')){ const el = blockEl(key), t = el && (el.matches('[data-f]') ? el : el.querySelector('[data-f]')); if (t){ e.preventDefault(); startEdit(t); } return; }
    if (e.key === 'Escape'){ ed.fsel = null; drawSelection(); return; }
  }
  /* With a text box or shape selected, keys act on it (B5). */
  if (ed.sel && selItem()){
    const it = selItem(), step = e.shiftKey ? 10 : 1, nudge = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (nudge && it.locked){ e.preventDefault(); ui.toast(LOCKED); return; }
    if (nudge){ e.preventDefault(); const id = it.id; change(function(d){ const t = findItem(d, id); t.x = Math.round(t.x + nudge[0]); t.y = Math.round(t.y + nudge[1]); }, { merge: 'nudge:' + id }); return; }
    if (e.key === 'Delete' || e.key === 'Backspace'){ e.preventDefault(); itemAction('del'); return; }
    if (mod && k === 'd'){ e.preventDefault(); itemAction('dup'); return; }
    if (e.key === 'Enter' && it.type === 'text'){ e.preventDefault(); startItemEdit(it.id, false); return; }
    if (e.key === 'Enter' && it.type === 'code'){ e.preventDefault(); openCodeEditor(it.id); return; }
    if (e.key === 'Enter' && it.type === 'chart'){ e.preventDefault(); openChartEditor(it.id); return; }
    if (e.key === 'Escape'){ ed.sel = null; drawSelection(); return; }
  }
  if (e.key === 'PageDown' || e.key === 'ArrowDown'){ e.preventDefault(); go(ed.at + 1); }
  else if (e.key === 'PageUp' || e.key === 'ArrowUp'){ e.preventDefault(); go(ed.at - 1); }
  else if (e.key === 'Escape' && ed.fly){ ed.fly = null; draw(); }
});
addEventListener('beforeunload', flush);
