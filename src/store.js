import { $, clamp } from './util.js';
import { THEMES, FONTS } from './themes.js';
import { ENTRANCES, LOOPS, TEXT_FX, TRANSITIONS, EASES, DIRS } from './motion.js';
import { partsStored, labelsStored } from './parts.js';
import { dbOp } from './db.js';
import { normTags, normTagStyle, TAG_TYPES } from './tags.js';
import { normQuiz, normStop, quizOf, setQuizFinder } from './quiz.js';
import { ASSET_RE, assetsOf, embedAssets, importAssets, writeFolderAssets, readFolderAssets } from './assets.js';
export { THEMES, FONTS };

/* The library UI registers itself here, so saving code can refresh the cards and show a message
   without importing the UI (that keeps the dependency one-way: library -> store). */
export const ui = { render: function(){}, toast: function(){} };

/* ================= STORE =================
   Your decks live in two places:
   1. a folder on your laptop that you pick once ("Save to a folder"): the real copy, one .json
      file per deck, saved automatically on every change (Chrome and Edge, File System Access API)
   2. this browser (localStorage): a fast cache, so the hub opens instantly and still works if the
      folder is not connected
   Download and Import still work by hand, for backups or for moving decks to another computer. */
export const SCHEMA = 1;
export const LAYOUTS = ['cover', 'title-points', 'statement', 'end', 'blank'];
export const ITEM_TYPES = ['text', 'shape', 'object3d', 'image', 'code', 'chart', 'video', 'connector', 'icon'];
/* Code block languages (code.js has their names and the highlighter). */
const CODE_LANGS = ['plain', 'html', 'css', 'javascript', 'python', 'sql', 'json', 'bash', 'java', 'csharp', 'php', 'c'];
export const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
export const uid = function(p){ return p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
export const str = function(v, max){ return typeof v === 'string' ? v.slice(0, max) : ''; };
export const num = function(v, d, a, b){ return (typeof v === 'number' && isFinite(v)) ? clamp(v, a, b) : d; };
export const hex = function(v, d){ return (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)) ? v.toUpperCase() : d; };
export const pick = function(v, list, d){ return list.indexOf(v) >= 0 ? v : d; };
/* Names that are also properties of every object (constructor, __proto__, toString...): never used as an id or a kind, because tables keyed by them would answer with a function (found by the 19 Dec 2026 attack test: a 3D object of kind "constructor" made the whole import fail). */
const plain = function(v){ return !(v in Object.prototype); };
export const okId = function(v){ return typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v) && plain(v); };
const safeKind = function(v){ const k = str(v, 32); return k && plain(k) ? k : 'core'; };
export const clone = function(o){ return JSON.parse(JSON.stringify(o)); };

/* Schema v1. Colors inside slides are theme roles (fg, muted, accent, surface), never raw hex,
   so changing a deck's theme restyles every slide consistently. */
