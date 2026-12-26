/* Your own labels (1.9.0): tags you name and drag, on a 3D object, an icon or a picture. Any number
   up to TAG_MAX. Stored on the item, and only when used, so older decks stay the same:
     props.tags     [{ t: name, p: [u, v] the point, q: [u, v] the middle of the words,
                       d?: one sentence (card box), m?: [x, y, z], n?: [child numbers] }]
     props.tagStyle { point, box, fill, color, circle }
   u and v are fractions of the item's box. m is the point on the 3D model itself, so it follows the
   object when it turns. Colors are the theme's own.
   While a 3D object plays, the 3D is drawn over the slide, so its labels are shown in a copy above
   it (floatTags), moved every frame. */
const esc = function(s){ return String(s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

export const TAG_MAX = 12, TAG_LEN = 40, TAG_MORE = 80, TAG_TYPES = ['object3d', 'icon', 'image'];
export const TAG_LOOKS = [
  ['a', 'A Soft tag', { point: 'dot', box: 'square', fill: false, color: 'accent' }],
  ['b', 'B Filled', { point: 'ring', box: 'round', fill: true, color: 'accent' }],
  ['c', 'C Numbers', { point: 'number', box: 'none', fill: false, color: 'accent' }],
  ['d', 'D On a line', { point: 'dot', box: 'line', fill: false, color: 'fg' }],
  ['e', 'E Circle', { point: 'area', box: 'none', fill: false, color: 'accent' }],
  ['f', 'F Card', { point: 'ring', box: 'card', fill: false, color: 'accent' }]
];
export const TAG_CHOICES = [
  ['point', 'Point', [['dot', 'Dot'], ['ring', 'Ring'], ['area', 'Circle'], ['number', 'Number'], ['none', 'None']]],
  ['box', 'Box', [['square', 'Square'], ['round', 'Round'], ['line', 'Line'], ['card', 'Card'], ['none', 'No box']]],
  ['fill', 'Fill', [[false, 'Off'], [true, 'On']]],
  ['color', 'Color', [['accent', 'Accent'], ['fg', 'Text'], ['muted', 'Soft']]],
  ['circle', 'Circle size', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']]]
];
const CIRCLE = { s: 34, m: 54, l: 90 };
export function normTagStyle(s){
  s = s && typeof s === 'object' ? s : {};
  const out = {}, base = TAG_LOOKS[0][2];
  TAG_CHOICES.forEach(function(c){
    const k = c[0], def = k === 'circle' ? 'm' : base[k];
    out[k] = c[2].some(function(o){ return o[0] === s[k]; }) ? s[k] : def;
  });
  return out;
}
const frac = function(v, d){ v = +v; return isFinite(v) ? Math.max(-3, Math.min(4, Math.round(v * 1000) / 1000)) : d; };
const pair = function(a, d){ a = Array.isArray(a) ? a : []; return [frac(a[0], d[0]), frac(a[1], d[1])]; };
const line1 = function(t, n){ return String(t == null ? '' : t).replace(/[\r\n\t]+/g, ' ').slice(0, n); };
export function normTags(list){
  if (!Array.isArray(list)) return null;
  const out = list.slice(0, TAG_MAX).filter(function(t){ return t && typeof t === 'object'; }).map(function(t){
    const o = { t: line1(t.t, TAG_LEN), p: pair(t.p, [.5, .5]), q: pair(t.q, [1.1, .2]) };
    if (t.d) o.d = line1(t.d, TAG_MORE);
    if (Array.isArray(t.m) && t.m.length === 3 && t.m.every(function(v){ return typeof v === 'number' && isFinite(v) && Math.abs(v) < 1000; })){
      o.m = t.m.slice();
      if (Array.isArray(t.n) && t.n.length && t.n.length <= 8 && t.n.every(function(v){ return Number.isInteger(v) && v >= 0 && v < 5000; })) o.n = t.n.slice();
    }
    return o;
  });
  return out.length ? out : null;
}

const r1 = function(v){ return Math.round(v * 10) / 10; };
const at = function(P){ return 'left:' + r1(P[0]) + 'px;top:' + r1(P[1]) + 'px'; };
/* The line from the point (from the rim of a circle) to the words; under the word for "Line". */
function lineCSS(P, Q, s){
  const end = [Q[0], Q[1] + (s.box === 'line' ? 19 : 0)];
  let dx = end[0] - P[0], dy = end[1] - P[1], len = Math.hypot(dx, dy), x = P[0], y = P[1];
  if (s.point === 'area' && len){
    const r = Math.min(CIRCLE[s.circle], len);
    x += dx / len * r; y += dy / len * r; len -= r;
  }
  return 'left:' + r1(x) + 'px;top:' + r1(y) + 'px;width:' + r1(len) + 'px;transform:rotate(' + r1(Math.atan2(dy, dx) * 180 / Math.PI) + 'deg)';
}

/* The labels of one item, w by h slide px. points: where each point really is now ([u, v] per tag),
   for 3D points; a missing one uses the stored p. */
export function ownTagsHTML(props, w, h, points){
  const tags = props.tags; if (!tags || !tags.length) return '';
  const s = normTagStyle(props.tagStyle), num = s.point === 'number', size = s.point === 'area' ? CIRCLE[s.circle] * 2 : 0;
  return '<div class="u-own own-box-' + s.box + ' own-pt-' + s.point + (s.fill ? ' own-fill' : '') + '" style="--own:var(--t-' + s.color + ')">' + tags.map(function(t, i){
    const p = (points && points[i]) || t.p, P = [p[0] * w, p[1] * h], Q = [t.q[0] * w, t.q[1] * h];
    return (num ? '' : '<i class="own-l" data-ol="' + i + '" style="' + lineCSS(P, Q, s) + '"></i>') +
      (s.point === 'none' ? '' : '<i class="own-p" data-op="' + i + '" style="' + at(P) + (size ? ';width:' + size + 'px;height:' + size + 'px' : '') + '">' + (num ? i + 1 : '') + '</i>') +
      '<span class="own-t' + (t.t ? '' : ' own-empty') + '" data-ot="' + i + '" style="' + at(Q) + '">' + (num ? '<b>' + (i + 1) + '</b>' : '') + esc(t.t || 'Label ' + (i + 1)) +
      (s.box === 'card' && t.d ? '<small>' + esc(t.d) + '</small>' : '') + '</span>';
  }).join('') + '</div>';
}
/* Move the points, words and lines of a labels box already on screen. */
export function moveTags(box, props, w, h, points){
  if (!box || !props.tags) return;
  const s = normTagStyle(props.tagStyle);
  props.tags.forEach(function(t, i){
    const p = (points && points[i]) || t.p, P = [p[0] * w, p[1] * h], Q = [t.q[0] * w, t.q[1] * h];
    const d = box.querySelector('[data-op="' + i + '"]'), l = box.querySelector('[data-ol="' + i + '"]'), n = box.querySelector('[data-ot="' + i + '"]');
    if (d){ d.style.left = r1(P[0]) + 'px'; d.style.top = r1(P[1]) + 'px'; }
    if (n){ n.style.left = r1(Q[0]) + 'px'; n.style.top = r1(Q[1]) + 'px'; }
    if (l) l.style.cssText = lineCSS(P, Q, s);
  });
}

/* ---- Above a playing 3D object ---- */
const floats = {};
export function clearFloats(){ Object.keys(floats).forEach(function(k){ floats[k].el.remove(); delete floats[k]; }); }
/* el: the item on the slide (it has the .u-own box); points: where its labels' points are now. */
export function floatTags(key, el, props, points){
  const src = el && el.querySelector('.u-own'), gl = document.getElementById('gl');
  let f = floats[key];
  if (!src || !gl){ if (f){ f.el.remove(); delete floats[key]; } return; }
  if (!f || f.src !== src){
    if (f) f.el.remove();
    const layer = document.createElement('div'); layer.className = 'own-float';
    /* The theme's colors and fonts live on the slide page. */
    const page = el.closest('.us'); layer.setAttribute('style', (page && page.getAttribute('style')) || '');
    const box = src.cloneNode(true); layer.appendChild(box);
    gl.parentNode.insertBefore(layer, gl.nextSibling);
    f = floats[key] = { el: layer, src: src, box: box };
  }
  const r = el.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
  if (!w || !h) return;
  const st = f.el.style;
  st.zIndex = getComputedStyle(gl).zIndex;
  st.visibility = getComputedStyle(el).visibility;
  st.left = r.left + 'px'; st.top = r.top + 'px'; st.width = w + 'px'; st.height = h + 'px';
  st.transform = 'scale(' + (r.width / w) + ')';
  moveTags(f.box, props, w, h, points);
}
