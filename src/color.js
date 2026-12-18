/* Color checks for the theme panel: contrast (WCAG formula) and "loudness" (hue and saturation),
   so the editor can warn about colors that are hard to read or that pull attention away from the
   speaker. They are warnings only; any color can be kept. */

export function rgb(hex){ return [1, 3, 5].map(function(i){ return parseInt(hex.slice(i, i + 2), 16) / 255; }); }
export function hsl(hex){
  const c = rgb(hex), mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]), l = (mx + mn) / 2, d = mx - mn;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : (mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4);
  return { h: (h * 60 + 360) % 360, s: s, l: l };
}
function lum(hex){
  const c = rgb(hex).map(function(v){ return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
}
export function contrast(a, b){ const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
/* 'warm': loud and close to red, orange or yellow. 'loud': very saturated, any hue. '' otherwise. */
export function loudness(hex){
  const c = hsl(hex);
  if (c.s > .72 && c.l > .3 && c.l < .72) return (c.h < 70 || c.h > 330) ? 'warm' : 'loud';
  return '';
}

/* Readability report for a whole theme. Each entry: { role, text }. Empty list = all good. */
export function themeIssues(t){
  const out = [], r = function(n){ return n.toFixed(1) + ':1'; };
  const tc = contrast(t.fg, t.bg), mc = contrast(t.muted, t.bg), ac = contrast(t.accent, t.bg);
  if (tc < 4.5) out.push({ role: 'fg', text: 'Text is hard to read on this background (' + r(tc) + ', aim for 4.5:1 or more).' });
  if (mc < 3) out.push({ role: 'muted', text: 'Secondary text is faint (' + r(mc) + ', aim for 3:1 or more).' });
  if (ac < 3) out.push({ role: 'accent', text: 'The accent is hard to see on this background (' + r(ac) + ', aim for 3:1 or more).' });
  [['accent', 'The accent'], ['bg', 'The background'], ['fg', 'The text color'], ['muted', 'The secondary text'], ['surface', 'The surface']].forEach(function(p){
    const L = loudness(t[p[0]]);
    if (L === 'warm') out.push({ role: p[0], text: p[1] + ' is a loud warm color (close to red, orange or yellow). It pulls attention away from you; a calm color usually works better.' });
    else if (L === 'loud') out.push({ role: p[0], text: p[1] + ' is very saturated. It may glare on a projector.' });
  });
  return out;
}