export function normTheme(t){
  t = t && typeof t === 'object' ? t : {};
  const preset = Object.prototype.hasOwnProperty.call(THEMES, t.preset) ? t.preset : 'studio', b = THEMES[preset];
  return { preset: preset, fontDisplay: pick(t.fontDisplay, FONTS, b.fontDisplay), fontBody: pick(t.fontBody, FONTS, b.fontBody),
    bg: hex(t.bg, b.bg), surface: hex(t.surface, b.surface), fg: hex(t.fg, b.fg), muted: hex(t.muted, b.muted), accent: hex(t.accent, b.accent) };
}
export function normItem(it){
  if (!it || typeof it !== 'object' || ITEM_TYPES.indexOf(it.type) < 0) return null;
  const p = it.props && typeof it.props === 'object' ? it.props : {};
  const o = { id: okId(it.id) ? it.id : uid('i'), type: it.type, x: num(it.x, 960, -1920, 3840), y: num(it.y, 540, -1080, 2160),
    w: num(it.w, 400, 8, 3840), h: num(it.h, 200, 8, 2160), rot: num(it.rot, 0, -360, 360), props: {} };
  if (it.type === 'text') o.props = { text: str(p.text, 2000), size: num(p.size, 40, 12, 400), weight: num(p.weight, 400, 100, 900),
    color: pick(p.color, ['fg', 'muted', 'accent'], 'fg'), align: pick(p.align, ['left', 'center', 'right'], 'left'), font: pick(p.font, ['display', 'body', 'mono'], 'body') };
  else if (it.type === 'shape'){
    o.props = { kind: pick(p.kind, ['rect', 'circle', 'line', 'triangle', 'star', 'polygon', 'arrow', 'arc'], 'rect'), fill: pick(p.fill, ['surface', 'accent', 'muted', 'fg'], 'surface'), radius: num(p.radius, 16, 0, 999) };
    /* More shapes (shapes.js), only stored when used, so older decks stay the same. */
    if (p.style === 'outline') o.props.style = 'outline';
    if (p.style === 'outline' || o.props.kind === 'arc') o.props.stroke = Math.round(num(p.stroke, 6, 1, 40));
    if (p.dash === true) o.props.dash = true;
    if (o.props.kind === 'line' && (p.arrows === 'end' || p.arrows === 'both')) o.props.arrows = p.arrows;
    if (o.props.kind === 'polygon') o.props.sides = Math.round(num(p.sides, 6, 3, 12));
    if (o.props.kind === 'star') o.props.points = Math.round(num(p.points, 5, 4, 12));
    /* A line can be thin (2 px); everything else stays at least 8 px. */
    if (o.props.kind === 'line') o.h = num(it.h, 6, 2, 2160);
  }
  /* An image refers to a picture kept in the browser database (assets.js) by its id. */
  else if (it.type === 'image') o.props = { asset: ASSET_RE.test(p.asset) ? p.asset : '', fit: pick(p.fit, ['cover', 'contain'], 'cover'), radius: num(p.radius, 0, 0, 999), opacity: num(p.opacity, 100, 10, 100) };
  /* A code block (feature 4 after Phase 4): the code, its language, text size, line numbers, the
     frame (an editor window or plain) and one highlighted line (0 = none). */
  /* An icon (0.7.0, icons.js): its name in the icon library and a theme color role. An unknown
     name is kept (a deck from a newer app) and drawn as an empty box. */
  else if (it.type === 'icon') o.props = { name: /^[a-z0-9-]{1,40}$/.test(p.name || '') ? p.name : 'star', color: pick(p.color, ['accent', 'fg', 'muted'], 'accent') };
  else if (it.type === 'code') o.props = { code: str(p.code, 6000), lang: pick(p.lang, CODE_LANGS, 'plain'), size: Math.round(num(p.size, 30, 12, 80)),
    lines: p.lines !== false, frame: pick(p.frame, ['window', 'plain'], 'window'), hl: Math.round(num(p.hl, 0, 0, 999)) };
  /* A connector (connector.js): joins two items of the same slide by their ids. */
  else if (it.type === 'connector'){
    o.props = { from: okId(p.from) ? p.from : '', to: okId(p.to) ? p.to : '', path: pick(p.path, ['straight', 'elbow'], 'straight'),
      arrows: pick(p.arrows, ['end', 'both', 'none'], 'end'), dash: p.dash === true, width: Math.round(num(p.width, 5, 2, 20)), color: pick(p.color, ['accent', 'fg', 'muted'], 'muted') };
    /* A short label in the middle of the arrow (design pass, 9 Dec 2026); only stored when used. Kept
       inside this branch: as a separate "if" it broke the else-if chain and every later item type
       fell through to the 3D object branch (caught the same evening, before any build). */
    if (str(p.label, 40).trim()) o.props.label = str(p.label, 40);
    /* Dots that keep travelling along the arrow, to show a flow (night of 9 to 10 Dec 2026). */
    if (p.flow === true) o.props.flow = true;
  }
  /* A video (feature 6 after Phase 4), kept in the browser database like an image: when it starts
     (when the slide opens, or on a click / V), loop, and sound. */
  else if (it.type === 'video') o.props = { asset: ASSET_RE.test(p.asset) ? p.asset : '', fit: pick(p.fit, ['cover', 'contain'], 'cover'), radius: num(p.radius, 0, 0, 999),
    start: pick(p.start, ['click', 'open'], 'click'), loop: p.loop === true, sound: p.sound !== false };
  /* A chart (feature 5 after Phase 4): bars, line or donut; up to 12 rows of a label and a number;
     a unit after the numbers; values shown or not; grid lines or not; a theme color. */
  else if (it.type === 'chart'){
    const rows = (Array.isArray(p.rows) ? p.rows : []).slice(0, 12).filter(function(r){ return r && typeof r === 'object'; })
      .map(function(r){ const o2 = { l: str(r.l, 40), v: chartNum(r.v) }; if (p.two === true) o2.v2 = chartNum(r.v2); return o2; });
    o.props = { kind: pick(p.kind, ['bar', 'line', 'donut'], 'bar'), rows: rows.length ? rows : [{ l: 'A', v: 1 }], unit: str(p.unit, 8),
      values: p.values !== false, grid: p.grid === true, color: pick(p.color, ['accent', 'fg', 'muted'], 'accent') };
    /* After the coverage test: a second series (bars and line), one highlighted row, an axis that
       does not start at 0. Only stored when used. */
    if (p.two === true){ o.props.two = true; o.props.names = [str(p.names && p.names[0], 24), str(p.names && p.names[1], 24)]; }
    const hl = Math.round(num(p.hl, 0, 0, 12)); if (hl && hl <= o.props.rows.length) o.props.hl = hl;
    if (p.zero === false) o.props.zero = false;
    /* A smooth line (night of 9 to 10 Dec 2026; coverage test: the inverted U drawn with straight
       segments looked like a triangle). Only stored when used. */
    if (p.smooth === true && o.props.kind === 'line') o.props.smooth = true;
  }
  else {
    o.props = { kind: safeKind(p.kind), color: pick(p.color, ['accent', 'fg', 'muted'], 'accent'), plays: num(p.plays, 3, 0, 99), speed: num(p.speed, 1, .1, 4) };
    /* View settings (Phase 4a), only stored when changed, so older decks stay the same: turn and
       tilt in degrees, zoom in %, the stop pose in % of the loop, and spin false to hold the
       object's slow turn and sway. */
    const yaw = Math.round(num(p.yaw, 0, -180, 180)), pitch = Math.round(num(p.pitch, 0, -40, 40)), zoom = Math.round(num(p.zoom, 100, 50, 150));
    if (yaw) o.props.yaw = yaw;
    if (pitch) o.props.pitch = pitch;
    if (zoom !== 100) o.props.zoom = zoom;
    if (typeof p.pose === 'number' && isFinite(p.pose)) o.props.pose = Math.round(num(p.pose, 0, 0, 100));
    if (p.spin === false) o.props.spin = false;
    /* Your own labels on the object's parts (0.7.0, parts.js labelSlots); only stored when used. */
    const lab = labelsStored(o.props.kind, p.parts, p.labels); if (lab) o.props.labels = lab;
    /* Settings for the object's parts (Phase 4b, parts.js), only the changed ones. */
    const ps = partsStored(o.props.kind, p.parts); if (ps) o.props.parts = ps;
  }
  /* Your own labels (1.9.0, tags.js), only stored when used. */
  if (TAG_TYPES.indexOf(it.type) >= 0){ const tg = normTags(p.tags); if (tg){ o.props.tags = tg; o.props.tagStyle = normTagStyle(p.tagStyle); } }
  /* Items grouped together share a group id (only stored when set, so older decks are unchanged). */
  if (okId(it.group)) o.group = it.group;
  /* A locked item cannot be moved, resized, turned or deleted until it is unlocked. */
  if (it.locked === true) o.locked = true;
  /* Shown on a click (16 Dec 2026): the item waits, hidden, until the 1st, 2nd... press of Next on
     its slide. Not for 3D objects: their live picture is drawn on its own layer. */
  const ck = it.type === 'object3d' ? 0 : Math.round(num(it.click, 0, 0, 30)); if (ck) o.click = ck;
  /* Motion (only stored when set): an entrance, a looping motion and, for text boxes, a text
     effect, with a delay and a length in ms (0 = the effect's own length). 3D objects have their own. */
  const an = normAnim(it.anim, it.type); if (an) o.anim = an;
  return o;
}
const ids = function(list){ return list.map(function(e){ return e.id; }); };
const IN_IDS = ids(ENTRANCES), LOOP_IDS = ids(LOOPS), TEXT_IDS = ids(TEXT_FX), TRANS_IDS = ids(TRANSITIONS);
const TITLE_IDS = ids(TEXT_FX.filter(function(e){ return !e.loop; }));
const EASE_IDS = ids(EASES).filter(Boolean), DIR_IDS = ids(DIRS).filter(Boolean);
function normAnim(a, type){
  if (!a || typeof a !== 'object' || type === 'object3d') return null;
  const o = { in: pick(a.in, IN_IDS, ''), loop: pick(a.loop, LOOP_IDS, ''), text: type === 'text' ? pick(a.text, TEXT_IDS, '') : '',
    delay: Math.round(num(a.delay, 0, 0, 20000)), dur: Math.round(num(a.dur, 0, 0, 10000)) };
  if (!(o.in || o.loop || o.text)) return null;
  /* Fine-tuning (Phase 4c), only stored when changed: the entrance's easing, distance (%) and
     direction, and the loop's speed (%) and size (%). */
  const ease = pick(a.ease, EASE_IDS, ''), dir = pick(a.dir, DIR_IDS, '');
  const dist = Math.round(num(a.dist, 100, 25, 300)), lspeed = Math.round(num(a.lspeed, 100, 25, 300)), lsize = Math.round(num(a.lsize, 100, 25, 300));
  if (ease) o.ease = ease;
  if (dir) o.dir = dir;
  if (dist !== 100) o.dist = dist;
  if (lspeed !== 100) o.lspeed = lspeed;
  if (lsize !== 100) o.lsize = lsize;
  return o;
}
/* A chart's number: two decimals, up to a thousand million million (whole above a million million). */
function chartNum(v){ const n = num(v, 0, -1e15, 1e15); return Math.abs(n) >= 1e12 ? Math.round(n) : Math.round(n * 100) / 100; }
/* A group needs two or more items: a group left with one item (after a delete, a cut...) is undone. */
export function tidyGroups(items){
  const n = {};
  items.forEach(function(i){ if (i.group) n[i.group] = (n[i.group] || 0) + 1; });
  items.forEach(function(i){ if (i.group && n[i.group] < 2) delete i.group; });
  return items;
}
/* Your changes to the template texts (1.5.2): place, width and look of one block of a layout, only
   what differs from the theme. fmt[layout][block] = { x, y (moved by, in slide px), w, size, weight, align,
   color, font, off }. Kept per layout, so each layout starts from its own default places. */
