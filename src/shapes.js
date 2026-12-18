/* Shapes beyond the rectangle, circle and line (after the coverage test of 29 Nov 2026, which found
   no triangle, star, arrow, dashed or thin line, so diagrams in 7 fields were hard to draw).
   Drawn as SVG at the item's own size, in a theme color role (never a free color):
   triangle, star (4 to 12 points), polygon (3 to 12 sides), arrow (a block arrow), arc (half a ring);
   any of them filled or outline only (stroke 1 to 40 px, solid or dashed); lines can be dashed and
   have arrowheads at the end or both ends. */
export const SHAPE_KINDS = [['rect', 'Rectangle'], ['circle', 'Circle'], ['line', 'Line'], ['triangle', 'Triangle'], ['star', 'Star'], ['polygon', 'Polygon'], ['arrow', 'Arrow'], ['arc', 'Arc']];
const r1 = function(v){ return Math.round(v * 10) / 10; };
/* Does this shape need SVG (otherwise the old div drawing is kept, so older decks look the same)? */
export function shapeNeedsSVG(p){
  if (p.kind === 'line') return !!(p.dash || (p.arrows && p.arrows !== 'none'));
  if (p.kind === 'rect' || p.kind === 'circle') return false;
  return true;
}
function poly(pts){ return pts.map(function(q){ return r1(q[0]) + ',' + r1(q[1]); }).join(' '); }
export function shapeSVG(it){
  const p = it.props, w = it.w, h = it.h, col = 'var(--t-' + p.fill + ')';
  const outline = p.style === 'outline' || p.kind === 'arc', sw = outline ? p.stroke : 0, m = sw / 2;
  const dash = p.dash ? ' stroke-dasharray="' + r1(Math.max(2, sw || h) * 2.4) + ' ' + r1(Math.max(2, sw || h) * 1.6) + '"' : '';
  const paint = outline ? 'fill="none" stroke-width="' + r1(sw) + '" stroke-linejoin="round" stroke-linecap="round" style="stroke:' + col + '"' + dash : 'style="fill:' + col + '"';
  const cx = w / 2, cy = h / 2, rx = w / 2 - m, ry = h / 2 - m;
  let shape = '', defs = '';
  if (p.kind === 'line'){
    /* A line's box is as thin as the line, so the drawing area is made taller around it (centered),
       or the arrowheads would be cut at the box's edge. */
    const t = Math.max(2, h), head = p.arrows && p.arrows !== 'none', H = Math.max(h, t * 6), ly = H / 2;
    /* Arrowheads are plain triangles (not SVG markers: the same slide is drawn in several places, so
       a marker's id would repeat and the browser would use a hidden copy). */
    const L = Math.max(10, t * 3.4), Wd = Math.max(9, t * 3), x0 = head && p.arrows === 'both' ? L * .8 : 0, x1 = head ? w - L * .8 : w;
    const tri = function(tip, dir){ return '<polygon points="' + poly([[tip, ly], [tip - dir * L, ly - Wd / 2], [tip - dir * L, ly + Wd / 2]]) + '" style="fill:' + col + '"/>'; };
    shape = '<line x1="' + r1(x0) + '" y1="' + r1(ly) + '" x2="' + r1(x1) + '" y2="' + r1(ly) + '" stroke-width="' + r1(t) + '" stroke-linecap="' + (p.dash || head ? 'butt' : 'round') + '" style="stroke:' + col + '"' +
      (p.dash ? ' stroke-dasharray="' + r1(t * 2.4) + ' ' + r1(t * 1.6) + '"' : '') + '/>' +
      (head ? tri(w, 1) + (p.arrows === 'both' ? tri(0, -1) : '') : '');
    return '<svg viewBox="0 0 ' + w + ' ' + r1(H) + '" width="100%" height="' + r1(H) + '" preserveAspectRatio="none" style="overflow:visible;display:block;position:absolute;left:0;top:50%;transform:translateY(-50%)" aria-hidden="true">' + shape + '</svg>';
  } else if (p.kind === 'rect'){
    shape = '<rect x="' + r1(m) + '" y="' + r1(m) + '" width="' + r1(w - sw) + '" height="' + r1(h - sw) + '" rx="' + r1(Math.min(p.radius, Math.min(w, h) / 2)) + '" ' + paint + '/>';
  } else if (p.kind === 'circle'){
    shape = '<ellipse cx="' + r1(cx) + '" cy="' + r1(cy) + '" rx="' + r1(rx) + '" ry="' + r1(ry) + '" ' + paint + '/>';
  } else if (p.kind === 'triangle'){
    shape = '<polygon points="' + poly([[cx, m * 1.6], [w - m * 1.6, h - m], [m * 1.6, h - m]]) + '" ' + paint + '/>';
  } else if (p.kind === 'polygon' || p.kind === 'star'){
    const n = p.kind === 'star' ? p.points : p.sides, pts = [], k = p.kind === 'star' ? 2 : 1;
    for (let i = 0; i < n * k; i++){
      const a = -Math.PI / 2 + i * Math.PI * 2 / (n * k), f = p.kind === 'star' && i % 2 ? .45 : 1;
      pts.push([cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]);
    }
    shape = '<polygon points="' + poly(pts) + '" ' + paint + '/>';
  } else if (p.kind === 'arrow'){
    const sh = h * .42, hx = w - Math.min(w * .42, h * .9);
    shape = '<polygon points="' + poly([[m, cy - sh / 2], [hx, cy - sh / 2], [hx, m], [w - m, cy], [hx, h - m], [hx, cy + sh / 2], [m, cy + sh / 2]]) + '" ' + paint + '/>';
  } else if (p.kind === 'arc'){
    shape = '<path d="M' + r1(m) + ' ' + r1(h - m) + 'A' + r1(rx) + ' ' + r1(h - sw) + ' 0 0 1 ' + r1(w - m) + ' ' + r1(h - m) + '" ' + paint + '/>';
  }
  return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="100%" preserveAspectRatio="none" style="overflow:visible;display:block" aria-hidden="true">' + (defs ? '<defs>' + defs + '</defs>' : '') + shape + '</svg>';
}
