/* Presentation Hub entry: styles, local fonts, then the loading sequence. */
import './styles.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/manrope/latin-800.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './fonts.js';
import { $, tick, wait } from './util.js';
import { layout, prepare3D, startLoop, initialScene, sceneKeys } from './engine.js';
import { renderHub } from './hub.js';
import { prebuildDecks, route, openDeck } from './deck.js';
import { loadLocal, initStore } from './store.js';
import { seedDecks } from './kit.js';
import { loadAssets } from './assets.js';
import { initLogo } from './logo.js';
import './overview.js';
import './ink.js';
import { afterBoot, AUDIENCE } from './presenter.js';
import { afterBootExport, EXPORTING } from './export.js';
import { renderLibrary, handleAct } from './library.js';
import { startLoaderCube, waitForEnter, LC } from './loader-cube.js';
import './editor.js';
import './remote.js';
import { startUpdates } from './update.js';

/* One click handler for the whole page: library actions, Present, and Preview/open. */
document.addEventListener('click', function(e){
  const a = e.target.closest('[data-act]'); if (a){ handleAct(a); return; }
  const p = e.target.closest('[data-present]'); if (p){ openDeck(p.dataset.present, 0, true); return; }
  const o = e.target.closest('[data-open]'); if (o){ openDeck(o.dataset.open, 0, false); return; }
});

async function boot(){
  const t0 = performance.now();
  startLoaderCube();
  const keys = sceneKeys();
  const total = 4 + keys.length * 2;
  let done = 0;
  function step(label){ done++; $('ld-step').textContent = label; const p = Math.round(done / total * 100); $('ld-fill').style.width = p + '%'; $('ld-pct').textContent = p + '%'; }

  $('ld-step').textContent = 'Loading typefaces';
  try {
    await Promise.race([
      Promise.all(['800 64px Manrope', '700 64px Manrope', '400 16px "IBM Plex Sans"', '600 16px "IBM Plex Sans"', '400 16px "IBM Plex Mono"', '500 16px "IBM Plex Mono"'].map(function(f){ return document.fonts.load(f); })),
      wait(3000)
    ]);
  } catch(e) {}
  step('Starting 3D engine'); await tick();

  await prepare3D(step, tick);
  await loadAssets();
  loadLocal();
  await seedDecks();
  renderHub(); renderLibrary();
  prebuildDecks();
  await tick();
  step('Ready');

  const left = 1600 - (performance.now() - t0);
  if (left > 0) await wait(left);
  if (LC && LC.st.touched) await waitForEnter();
  layout();
  startLoop();
  route();
  initStore();
  initialScene();
  $('loader').classList.add('done');
  if (LC) LC.stop();
  afterBoot();
  afterBootExport();
}

layout();
initLogo();
boot();

/* Own title bar (desktop app): the wco class switches on the title bar
   styles whenever the window buttons are drawn over the page (styles.css, end). */
const WCO = navigator.windowControlsOverlay;
function syncWco(){ document.documentElement.classList.toggle('wco', !!(WCO && WCO.visible)); }
if (WCO){ syncWco(); WCO.addEventListener('geometrychange', syncWco); }

/* Desktop app only: the strip behind the window buttons takes the color of the screen under it
   (the editor's top bar is lighter than the hub). */
if (!AUDIENCE && !EXPORTING) startUpdates();
if (window.desktop && window.desktop.setTitleBarColor && !AUDIENCE && !EXPORTING){
  const hex = function(c){ const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || ''); return m ? '#' + [m[1], m[2], m[3]].map(function(v){ return (+v).toString(16).padStart(2, '0'); }).join('') : '#080C15'; };
  let last = '';
  const syncColor = function(){
    const top = !$('editor').hidden && document.querySelector('#editor .ed-top');
    const c = top ? hex(getComputedStyle(top).backgroundColor) : '#080C15';
    if (c !== last){ last = c; window.desktop.setTitleBarColor(c); }
  };
  ['editor', 'deck', 'hub'].forEach(function(id){ new MutationObserver(syncColor).observe($(id), { attributes: true, attributeFilter: ['hidden'] }); });
  syncColor();
}