export const FMT_BLOCKS = { cover: ['eyebrow', 'title', 'subtitle', 'rule'], 'title-points': ['title', 'points'], statement: ['title', 'subtitle'], end: ['title', 'subtitle'] };
export function normFmt(f){
  if (!f || typeof f !== 'object') return null;
  const out = {};
  Object.keys(FMT_BLOCKS).forEach(function(lay){
    const L = f[lay]; if (!L || typeof L !== 'object') return;
    FMT_BLOCKS[lay].forEach(function(k){
      const v = L[k]; if (!v || typeof v !== 'object') return;
      const o = {}, n = function(key, a, b){ const x = num(v[key], null, a, b); if (x !== null) o[key] = Math.round(x); };
      n('x', -1920, 1920); n('y', -1080, 1080); if (!o.x) delete o.x; if (!o.y) delete o.y;
      if (k === 'rule'){ if (v.off === true) o.off = true; }
      else { n('w', 80, 1920); n('size', 12, 400); n('weight', 100, 900);
        if (['left', 'center', 'right'].indexOf(v.align) >= 0) o.align = v.align;
        if (['display', 'body', 'mono'].indexOf(v.font) >= 0) o.font = v.font; }
      if (['fg', 'muted', 'accent'].indexOf(v.color) >= 0) o.color = v.color;
      if (Object.keys(o).length){ out[lay] = out[lay] || {}; out[lay][k] = o; }
    });
  });
  return Object.keys(out).length ? out : null;
}
export function normSlide(s){
  s = s && typeof s === 'object' ? s : {};
  const c = s.content && typeof s.content === 'object' ? s.content : {};
  const o = { id: okId(s.id) ? s.id : uid('s'), layout: pick(s.layout, LAYOUTS, 'blank'),
    content: { eyebrow: str(c.eyebrow, 120), title: str(c.title, 200), subtitle: str(c.subtitle, 400),
      points: Array.isArray(c.points) ? c.points.slice(0, 8).map(function(x){ return str(x, 300); }) : [] },
    items: tidyGroups(Array.isArray(s.items) ? s.items.slice(0, 60).map(normItem).filter(Boolean) : []),
    note: str(s.note, 4000) };
  /* The transition into this slide, and a text effect on its title (only stored when set). */
  if (TRANS_IDS.indexOf(s.trans) >= 0){
    o.trans = s.trans;
    /* Its length in ms (Phase 4c), only stored when changed from the usual 850. */
    const td = Math.round(num(s.transDur, 0, 0, 4000));
    if (td >= 200 && td !== 850) o.transDur = td;
  }
  if (TITLE_IDS.indexOf(s.titleFx) >= 0) o.titleFx = s.titleFx;
  const fm = normFmt(s.fmt); if (fm) o.fmt = fm;
  /* A quiz stop after this slide (quiz.js), only stored when set. */
  const qs = normStop(s.quiz); if (qs) o.quiz = qs;
  return o;
}
export function normDeck(r){
  if (!r || typeof r !== 'object') return null;
  const now = Date.now(), slides = Array.isArray(r.slides) ? r.slides.slice(0, 200).map(normSlide) : [];
  const out = { v: SCHEMA, id: okId(r.id) ? r.id : uid('d'), title: str(r.title, 120).trim() || 'Untitled deck',
    date: /^\d{4}-\d{2}-\d{2}$/.test(r.date || '') ? r.date : '', module: str(r.module, 60), lang: r.lang === 'EN' ? 'EN' : 'FR',
    theme: normTheme(r.theme), slides: slides.length ? slides : [normSlide({ layout: 'cover' })],
    createdAt: num(r.createdAt, now, 0, 9e15), updatedAt: num(r.updatedAt, now, 0, 9e15) };
  /* The live quiz (quiz.js), only stored when there is one. */
  const z = normQuiz(r.quiz); if (z) out.quiz = z;
  if (z && Number.isFinite(r.quizAt)) out.quizAt = r.quizAt;
  /* A quiz on its own, with no presentation: one cover slide for its picture, and the questions. */
  if (r.quizOnly === true) out.quizOnly = true;
  else if (okId(r.quizRef)) out.quizRef = r.quizRef;
  return out;
}
export function starterDeck(o){
  const fr = o.lang !== 'EN', t = THEMES[o.preset] || THEMES.studio;
  return normDeck({ title: o.title, date: o.date, lang: o.lang, module: o.module, theme: Object.assign({ preset: o.preset }, t), slides: [
    { layout: 'cover', content: { eyebrow: o.module || (fr ? 'Sujet' : 'Topic'), title: o.title, subtitle: fr ? 'Sous-titre de la présentation' : 'Presentation subtitle' } },
    { layout: 'title-points', content: { title: fr ? 'Première idée' : 'First idea', points: fr ? ['Premier point', 'Deuxième point', 'Troisième point'] : ['First point', 'Second point', 'Third point'] } },
    { layout: 'end', content: { title: fr ? 'Merci.' : 'Thank you.', subtitle: fr ? 'Des questions ?' : 'Questions?' } }
  ] });
}

