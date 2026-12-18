/* Export a deck as a PDF or as images (Phase 3 of the enhancements, 19 Nov 2026).
   - Desktop app: the main process opens a hidden 1920x1080 window in EXPORT mode (?view=export),
     steps through the slides with window.__exportGo(i, ms) and photographs each one, live 3D
     included (at its calm rest pose), then writes one PDF, or one PNG per slide (electron/main.cjs).
   - Browser and offline file: PDF only, through the print dialog ("Save as PDF"): every slide is laid
     out as a page, the 3D as still pictures. Browsers cannot photograph their own 3D, so images
     need the desktop app. */
import { $ } from './util.js';
import { view } from './view.js';
import { goTo, setPause } from './deck.js';
import { slideBox } from './slide-render.js';
import { DECKS } from './content/decks.js';
import { Store, ui } from './store.js';

export const EXPORTING = (function(){ try { return new URLSearchParams(location.search).get('view') === 'export'; } catch(e) { return false; } })();
/* Export mode looks like the projector window: only the slides. */
if (EXPORTING) document.body.classList.add('audience', 'export');

const sleep = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); };
function findDeck(id){ return DECKS.find(function(x){ return x.id === id; }) || Store.decks[id] || null; }

/* How long a slide needs before its photo: its entrances, title effect and count-ups must be done. */
export function settleMs(d, s){
  if (!s.items) return 2500;
  let end = 0;
  s.items.forEach(function(it){ const a = it.anim; if (a) end = Math.max(end, (a.delay || 0) + (a.dur || 900) + (a.text ? 1500 : 0)); });
  if (s.titleFx) end = Math.max(end, 1800);
  /* A transition into the slide can be made longer (Phase 4c, up to 4 s): it must be over too. */
  if (s.trans) end = Math.max(end, s.transDur || 850);
  return Math.min(7000, 1600 + end);
}

/* Export mode: called by the desktop app for each slide. The 3D is paused first, so every object
   opens at its rest pose (the calm, finished frame), while entrances and transitions still run. */
export function afterBootExport(){
  if (!EXPORTING) return;
  setPause(true);
  window.__exportGo = async function(i, ms){
    goTo(i);
    await sleep(ms || 2500);
    return view.idx === i;
  };
  /* PowerPoint export (feature 8): every text of the slide on screen, with its place in slide px
     (inside its padding), size, color, weight, alignment and font, and the slide's notes. */
  window.__exportTexts = function(){
    const d = view.cur, s = d && d.slides[view.idx], note = (s && s.note) || '';
    const slide = document.querySelector('#stage > .slide.is-active:not(.m-clone)'), us = slide && slide.querySelector('.us');
    if (!us) return { texts: [], note: note };
    const sr = $('stage').getBoundingClientRect(), k = sr.width / 1920, fg = d.theme && d.theme.fg ? d.theme.fg.replace('#', '').toUpperCase() : 'FFFFFF';
    const hex = function(c){
      const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?/.exec(c || '');
      if (!m) return fg;
      const a = m[4] === undefined ? 1 : (/%$/.test(m[4]) ? parseFloat(m[4]) / 100 : +m[4]);
      if (a < .1) return fg;
      return [m[1], m[2], m[3]].map(function(v){ return Math.round(+v).toString(16).padStart(2, '0'); }).join('').toUpperCase();
    };
    const out = [];
    us.querySelectorAll('.u-flow [data-f], .u-text').forEach(function(el){
      if (el.classList.contains('u-ph')) return;
      const text = el.innerText.replace(/\u00a0/g, ' ').replace(/\n+$/, '');
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      if (!text.trim() || !r.width || cs.visibility === 'hidden' || cs.display === 'none') return;
      const pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0, pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
      const size = parseFloat(cs.fontSize) || 40, lh = parseFloat(cs.lineHeight) || size * 1.25, h = r.height / k - pt - pb;
      out.push({ x: (r.left - sr.left) / k + pl, y: (r.top - sr.top) / k + pt, w: r.width / k - pl - pr, h: h,
        text: cs.textTransform === 'uppercase' ? text.toUpperCase() : text, size: size, color: hex(cs.color), bold: (parseInt(cs.fontWeight, 10) || 400) >= 600,
        italic: cs.fontStyle === 'italic', align: cs.textAlign, font: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), oneLine: h < lh * 1.5 });
    });
    return { texts: out, note: note };
  };
}

export function safeName(t){ return String(t || 'deck').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'deck'; }

/* ---- Browser: print every slide as a 16:9 page (the user picks "Save as PDF") ---- */
function printDeck(d){
  const user = !!Store.decks[d.id];
  let root = $('print'); if (root) root.remove();
  root = document.createElement('div'); root.id = 'print';
  root.innerHTML = d.slides.map(function(s){
    return '<div class="print-page">' + (user ? slideBox(d, s, 1920) : '<div class="pv-mini"><article class="slide is-active">' + s.html + '</article></div>') + '</div>';
  }).join('');
  document.body.appendChild(root);
  const done = function(){ removeEventListener('afterprint', done); const r = $('print'); if (r) r.remove(); };
  addEventListener('afterprint', done);
  const title = document.title; document.title = safeName(d.title);
  setTimeout(function(){ window.print(); document.title = title; }, 300);
}

/* ---- The Export dialog's two buttons ---- */
export const CAN_IMAGES = !!(window.desktop && window.desktop.exportDeck);
export async function startExport(id, kind){
  const d = findDeck(id); if (!d) return;
  if (!CAN_IMAGES){
    if (kind === 'pdf') printDeck(d);
    else ui.toast('Images need the desktop app (browsers cannot photograph their own 3D).');
    return;
  }
  ui.toast('Preparing the export…');
  const off = window.desktop.onExportProgress(function(i, n){ ui.toast('Exporting slide ' + i + ' of ' + n + '…'); });
  try {
    const r = await window.desktop.exportDeck({ id: d.id, title: safeName(d.title), kind: kind, waits: d.slides.map(function(s){ return settleMs(d, s); }) });
    if (r && r.ok) ui.toast(kind === 'pdf' ? 'PDF saved: ' + r.name : kind === 'pptx' ? 'PowerPoint saved: ' + r.name + ' (' + r.count + ' slides)' : r.count + ' images saved in ' + r.name);
    else if (r && r.error) ui.toast('Export failed: ' + r.error);
  } catch(e){ ui.toast('Export failed: ' + (e && e.message ? e.message : e)); }
  if (off) off();
}
