/* The hub page: hero with the live 3D core, the "Next up" card with its countdown, and the
   slot the library fills in (see library.js). Next up is the nearest presentation by date,
   built-in or your own (Phase D), and is redrawn whenever your decks change. */
import { $ } from './util.js';
import { view } from './view.js';
import { thumbs } from './engine.js';
import { DECKS, OWNER } from './content/decks.js';
/* The app's version, from package.json (the installers use the same number). */
import { version as APP_VERSION } from '../package.json';
import { SUPPORT_ON } from './support.js';
import { SPONSOR_BTN } from './sponsor.js';
import { UPDATE_ON, footText } from './update.js';
import { Store, esc } from './store.js';
import { slideBoxFit, fitBoxes } from './slide-render.js';

export function parseDate(s){ const p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
export function when(d){
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const n = Math.round((parseDate(d) - t) / 864e5);
  if (n === 0) return 'Today'; if (n === 1) return 'Tomorrow'; if (n > 1) return 'In ' + n + ' days'; return 'Presented';
}
export function fmt(d){ return parseDate(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); }
export function thumbHTML(d, tag){
  return '<div class="thumb">' + (thumbs[d.id] ? '<img src="' + thumbs[d.id] + '" alt="3D cover of ' + d.short + '">' : '') + (tag ? '<span class="thumb-tag">' + tag + '</span>' : '') + '</div>';
}
export const ICON_PLAY = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M5 3.5v9l7-4.5-7-4.5z" fill="currentColor"/></svg>';

/* The nearest presentation from today on; if all are past, the most recent one. Only decks
   with a date take part. */
function nextUp(){
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const mine = Object.keys(Store.decks).map(function(k){ return Store.decks[k]; }).filter(function(d){ return d.date; });
  const all = DECKS.concat(mine).sort(function(a, b){ return parseDate(a.date) - parseDate(b.date) || (DECKS.indexOf(b) - DECKS.indexOf(a)); });
  return all.find(function(d){ return parseDate(d.date) >= today; }) || all[all.length - 1] || null;
}
export function renderNextUp(){
  const box = $('next-up'); if (!box) return;
  const next = nextUp();
  if (!next){ box.innerHTML = ''; return; }
  const builtIn = DECKS.indexOf(next) >= 0;
  let h = '<div class="sec-head"><h2>Next up</h2><span>' + fmt(next.date) + '</span></div><article class="feature">';
  if (builtIn){
    h += thumbHTML(next, when(next.date)) + '<div class="feature-body"><h3>' + next.title + '</h3><div class="meta"><span>' + next.module + '</span><span>' + next.slides.length + ' slides</span><span>≈ ' + next.minutes + ' min</span><span>' + next.lang + '</span></div><p>' + next.summary + '</p>';
    h += '<div class="actions"><button class="btn btn-primary" data-present="' + next.id + '">' + ICON_PLAY + 'Present</button><button class="btn btn-ghost" data-open="' + next.id + '">Preview</button></div></div>';
  } else {
    const c = next.slides[0].content, about = c.subtitle || c.eyebrow || '';
    h += '<div class="thumb thumb-slide">' + slideBoxFit(next, next.slides[0]) + '<span class="thumb-tag">' + when(next.date) + '</span></div>' +
      '<div class="feature-body"><h3>' + esc(next.title) + '</h3><div class="meta">' + (next.module ? '<span>' + esc(next.module) + '</span>' : '') +
      '<span>' + next.slides.length + ' slides</span><span>' + next.lang + '</span><span>Your deck</span></div>' + (about ? '<p>' + esc(about) + '</p>' : '');
    h += '<div class="actions"><button class="btn btn-primary" data-present="' + next.id + '">' + ICON_PLAY + 'Present</button><button class="btn btn-ghost" data-open="' + next.id + '">Preview</button><button class="btn btn-ghost" data-act="edit" data-id="' + next.id + '">Edit slides</button></div></div>';
  }
  box.innerHTML = h + '</article>';
  fitBoxes(box);
}
export function renderHub(){
  let h = '<div class="hub-in">';
  h += '<nav class="nav"><div class="brand"><span class="mark" data-orbit aria-hidden="true"></span>Presentation Hub</div><div class="nav-right">' + SPONSOR_BTN + '</div></nav>';
  h += '<section class="hero"><div class="hero-text"><span class="eyebrow-ui">Personal workspace</span><h1>Presentation <span>Hub</span></h1><p>Your decks, ready to present. Every 3D scene and animation is prepared before you start, so nothing loads while you speak.</p>';
  h += '<div class="kbd-row"><span><kbd>→</kbd>Next</span><span><kbd>←</kbd>Back</span><span><kbd>F</kbd>Full screen</span><span><kbd>N</kbd>Notes</span><span><kbd>R</kbd>Replay 3D</span><span><kbd>Esc</kbd>Hub</span></div></div><div class="hero-visual" id="hero-vis" aria-hidden="true"></div></section>';
  h += '<section id="next-up" aria-label="Next up"></section>';
  h += '<section id="library" aria-label="All presentations"></section>';
  h += '<footer class="foot"><span>Presentation Hub ' + APP_VERSION + ' · ' + OWNER + (SUPPORT_ON ? ' · <button type="button" class="linkish" data-act="support">Report a problem</button>' : '') + (UPDATE_ON ? ' · <button type="button" class="linkish" data-act="update">' + footText() + '</button>' : '') + '</span><span>Built for 16:9 projectors · Works offline once loaded</span></footer>';
  h += '</div>';
  $('hub-inner').innerHTML = h;
  view.heroVis = $('hero-vis');
  renderNextUp();
}