export const LS_KEY = 'ph-store-v1';
/* Store.decks: every deck, by id. Store.dir: the linked folder (a File System Access handle).
   Store.files: deck id -> its file name in that folder, so renames can replace the old file. */
export const Store = { decks: {}, presets: [], dir: null, dirName: '', waiting: null, files: {}, status: 'local', note: '', pending: 0 };
export const FS_OK = typeof window.showDirectoryPicker === 'function';
export const saveT = {};
export function loadLocal(){
  loadPresets();
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (raw && raw.decks && typeof raw.decks === 'object'){
      Object.keys(raw.decks).forEach(function(id){ const d = normDeck(raw.decks[id]); if (d) Store.decks[d.id] = d; });
    }
  } catch(e) {}
}
/* Only decks are kept. Older versions also stored claude.ai sync flags and tombstones; they are dropped here. */
export function saveLocal(){ try { localStorage.setItem(LS_KEY, JSON.stringify({ decks: Store.decks })); } catch(e) {} }

/* ---- Status pill and folder button ---- */
export function folderLabel(){ return '“' + Store.dirName + '”'; }
export function statusText(){
  switch (Store.status){
    case 'folder': return 'Saved to folder ' + folderLabel();
    case 'saving': return 'Saving to ' + folderLabel() + '…';
    case 'needs': return 'Folder ' + folderLabel() + ' needs your permission';
    case 'unsupported': return 'Saved in this browser · use Back up all to keep copies';
    case 'error': return Store.note;
    default: return 'Saved in this browser only';
  }
}
export function paintStatus(){
  const el = $('sync'); if (el){ el.dataset.s = Store.status; el.textContent = statusText(); }
  const b = $('folder-btn'); if (!b) return;
  const loud = Store.status === 'needs' || Store.status === 'local';
  b.hidden = !FS_OK;
  b.textContent = Store.status === 'needs' ? 'Reconnect folder' : (Store.dir ? 'Change folder' : 'Save to a folder');
  b.classList.toggle('btn-primary', loud); b.classList.toggle('btn-ghost', !loud);
}
export function setStatus(s, note){ Store.status = s; Store.note = note || ''; paintStatus(); }

