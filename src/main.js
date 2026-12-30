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
import { loadLocal, initStore, splitQuizzes } from './store.js';
import { seedDecks } from './kit.js';
import { loadAssets } from './assets.js';
import { initLogo } from './logo.js';
import './overview.js';
import './ink.js';
import { playAlone } from './quiz-live.js';
import { afterBoot, AUDIENCE } from './presenter.js';
import { afterBootExport, EXPORTING } from './export.js';
import { renderLibrary, handleAct } from './library.js';
import { startLoaderCube, waitForEnter, LC } from './loader-cube.js';
import './editor.js';
import './remote.js';
import { startUpdates } from './update.js';
import { view } from './view.js';

/* One click handler for the whole page: library actions, Present, and Preview/open. */
document.addEventListener('click', function(e){
  const a = e.target.closest('[data-act]'); if (a){ handleAct(a); return; }
  const z = e.target.closest('[data-quiz-play]'); if (z){ playAlone(z.dataset.quizPlay); return; }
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
  splitQuizzes();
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
  /* Presenting: no strip at all, the slide shows through. The three signs are white on the dark toolbar,
     take the slide's ink on the quiz, and go away with the toolbar until the mouse moves. */
  const signs = function(){
    const b = document.body.classList;
    if (b.contains('idle')) return '#00000000';
    const bg = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec((view.cur && view.cur.theme && view.cur.theme.bg) || '');
    const light = bg && (parseInt(bg[1], 16) * 299 + parseInt(bg[2], 16) * 587 + parseInt(bg[3], 16) * 114) / 1000 > 150;
    return b.contains('quizzing') && light ? '#101828' : '#C9D2E2';
  };
  const syncColor = function(){
    const shown = !$('deck').hidden && !document.body.classList.contains('presenter');
    const top = !$('editor').hidden && document.querySelector('#editor .ed-top');
    const c = shown ? '#00000000' : top ? hex(getComputedStyle(top).backgroundColor) : '#080C15';
    const s = shown ? signs() : '#C9D2E2';
    if (c + s !== last){ last = c + s; window.desktop.setTitleBarColor(c, s); }
  };
  ['editor', 'deck', 'hub'].forEach(function(id){ new MutationObserver(syncColor).observe($(id), { attributes: true, attributeFilter: ['hidden'] }); });
  new MutationObserver(syncColor).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  syncColor();
}
