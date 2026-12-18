/* The small picture of a theme, shared by the Theme panel and the New deck dialog: its background,
   title font and accent, and a real 3D still in the theme's material. Stills are made one at a
   time after the list is shown, so opening the list stays instant. */
import { THEMES } from './themes.js';
import { objectStill } from './engine.js';

export const THEME_GROUPS = [['classic', 'Classic'], ['dark', 'Dark'], ['light', 'Light']];

export function themeSwatch(k){
  const p = THEMES[k], L = p.look, v = L ? L.vars : null;
  return '<span class="tg-pv" style="background-color:' + p.bg + ';color:' + p.fg + '">' +
    (v ? '<span class="tg-w" style="background:' + v['--t-mesh'] + '"></span>' : '') +
    '<b style="font-family:\'' + p.fontDisplay + '\',serif;font-weight:' + (v ? v['--t-fw'] : 700) + '">Aa</b><i style="background:' + p.accent + '"></i>' +
    '<img data-still="' + k + '" alt="" draggable="false"></span>';
}
export function themeName(k){
  const p = THEMES[k];
  return '<span class="tg-n">' + p.label + '<small>' + (p.material || 'Classic 3D') + '</small></span>';
}
export function fillStills(root){
  const list = [].slice.call(root.querySelectorAll('img[data-still]:not([src])'));
  const step = function(){
    const img = list.shift(); if (!img) return;
    if (img.isConnected && !img.getAttribute('src')){
      const p = THEMES[img.dataset.still], url = objectStill('bars', p.accent, 120, 120, p.d3 || null);
      if (url) img.src = url;
    }
    setTimeout(step, 30);
  };
  step();
}