/* ---- Remembering the folder between visits (the handle lives in IndexedDB) ---- */
export function kv(key, value){ return dbOp('kv', key, value); }

/* ---- The folder on your laptop: one .json file per deck ----
   Writes run one at a time through a queue, so two quick edits can never interleave. */
export let chain = Promise.resolve();
export function queue(job){ chain = chain.then(job).catch(folderError); return chain; }
/* A file is complete on its own: a linked quiz goes inside it (and its id, to find it again). */
export function withQuiz(d){ const q = d.quizRef ? Store.decks[d.quizRef] : null; return q && q.quiz ? Object.assign({}, d, { quiz: q.quiz, quizAt: q.updatedAt }) : d; }
export function deckFile(d){ return { app: 'presentation-hub', kind: 'deck', v: SCHEMA, exportedAt: new Date().toISOString(), deck: withQuiz(d) }; }
export function fileName(d){ return slug(d.title) + '__' + d.id + '.json'; }
export function folderError(e){
  const n = e && e.name;
  if (n === 'NotAllowedError' || n === 'SecurityError'){ Store.waiting = Store.dir; Store.dir = null; setStatus('needs'); }
  else if (n === 'NotFoundError'){ Store.dir = null; setStatus('error', 'Folder ' + folderLabel() + ' was moved or deleted. Choose it again. Your decks are kept in this browser.'); }
  else setStatus('error', 'Could not save to ' + folderLabel() + '. Your decks are kept in this browser.');
  Store.pending = 0;
}
export async function writeDeck(id){
  const d = Store.decks[id]; if (!d || !Store.dir) return;
  const name = fileName(d), old = Store.files[id];
  const fh = await Store.dir.getFileHandle(name, { create: true }), w = await fh.createWritable();
  await w.write(JSON.stringify(deckFile(d), null, 2)); await w.close();
  Store.files[id] = name;
  /* The deck's images go next to it, in the folder's "assets" folder (each written once). */
  await writeFolderAssets(Store.dir, assetsOf([d]));
  if (old && old !== name){ try { await Store.dir.removeEntry(old); } catch(e) {} }
}
export async function removeDeckFile(id){
  const name = Store.files[id]; delete Store.files[id];
  if (name && Store.dir){ try { await Store.dir.removeEntry(name); } catch(e){ if (!e || e.name !== 'NotFoundError') throw e; } }
}
export function toFolder(job){
  if (!Store.dir) return;
  Store.pending++; setStatus('saving');
  queue(async function(){ await job(); Store.pending = Math.max(0, Store.pending - 1); if (!Store.pending && Store.dir) setStatus('folder'); });
}
/* Linking a folder: read every deck file in it, keep the newest copy of each deck (by its last
   edit time), then write any deck the folder is missing or has an older copy of. Nothing is
   ever replaced by an older version. A deck file deleted by hand comes back if this browser
   still has it; delete decks from the app to remove them everywhere. */
