/* Decks that come with the app, and the USB kit (Phase 7, 1 December 2026).

   Why: on 1 December the app on a USB stick opened on a friend's laptop with only the built-in the first deck
   deck; the Vibe Coding deck appears only after Import file. Now:
   - seedDecks() runs once at start, after loadLocal(), and adds decks from three places:
     1. SHIPPED: decks that come with the app (the first deck, rebuilt as a normal deck). Each is added only
        once per browser profile, so it can be edited and deleted like any deck and never comes back.
     2. The page itself: a USB kit's browser file carries its decks in <script id="ph-kit-decks">.
     3. The desktop app run as a portable app: the deck files in a "decks" folder next to it.
     For 2 and 3 a deck is added when missing, or replaced when the kit's copy is newer
     (updatedAt), so a deck edited later on that PC is kept.
   - The "Make USB kit" window (desktop app): tick decks, choose the stick, and the main process
     (electron/main.cjs, makeKit) writes the folder: the browser file with the decks inside, the
     decks folder, PDFs, the portable app when it can and a READ ME. */
import { $ } from './util.js';
import { Store, esc, normDeck, saveLocal, deckFile, splitQuizzes } from './store.js';
import { settleMs, safeName } from './export.js';
import { assetsOf, embedAssets, importAssets } from './assets.js';

const SHIPPED = [];
const SEEDED_KEY = 'ph-seeded-v1';
export const KIT_OK = !!(window.desktop && window.desktop.makeKit);

function embedded(){
  try { const el = document.getElementById('ph-kit-decks'); const v = el ? JSON.parse(el.textContent || '[]') : []; return Array.isArray(v) ? v : []; }
  catch(e) { return []; }
}
async function besideApp(){
  if (!window.desktop || !window.desktop.kitDecks) return [];
  try { const v = await window.desktop.kitDecks(); return Array.isArray(v) ? v : []; } catch(e) { return []; }
}

export async function seedDecks(){
  let changed = false, seeded = [];
  try { seeded = JSON.parse(localStorage.getItem(SEEDED_KEY) || '[]'); if (!Array.isArray(seeded)) seeded = []; } catch(e) { seeded = []; }
  SHIPPED.forEach(function(f){
    const d = normDeck(f && f.deck); if (!d || seeded.indexOf(d.id) >= 0) return;
    if (!Store.decks[d.id]) { Store.decks[d.id] = d; changed = true; }
    seeded.push(d.id);
    try { localStorage.setItem(SEEDED_KEY, JSON.stringify(seeded)); } catch(e) {}
  });
  /* The pictures and videos travel inside the deck's file: kept first, so the slides find them (16 Dec
     2026: before, a deck with pictures lost them in a USB kit or a web page). */
  const extra = embedded().concat(await besideApp());
  for (const f of extra) if (f && f.assets) await importAssets(f.assets);
  extra.forEach(function(f){
    const d = normDeck(f && f.deck ? f.deck : f); if (!d) return;
    const have = Store.decks[d.id];
    if (!have || (have.updatedAt || 0) < d.updatedAt) { Store.decks[d.id] = d; changed = true; }
  });
  if (changed) saveLocal();
  splitQuizzes();
}

/* ---- The Make USB kit window (opened from the library toolbar, desktop app only) ---- */
export function kitDialogHTML(){
  const decks = Object.keys(Store.decks).map(function(k){ return Store.decks[k]; }).sort(function(a, b){ return b.updatedAt - a.updatedAt; });
  const when = function(d){ return [d.date ? new Date(d.date + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '', d.slides.length + ' slides', d.lang].filter(Boolean).join(' · '); };
  return '<h3 id="dlg-title">Make a USB kit</h3>' +
    '<p>Tick the decks to take with you. The app writes a ready folder on your USB stick. Open it on any PC: your decks are already there, no Import.</p>' +
    '<div class="kit-list">' + (decks.length ? decks.map(function(d, i){
      return '<label class="kit-deck"><input type="checkbox" name="kit-deck" value="' + esc(d.id) + '"' + (i < 3 ? ' checked' : '') + '><span><b>' + esc(d.title) + '</b><small>' + esc(when(d)) + '</small></span></label>';
    }).join('') : '<p class="hint">No decks yet.</p>') + '</div>' +
    '<label class="kit-deck kit-opt"><input type="checkbox" id="kit-pdf" checked><span>Add a PDF of each deck <small>a backup that opens anywhere; about 20 seconds per deck</small></span></label>' +
    '<div class="kit-files"><b>Presentation kit\\</b><br>1 - Presentation Hub Portable.exe <span>(when the app runs from a USB stick; else kept if already there)</span><br>2 - Open in a browser.html <span>(your decks inside)</span><br>decks\\ <span>(one file per deck)</span><br>PDF\\ <span>(if ticked)</span><br>READ ME FIRST.txt</div>' +
    '<p class="hint" id="kit-progress" role="status"></p>' +
    '<div class="actions"><button type="button" class="btn btn-ghost" data-act="dlg-close">Cancel</button><button type="button" class="btn btn-primary" data-act="kit-make">Choose the stick and make the kit</button></div>';
}

let busy = false;
export async function makeKit(toast){
  if (busy || !KIT_OK) return;
  const ids = [...document.querySelectorAll('input[name="kit-deck"]:checked')].map(function(i){ return i.value; }).filter(function(id){ return Store.decks[id]; });
  if (!ids.length){ toast('Tick at least one deck'); return; }
  const pdf = !!($('kit-pdf') && $('kit-pdf').checked);
  const decks = ids.map(function(id){ return Store.decks[id]; });
  const out = $('kit-progress'), btn = document.querySelector('[data-act="kit-make"]');
  const say = function(t){ if (out) out.textContent = t; };
  busy = true; if (btn) btn.disabled = true;
  const off = window.desktop.onKitProgress ? window.desktop.onKitProgress(say) : null;
  try {
    const files = {};
    for (const d of decks){ const f = deckFile(d), ids2 = assetsOf([d]); if (ids2.length) f.assets = await embedAssets(ids2); files[d.id] = f; }
    const r = await window.desktop.makeKit({
      decks: decks.map(function(d){ return { file: files[d.id], name: safeName(d.title), waits: d.slides.map(function(s){ return settleMs(d, s); }) }; }),
      pdf: pdf });
    if (r && r.ok){
      say('Done: ' + r.decks + (r.decks === 1 ? ' deck' : ' decks') + ' in ' + r.dir + '. ' +
        (r.exe === 'copied' ? 'The portable app was copied.' : r.exe === 'kept' ? 'The portable app already there was kept.' : 'No portable app in the kit: open "2 - Open in a browser.html" on the other PC.') +
        (r.pdfErrors ? ' ' + r.pdfErrors + ' PDF could not be made.' : ''));
      toast('USB kit ready');
      const cancel = document.querySelector('#dlg-body [data-act="dlg-close"]'); if (cancel) cancel.textContent = 'Close';
    } else if (r && r.error) say('Could not make the kit: ' + r.error);
    else say('');
  } catch(e) { say('Could not make the kit: ' + (e && e.message ? e.message : e)); }
  finally { busy = false; if (btn) btn.disabled = false; if (off) off(); }
}
