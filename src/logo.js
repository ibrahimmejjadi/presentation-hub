/* The animated Orbit logo inside the app (the mark itself is drawn by brand.js).
   - Every element with data-orbit (loader brand, hub nav) shows the live mark. The hub redraws its
     HTML often, so marks are looked up each frame instead of being registered.
   - The browser tab icon (and the installed app's window icon, where the browser uses it) moves too,
     at a low frame rate.
   Costs almost nothing: 30 fps for marks on screen, 8 fps for the tab icon, nothing while the window
   is hidden. With reduced motion, everything shows the still frame. */
import { orbitSVG, STILL_T } from './brand.js';
import { REDUCED } from './motion.js';

const MARK_MS = 1000 / 30, ICON_MS = 125;
let lastMark = 0, lastIcon = 0, icon = null;

function drawMarks(t){
  const els = document.querySelectorAll('[data-orbit]');
  for (let i = 0; i < els.length; i++){
    const el = els[i];
    if (!el.offsetParent && !el.getClientRects().length) continue;
    el.innerHTML = orbitSVG(t, { id: 'm' + i });
  }
}
function drawIcon(t){
  if (!icon) return;
  icon.href = 'data:image/svg+xml,' + encodeURIComponent(orbitSVG(t, { id: 'f' }));
}
function frame(now){
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const t = now / 1000;
  if (now - lastMark >= MARK_MS){ lastMark = now; drawMarks(t); }
  if (now - lastIcon >= ICON_MS){ lastIcon = now; drawIcon(t); }
}

export function initLogo(){
  icon = document.querySelector('link[rel="icon"]');
  if (icon){ icon.type = 'image/svg+xml'; icon.removeAttribute('sizes'); }
  if (REDUCED){
    drawMarks(STILL_T); drawIcon(STILL_T);
    /* Marks added later (the hub is drawn after loading) still get the still frame. */
    new MutationObserver(function(){ drawMarksStill(); }).observe(document.body, { childList: true, subtree: true });
    return;
  }
  requestAnimationFrame(frame);
}
function drawMarksStill(){
  const els = document.querySelectorAll('[data-orbit]:empty');
  for (let i = 0; i < els.length; i++) els[i].innerHTML = orbitSVG(STILL_T, { id: 's' + i });
}