export async function useFolder(h){
  Store.dir = h; Store.dirName = h.name; Store.waiting = null; setStatus('saving');
  try { await readFolderAssets(h); } catch(e) {}
  const found = {};
  let presetsHere = null;
  for await (const fh of h.values()){
    if (fh.kind !== 'file' || !/\.json$/i.test(fh.name)) continue;
    try {
      const f = await fh.getFile(); if (f.size > 5e6) continue;
      const raw = JSON.parse(await f.text());
      /* The presets file (Phase 4d): merged with the app's own presets, newest copy of each wins. */
      if (raw && raw.app === 'presentation-hub' && raw.kind === 'presets' && fh.name === PRESETS_FILE){ presetsHere = raw.presets; continue; }
      if (!raw || raw.app !== 'presentation-hub' || raw.kind !== 'deck') continue;
      const d = normDeck(raw.deck); if (!d) continue;
      if (found[d.id] && found[d.id].deck.updatedAt >= d.updatedAt) continue;
      found[d.id] = { deck: d, name: fh.name };
    } catch(e) {}
  }
  Store.files = {};
  let fromFolder = 0;
  Object.keys(found).forEach(function(id){
    const f = found[id], loc = Store.decks[id]; Store.files[id] = f.name;
    if (!loc || f.deck.updatedAt > loc.updatedAt){ Store.decks[id] = f.deck; fromFolder++; }
  });
  splitQuizzes();
  saveLocal(); ui.render();
  if (presetsHere) mergePresets(presetsHere, true);
  if (Store.presets.length && JSON.stringify(normPresetList(presetsHere || [])) !== JSON.stringify(Store.presets)) toFolder(writePresets);
  const out = Object.keys(Store.decks).filter(function(id){ return !found[id] || Store.decks[id].updatedAt > found[id].deck.updatedAt; });
  out.forEach(function(id){ toFolder(function(){ return writeDeck(id); }); });
  if (!out.length) setStatus('folder');
  return { read: Object.keys(found).length, fromFolder: fromFolder, written: out.length };
}
export async function pickFolder(){
  let h;
  try { h = await window.showDirectoryPicker({ id: 'presentation-hub', mode: 'readwrite', startIn: 'documents' }); }
  catch(e){
    /* AbortError is both "you pressed Cancel" and "this browser refused the folder after you picked
       it" (the Claude desktop browser does this), so say what to do in either case. */
    ui.toast(e && e.name === 'AbortError' ? 'No folder linked. If you did pick one, this browser blocked it: use Chrome or Edge.' : 'Could not open that folder');
    return;
  }
  /* You only need to press "Select Folder": the app keeps its files in its own "Presentation Hub"
     folder inside whatever you picked (Documents by default), and creates it if needed. */
  if (h.name !== 'Presentation Hub'){
    try { h = await h.getDirectoryHandle('Presentation Hub', { create: true }); }
    catch(e){ ui.toast('Could not create a Presentation Hub folder there'); return; }
  }
  try { await kv('dir', h); } catch(e) {}
  try {
    const r = await useFolder(h);
    ui.toast('Saving to “' + h.name + '”' + (r.read ? ' · found ' + r.read + (r.read === 1 ? ' deck' : ' decks') : ''));
  } catch(e){ folderError(e); }
}
export async function reconnectFolder(){
  const h = Store.waiting; if (!h) return pickFolder();
  let p = 'denied'; try { p = await h.requestPermission({ mode: 'readwrite' }); } catch(e) {}
  if (p !== 'granted'){ ui.toast('Permission not given. Your decks are kept in this browser.'); return; }
  try { await useFolder(h); } catch(e){ folderError(e); }
}
export function folderAction(){ if (Store.status === 'needs') reconnectFolder(); else pickFolder(); }
/* On start: reuse the folder from last time. Browsers ask again for permission after a restart,
   which needs a click, so the pill then offers "Reconnect folder". */
export async function initStore(){
  if (!FS_OK){ setStatus('unsupported'); return; }
  let h = null; try { h = await kv('dir'); } catch(e) {}
  if (!h){ setStatus('local'); return; }
  Store.dirName = h.name;
  let p = 'prompt'; try { p = await h.queryPermission({ mode: 'readwrite' }); } catch(e) {}
  if (p === 'granted'){ try { await useFolder(h); } catch(e){ folderError(e); } }
  else { Store.waiting = h; setStatus('needs'); }
}

/* ---- Quizzes live on their own (30 Dec 2026) ----
   A presentation that carries its quiz inside (older data, an imported file, an AI's deck) gives it
   its own item and keeps only the link. The id is the same every time, so nothing is made twice; a
   newer file updates the quiz, an older one never overwrites it. */
