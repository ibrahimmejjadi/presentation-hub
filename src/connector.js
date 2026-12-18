import { esc } from './store.js';
/* Connector arrows that stay attached (after the coverage test of 29 Nov 2026: every diagram in 8
   fields was drawn with lines placed and turned one by one, 15 to 50 shapes a slide).
   A connector joins two items by their ids: { type: 'connector', props: { from, to, path, arrows,
   dash, width, color } }. It is drawn from the edge of one box to the edge of the other, so when
   either box moves, the arrow follows. path: 'straight', or 'elbow' (right angles). While
   presenting, a solid connector draws itself when its slide opens (styles.css).
   Its own x, y, w, h are only its outline (kept up to date by syncConnectors, for the editor's frame). */
const r1 = function(v){ return Math.round(v * 10) / 10; };
const GAP = 10;
function center(b){ return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }
/* Where the ray from a box's center towards a point leaves the box (plus a small gap). */
function edgeToward(b, tx, ty){
  const c = center(b), dx = tx - c.x, dy = ty - c.y;
  if (!dx && !dy) return c;
  const k = Math.min(dx ? (b.w / 2) / Math.abs(dx) : Infinity, dy ? (b.h / 2) / Math.abs(dy) : Infinity), len = Math.hypot(dx, dy);
  return { x: c.x + dx * k + dx / len * GAP, y: c.y + dy * k + dy / len * GAP };
}
/* The connector's points, or null when one of its ends is missing. */
export function connPoints(it, items){
  const a = items.find(function(i){ return i.id === it.props.from; }), b = items.find(function(i){ return i.id === it.props.to; });
  if (!a || !b || a === b) return null;
  const ca = center(a), cb = center(b);
  if (it.props.path === 'elbow'){
    /* Leave by the sides when the boxes are further apart across than up and down, otherwise by
       the bottom / top (measured as the empty space between the boxes, not their centers). */
    const gapX = Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w), gapY = Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h);
    /* When one box's middle lies inside the other's span, one straight line at that place needs no
       bend (a Z-shaped detour was drawn from a timeline dot to the card right under it: coverage
       test, 8 Dec 2026). */
    const within = function(v, lo, len){ return v >= lo + GAP && v <= lo + len - GAP; };
    if (gapX >= gapY){
      const sx = cb.x > ca.x ? 1 : -1, ax = ca.x + sx * (a.w / 2 + GAP), bx = cb.x - sx * (b.w / 2 + GAP);
      const y = within(ca.y, b.y, b.h) ? ca.y : (within(cb.y, a.y, a.h) ? cb.y : null);
      if (y != null) return [{ x: ax, y: y }, { x: bx, y: y }];
      const p0 = { x: ax, y: ca.y }, p3 = { x: bx, y: cb.y }, mx = (p0.x + p3.x) / 2;
      return [p0, { x: mx, y: p0.y }, { x: mx, y: p3.y }, p3];
    }
    const sy = cb.y > ca.y ? 1 : -1, ay = ca.y + sy * (a.h / 2 + GAP), by = cb.y - sy * (b.h / 2 + GAP);
    const x = within(ca.x, b.x, b.w) ? ca.x : (within(cb.x, a.x, a.w) ? cb.x : null);
    if (x != null) return [{ x: x, y: ay }, { x: x, y: by }];
    const p0 = { x: ca.x, y: ay }, p3 = { x: cb.x, y: by }, my = (p0.y + p3.y) / 2;
    return [p0, { x: p0.x, y: my }, { x: p3.x, y: my }, p3];
  }
  const p0 = edgeToward(a, cb.x, cb.y), p1 = edgeToward(b, ca.x, ca.y);
  /* Several straight connectors between the same two items run side by side, 30 px apart, instead
     of on one line (coverage test round 2: "motion de censure" and "dissolution" overlapped). */
  const pair = items.filter(function(i){ return i.type === 'connector' && (i.props.path || 'straight') === 'straight' &&
    ((i.props.from === it.props.from && i.props.to === it.props.to) || (i.props.from === it.props.to && i.props.to === it.props.from)); })
    .sort(function(x, y){ return x.id < y.id ? -1 : 1; });
  if (pair.length > 1){
    /* The side is measured on the pair in one fixed order, so two arrows in opposite directions do not swap sides. */
    const flip = it.props.from > it.props.to ? -1 : 1, dx = (p1.x - p0.x) * flip, dy = (p1.y - p0.y) * flip, l = Math.hypot(dx, dy) || 1;
    const k = (pair.indexOf(it) - (pair.length - 1) / 2) * 30, ox = -dy / l * k, oy = dx / l * k;
    return [{ x: p0.x + ox, y: p0.y + oy }, { x: p1.x + ox, y: p1.y + oy }];
  }
  return [p0, p1];
}
function bboxOf(pts, pad){
  const xs = pts.map(function(p){ return p.x; }), ys = pts.map(function(p){ return p.y; });
  const x = Math.min.apply(null, xs) - pad, y = Math.min.apply(null, ys) - pad;
  return { x: x, y: y, w: Math.max.apply(null, xs) + pad - x, h: Math.max.apply(null, ys) + pad - y };
}
/* Keep every connector's outline (x, y, w, h) on its line, after boxes moved. */
export function syncConnectors(slide){
  if (!slide || !slide.items) return;
  slide.items.forEach(function(it){
    if (it.type !== 'connector') return;
    const pts = connPoints(it, slide.items); if (!pts) return;
    const b = bboxOf(pts, Math.max(8, it.props.width * 2));
    it.x = Math.round(b.x); it.y = Math.round(b.y); it.w = Math.max(8, Math.round(b.w)); it.h = Math.max(8, Math.round(b.h));
  });
}
export function connectorHTML(it, items, anim){
  const p = it.props, pts = connPoints(it, items);
  if (!pts) return '';
  const t = p.width, pad = Math.max(24, t * 4), b = bboxOf(pts, pad), col = 'var(--t-' + p.color + ')';
  /* Between boxes that are very close, the arrowheads are made smaller so some line still shows
     (only the heads showed: coverage test, 8 Dec 2026). */
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  const heads0 = (p.arrows === 'end' ? 1 : p.arrows === 'both' ? 2 : 0), L0 = Math.max(14, t * 3.6), k = heads0 && len < L0 * heads0 * 2.2 ? Math.max(.45, len / (L0 * heads0 * 2.2)) : 1;
  const L = L0 * k, Wd = Math.max(12, t * 3.2) * k;
  /* Pull the line back under each arrowhead, so its square end does not show past the tip. */
  const q = pts.map(function(o){ return { x: o.x - b.x, y: o.y - b.y }; });
  const back = function(i, j){ const dx = q[i].x - q[j].x, dy = q[i].y - q[j].y, l = Math.hypot(dx, dy) || 1; return { x: q[i].x - dx / l * L * .7, y: q[i].y - dy / l * L * .7 }; };
  const line = q.slice();
  if (p.arrows === 'end' || p.arrows === 'both') line[line.length - 1] = back(q.length - 1, q.length - 2);
  if (p.arrows === 'both') line[0] = back(0, 1);
  const d = line.map(function(o, i){ return (i ? 'L' : 'M') + r1(o.x) + ' ' + r1(o.y); }).join('');
  const head = function(i, j){
    const tip = q[i], dx = tip.x - q[j].x, dy = tip.y - q[j].y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    const bx = tip.x - ux * L, by = tip.y - uy * L;
    return '<polygon class="cn-head" points="' + r1(tip.x) + ',' + r1(tip.y) + ' ' + r1(bx - uy * Wd / 2) + ',' + r1(by + ux * Wd / 2) + ' ' + r1(bx + uy * Wd / 2) + ',' + r1(by - ux * Wd / 2) + '" style="fill:' + col + '"/>';
  };
  const heads = (p.arrows === 'end' || p.arrows === 'both' ? head(q.length - 1, q.length - 2) : '') + (p.arrows === 'both' ? head(0, 1) : '');
  /* The label (design pass, 9 Dec 2026): a small pill on the middle of the path, in the slide's
     background color so the line seems to pass behind it (an arrow could not carry a text: the
     coverage test cut arrows in two around a text item). */
  let label = '';
  if (p.label){
    /* Arrows running side by side (the same two items) put their labels at different points along
       the way, so the labels never cover each other. */
    const twins = items.filter(function(i){ return i.type === 'connector' && i.props.label && (i.props.path || 'straight') === 'straight' &&
      ((i.props.from === p.from && i.props.to === p.to) || (i.props.from === p.to && i.props.to === p.from)); }).sort(function(x, y){ return x.id < y.id ? -1 : 1; });
    const along = twins.length > 1 && p.path === 'straight' ? .3 + .4 * twins.indexOf(it) / (twins.length - 1) : .5;
    let half = 0; for (let i = 1; i < q.length; i++) half += Math.hypot(q[i].x - q[i - 1].x, q[i].y - q[i - 1].y); half *= it.props.from > it.props.to ? 1 - along : along;
    let mx = q[0].x, my = q[0].y;
    for (let i = 1; i < q.length; i++){
      const sl = Math.hypot(q[i].x - q[i - 1].x, q[i].y - q[i - 1].y);
      if (half <= sl){ const f = sl ? half / sl : 0; mx = q[i - 1].x + (q[i].x - q[i - 1].x) * f; my = q[i - 1].y + (q[i].y - q[i - 1].y) * f; break; }
      half -= sl;
    }
    label = '<span class="cn-label" style="left:' + r1(mx) + 'px;top:' + r1(my) + 'px;color:var(--t-' + (p.color === 'muted' ? 'fg' : p.color) + ')">' + esc(p.label) + '</span>';
  }
  /* Flow (night of 9 to 10 Dec 2026): three small dots keep travelling along the path from start to
     end, about 260 px a second, so a process diagram shows its direction and movement (blood, a
     packet, steps); the coverage test found no way to move anything along a path. SVG animateMotion
     on the same path; still in a still picture (a dot shows where it is). */
  let flow = '';
  if (p.flow){
    let len = 0; for (let i = 1; i < line.length; i++) len += Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y);
    const dur = Math.max(1.2, len / 260), rr = Math.max(5, t * 1.6);
    for (let k = 0; k < 3; k++) flow += '<circle class="cn-dot" r="' + r1(rr) + '" style="fill:' + col + '"><animateMotion dur="' + r1(dur) + 's" begin="' + r1(-k * dur / 3) + 's" repeatCount="indefinite" path="' + d + '"/></circle>';
  }
  return '<div class="u-item u-conn' + (anim ? ' u-anim' : '') + (p.dash ? '' : ' draw') + '" data-item="' + it.id + '" style="left:' + r1(b.x) + 'px;top:' + r1(b.y) + 'px;width:' + r1(b.w) + 'px;height:' + r1(b.h) + 'px">' +
    '<svg viewBox="0 0 ' + r1(b.w) + ' ' + r1(b.h) + '" width="100%" height="100%" aria-hidden="true">' +
    '<path class="cn-hit" d="' + d + '" fill="none" stroke="transparent" stroke-width="' + r1(Math.max(18, t * 4)) + '"/>' +
    /* pathLength 1 lets a solid line draw itself; a dashed one keeps real pixel dashes instead. */
    '<path class="cn-line"' + (p.dash ? '' : ' pathLength="1"') + ' d="' + d + '" fill="none" stroke-width="' + r1(t) + '" stroke-linejoin="round" style="stroke:' + col + '"' + (p.dash ? ' stroke-dasharray="' + r1(t * 2.6) + ' ' + r1(t * 1.8) + '"' : '') + '/>' + heads + flow + '</svg>' + label + '</div>';
}