setQuizFinder(function(id){ const q = Store.decks[id]; return q && q.quizOnly ? q : null; });
export function splitQuiz(d){
  if (!d || d.quizOnly || !d.quiz) return null;
  /* When this copy of the quiz was last changed: it decides which of the two is newer. */
  const when = d.quizAt || d.updatedAt || 0;
  let id = d.quizRef || (d.id.slice(0, 58) + '-quiz');
  let have = Store.decks[id];
  if (have && !have.quizOnly){ id = uid('d'); have = null; }
  let made = null;
  if (!have || when > (have.updatedAt || 0)){
    made = normDeck({ id: id, title: have ? have.title : ('Quiz: ' + d.title).slice(0, 120), module: d.module, lang: d.lang, theme: d.theme, quizOnly: true, quiz: d.quiz,
      createdAt: have ? have.createdAt : d.createdAt, updatedAt: when || Date.now(),
      slides: [{ layout: 'cover', content: { eyebrow: d.module || 'Quiz', title: d.title, subtitle: '' } }] });
    Store.decks[id] = made;
  }
  d.quizRef = id; delete d.quiz; delete d.quizAt;
  return made || Store.decks[id];
}
export function splitQuizzes(){
  const list = Object.keys(Store.decks).map(function(k){ return Store.decks[k]; }).filter(function(d){ return d.quiz && !d.quizOnly; });
  if (!list.length) return 0;
  /* What was there before the first move, kept once, in case something goes wrong. */
  try { if (!localStorage.getItem(LS_KEY + '-before-quizzes')) localStorage.setItem(LS_KEY + '-before-quizzes', JSON.stringify({ decks: Store.decks })); }
  catch(e) { return 0; } /* No room for the copy: nothing is moved. */
  list.forEach(splitQuiz);
  saveLocal();
  return list.length;
}
/* The presentations that point to this quiz. */
export function usedBy(id){ return Object.keys(Store.decks).map(function(k){ return Store.decks[k]; }).filter(function(d){ return d.quizRef === id; }); }

function toFolderSoon(id){
  clearTimeout(saveT[id]);
  saveT[id] = setTimeout(function(){ toFolder(function(){ return writeDeck(id); }); }, 400);
}
export function saveDeck(d){
  /* Before the new date is written: an old copy of a quiz must not pass for a new one. */
  const q = splitQuiz(d);
  d.updatedAt = Date.now(); Store.decks[d.id] = d;
  saveLocal(); ui.render();
  if (!Store.dir) return;
  toFolderSoon(d.id);
  if (q) toFolderSoon(q.id);
  /* A presentation's file carries a copy of its quiz: it follows the quiz. */
  if (d.quizOnly) usedBy(d.id).forEach(function(p){ toFolderSoon(p.id); });
}
export function deleteDeck(id){
  clearTimeout(saveT[id]); delete Store.decks[id];
  saveLocal(); ui.render();
  if (Store.dir) toFolder(function(){ return removeDeckFile(id); });
}

/* ---- Files you download or import by hand ---- */
export function slug(s){ return (s || 'deck').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'deck'; }
export function isoDay(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
/* A normal browser download (it lands in your Downloads folder). */
export function offerFile(filename, obj){
  const url = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.hidden = true;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
  ui.toast('Downloaded ' + filename);
}
/* A downloaded deck or backup carries its images inside ("assets": id -> data URL), so it opens
   complete on another computer. Without images, the file is made at once, as before. */
function withAssets(decks, obj, done){
  const ids = assetsOf(decks);
  if (!ids.length){ done(obj); return; }
  embedAssets(ids).then(function(a){ obj.assets = a; done(obj); });
}
export function exportDeck(id){
  const d = Store.decks[id]; if (!d) return;
  withAssets([d], deckFile(d), function(o){ offerFile(slug(d.title) + '.json', o); });
}
export function backupAll(){
  const list = Object.keys(Store.decks).map(function(k){ return Store.decks[k]; });
  if (!list.length && !Store.presets.length){ ui.toast('No saved decks to back up yet'); return; }
  /* Presets (Phase 4d) are part of the backup, only when there are some. */
  const o0 = { app: 'presentation-hub', kind: 'backup', v: SCHEMA, exportedAt: new Date().toISOString(), decks: list.map(withQuiz) };
  if (Store.presets.length) o0.presets = Store.presets;
  withAssets(list, o0, function(o){ offerFile('presentation-hub-backup-' + isoDay() + '.json', o); });
}
export function contentKey(d){ return JSON.stringify([d.title, d.date, d.module, d.lang, d.theme, d.slides, d.quiz || quizOf(d) || 0]); }
export async function importText(text){
  let raw; try { raw = JSON.parse(text); } catch(e) { ui.toast('That file is not a Presentation Hub file'); return; }
  if (raw && raw.assets) await importAssets(raw.assets);
  /* Presets come in a presets file or inside a backup (Phase 4d). */
  const pr = raw && raw.app === 'presentation-hub' && Array.isArray(raw.presets) ? mergePresets(raw.presets, false) : null;
  if (raw && raw.kind === 'presets'){ ui.toast(pr && pr.added ? 'Imported ' + pr.added + ' ' + (pr.added === 1 ? 'preset' : 'presets') + (pr.same ? ', skipped ' + pr.same + ' already here' : '') : 'These presets are already here'); return; }
  let list = [];
  if (raw && raw.kind === 'backup' && Array.isArray(raw.decks)) list = raw.decks;
  else if (raw && raw.kind === 'deck' && raw.deck) list = [raw.deck];
  else if (raw && Array.isArray(raw.slides)) list = [raw];
  if (!list.length){ ui.toast(pr && pr.added ? 'Imported ' + pr.added + ' ' + (pr.added === 1 ? 'preset' : 'presets') : 'No decks found in that file'); return; }
  let added = 0, skipped = 0;
  /* Quizzes first: a presentation in the same file must find its own, even under a new id. */
  const moved = {};
  list.slice(0, 200).map(normDeck).filter(Boolean).sort(function(a, b){ return (b.quizOnly ? 1 : 0) - (a.quizOnly ? 1 : 0); }).forEach(function(d){
    if (d.quizRef && moved[d.quizRef]) d.quizRef = moved[d.quizRef];
    const ex = Store.decks[d.id];
    if (ex && contentKey(ex) === contentKey(d)){ skipped++; return; }
    if (ex){ const old = d.id; d.id = uid('d'); d.title = (d.title + ' (imported)').slice(0, 120); if (d.quizOnly) moved[old] = d.id; }
    /* An import never writes over a quiz that is already here: it gets a second one. */
    const have = d.quiz && !d.quizOnly && Store.decks[d.quizRef || d.id.slice(0, 58) + '-quiz'];
    if (have && JSON.stringify(have.quiz) !== JSON.stringify(d.quiz)) d.quizRef = uid('d');
    saveDeck(d); added++;
  });
  ui.toast('Imported ' + added + ' ' + (added === 1 ? 'deck' : 'decks') + (skipped ? ', skipped ' + skipped + ' already here' : '') + (pr && pr.added ? ' and ' + pr.added + ' ' + (pr.added === 1 ? 'preset' : 'presets') : ''));
}

/* ---- My presets (Phase 4d) ----
   A preset is a named copy of a tuned 3D object (kind 'object': which object, color, speed,
   plays and the view settings) or of an item's motion (kind 'motion': its anim, fine-tuning
   included). Kept in this browser (or the desktop app), in the linked folder as one file, and in
   Back up all; Import file reads them back. Applying a preset copies it: slides that used it are
   not changed when the preset changes later. */
export const PS_KEY = 'ph-presets-v1', PRESETS_FILE = 'presentation-hub-presets.json';
const OBJ_KEYS = ['kind', 'color', 'speed', 'plays', 'yaw', 'pitch', 'zoom', 'pose', 'spin', 'parts'];
export function normPreset(p){
  if (!p || typeof p !== 'object' || (p.kind !== 'object' && p.kind !== 'motion' && p.kind !== 'label')) return null;
  let data = null;
  if (p.kind === 'object'){
    const it = normItem({ type: 'object3d', props: p.data || {} });
    if (it){ data = {}; OBJ_KEYS.forEach(function(k){ if (it.props[k] !== undefined) data[k] = it.props[k]; }); }
  } else if (p.kind === 'label') data = normTagStyle(p.data);
  else {
    const it = normItem({ type: 'text', anim: p.data || {} });
    data = it && it.anim ? it.anim : null;
  }
  if (!data) return null;
  return { id: okId(p.id) ? p.id : uid('p'), name: (str(p.name, 60).trim() || 'Preset'), kind: p.kind, data: data, updatedAt: num(p.updatedAt, Date.now(), 0, 9e15) };
}
export function normPresetList(list){ return (Array.isArray(list) ? list : []).slice(0, 500).map(normPreset).filter(Boolean); }
export function loadPresets(){
  try { Store.presets = normPresetList(JSON.parse(localStorage.getItem(PS_KEY) || '[]')); } catch(e){ Store.presets = []; }
}
export async function writePresets(){
  if (!Store.dir) return;
  const fh = await Store.dir.getFileHandle(PRESETS_FILE, { create: true }), w = await fh.createWritable();
  await w.write(JSON.stringify({ app: 'presentation-hub', kind: 'presets', v: SCHEMA, exportedAt: new Date().toISOString(), presets: Store.presets }, null, 2)); await w.close();
}
function savePresets(){
  try { localStorage.setItem(PS_KEY, JSON.stringify(Store.presets)); } catch(e) {}
  if (Store.dir) toFolder(writePresets);
}
/* Adds or updates presets by id (the newer copy wins). fromFolder: no write back. Returns counts. */
export function mergePresets(list, fromFolder){
  let added = 0, same = 0;
  normPresetList(list).forEach(function(p){
    const i = Store.presets.findIndex(function(x){ return x.id === p.id; });
    if (i < 0){ Store.presets.push(p); added++; }
    else if (p.updatedAt > Store.presets[i].updatedAt){ Store.presets[i] = p; added++; }
    else same++;
  });
  if (added){
    try { localStorage.setItem(PS_KEY, JSON.stringify(Store.presets)); } catch(e) {}
    if (!fromFolder && Store.dir) toFolder(writePresets);
  }
  return { added: added, same: same };
}
export function addPreset(kind, name, data){
  const p = normPreset({ kind: kind, name: name, data: data, updatedAt: Date.now() }); if (!p) return null;
  Store.presets.push(p); savePresets(); return p;
}
export function deletePreset(id){
  Store.presets = Store.presets.filter(function(p){ return p.id !== id; }); savePresets();
}
export function exportPresets(){
  if (!Store.presets.length){ ui.toast('No presets to export yet'); return; }
  offerFile('presentation-hub-presets-' + isoDay() + '.json', { app: 'presentation-hub', kind: 'presets', v: SCHEMA, exportedAt: new Date().toISOString(), presets: Store.presets });
}
