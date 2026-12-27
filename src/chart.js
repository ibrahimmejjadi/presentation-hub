/* Charts on slides (feature 5 after Phase 4): bars, a line or a donut, drawn as SVG from the deck's
   theme colors, so they follow the theme like the rest of the slide. While presenting, a chart
   draws itself when its slide opens (styles.css: bars grow, the line runs, the donut fills); in
   the editor, the card pictures and exports it is shown finished.
   Data: up to 12 rows of a label and a number; a unit after the numbers (%, h, $...). Bars and
   the line handle negative numbers (a zero line); the donut uses sizes, so negatives count as 0. */
import { esc } from './store.js';

export const CHART_KINDS = [['bar', 'Bars'], ['line', 'Line'], ['donut', 'Donut']];
const r1 = function(v){ return Math.round(v * 10) / 10; };
export function fmtValue(v, unit){
  const n = r1(v), s = Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 1 });
  return (n < 0 ? '−' : '') + s + (unit || '');
}
/* A "nice" top for the grid: 1, 2, 2.5 or 5 times a power of 10. */
function nice(v){
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}
/* halo: a stroke in the slide's background color behind the letters, so a line or an area passing
   under a number never cuts through it (coverage test, 8 Dec 2026). */
const T = function(x, y, size, fill, text, anchor, weight, cls, font, halo){
  return '<text x="' + r1(x) + '" y="' + r1(y) + '" font-size="' + r1(size) + '" text-anchor="' + (anchor || 'middle') + '"' + (cls ? ' class="' + cls + '"' : '') +
    ' style="fill:' + fill + ';font-family:var(' + (font || '--t-fb') + ');font-weight:' + (weight || 400) + (halo ? ';paint-order:stroke;stroke:var(--t-bg);stroke-width:' + r1(size * .2) + 'px;stroke-linejoin:round' : '') + '">' + esc(text) + '</text>';
};
/* Text fitting (found by a coverage test, 29 Nov 2026: labels and numbers overlapped when the box
   was narrow or there were many bars). A character is about 0.56 of the font size wide. */
const EM = .56;
const fitSize = function(len, size, room, min){ return Math.max(min || 14, Math.min(size, room / Math.max(1, len * EM))); };
/* Donut slices: the accent, then steps of it toward the background and toward the text color, so
   neighbouring slices differ in lightness on every theme (on a beige theme the old mixes were five
   near-identical beiges: coverage test, 8 Dec 2026). */
const SLICE = ['var(--t-accent)', 'color-mix(in srgb,var(--t-accent) 45%,var(--t-bg))', 'color-mix(in srgb,var(--t-accent) 40%,var(--t-fg))',
  'color-mix(in srgb,var(--t-accent) 18%,var(--t-bg))', 'color-mix(in srgb,var(--t-accent) 70%,var(--t-bg))', 'color-mix(in srgb,var(--t-accent) 15%,var(--t-fg))'];

/* A smooth line through the points: each piece is a cubic curve whose handles follow the line
   from the point before to the point after (Catmull-Rom, tension 1/6), so it passes through every
   point; handles are kept inside their piece's height range so the curve never swings far past a
   value (it would suggest numbers that are not in the data). */
function smoothPath(pts){
  let d = 'M' + r1(pts[0][0]) + ' ' + r1(pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++){
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const lo = Math.min(p1[1], p2[1]), hi = Math.max(p1[1], p2[1]), cl = function(v){ return Math.max(lo, Math.min(hi, v)); };
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, cl(p1[1] + (p2[1] - p0[1]) / 6)], c2 = [p2[0] - (p3[0] - p1[0]) / 6, cl(p2[1] - (p3[1] - p1[1]) / 6)];
    d += 'C' + r1(c1[0]) + ' ' + r1(c1[1]) + ' ' + r1(c2[0]) + ' ' + r1(c2[1]) + ' ' + r1(p2[0]) + ' ' + r1(p2[1]);
  }
  return d;
}
export function chartSVG(it){
  const p = it.props, w = it.w, h = it.h, rows = p.rows.length ? p.rows : [{ l: '', v: 0 }];
  const col = 'var(--t-' + p.color + ')', fg = 'var(--t-fg)', mu = 'var(--t-muted)';
  let vf = Math.max(18, Math.min(64, h * .075));
  const lf = Math.max(16, Math.min(44, h * .058));
  let s = '';
  if (p.kind === 'donut'){
    const tot = rows.reduce(function(a, r){ return a + Math.max(0, r.v); }, 0) || 1;
    const R = Math.min(h * .4, w * .22), sw = R * .42, cx = R + sw / 2 + 4, cy = h / 2;
    let at = 0;
    s += '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(R) + '" fill="none" stroke-width="' + r1(sw) + '" style="stroke:color-mix(in srgb,var(--t-muted) 18%,transparent)"/>';
    rows.forEach(function(r, i){
      const part = Math.max(0, r.v) / tot * 100; if (!part) return;
      /* Each slice is a circle with a dash the size of its share, turned to where the last one ended. */
      s += '<circle class="ch-slice" pathLength="100" cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(R) + '" fill="none" stroke-width="' + r1(sw) +
        '" transform="rotate(' + r1(-90 + at * 3.6) + ' ' + r1(cx) + ' ' + r1(cy) + ')" style="stroke:' + SLICE[i % SLICE.length] + ';stroke-dasharray:' + r1(Math.max(0, part - .4)) + ' 100;--i:' + i + '"/>';
      at += part;
    });
    /* Legend: swatch, label and number on one line when they fit (the text is made smaller if needed,
       down to 14 px), otherwise the number goes under its label. */
    const lx = cx + R + sw / 2 + Math.max(40, w * .05), room = w - 4 - lx;
    const longest = Math.max.apply(null, rows.map(function(r){ return String(r.l).length + (p.values ? fmtValue(r.v, p.unit).length + 2 : 0); }));
    const lfl = fitSize(longest + 2.6 / EM, lf, room), two = p.values && longest * EM * lfl + lfl * 2.6 > room;
    const lft = two ? fitSize(Math.max.apply(null, rows.map(function(r){ return Math.max(String(r.l).length, fmtValue(r.v, p.unit).length); })) + 1.4 / EM, lf, room) : lfl;
    const rowH = Math.min(lft * (two ? 3.1 : 2.1), (h - 20) / rows.length);
    const ly = cy - rowH * rows.length / 2 + rowH / 2 - (two ? lft * .55 : 0);
    rows.forEach(function(r, i){
      const y = ly + i * rowH, val = fmtValue(r.v, p.unit);
      s += '<g class="ch-val" style="--i:' + i + '"><rect x="' + r1(lx) + '" y="' + r1(y - lft * .42) + '" width="' + r1(lft * .84) + '" height="' + r1(lft * .84) + '" rx="' + r1(lft * .2) + '" style="fill:' + SLICE[i % SLICE.length] + '"/>' +
        T(lx + lft * 1.4, y + lft * .36, lft, fg, r.l, 'start') +
        (p.values ? (two ? T(lx + lft * 1.4, y + lft * 1.5, lft, mu, val, 'start', 600, '', '--t-fd') : T(w - 4, y + lft * .36, lft, mu, val, 'end', 600, '', '--t-fd')) : '') + '</g>';
    });
    return '<svg class="ch ch-donut" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" aria-hidden="true">' + s + '</svg>';
  }
  /* Bars and line (after the coverage test of 29 Nov 2026: a second series, one highlighted row,
     and an axis that does not have to start at 0). Without those settings it draws as before. */
  /* The second series: the theme's text color softened, so it stays calm and is easy to tell from the accent. */
  const two = !!p.two, col2 = 'color-mix(in srgb,var(--t-fg) 62%,var(--t-muted))';
  const vals = rows.map(function(r){ return r.v; }).concat(two ? rows.map(function(r){ return r.v2 || 0; }) : []);
  let hi = Math.max.apply(null, vals), lo = Math.min.apply(null, vals);
  if (p.zero !== false){ hi = Math.max(0, hi); lo = Math.min(0, lo); }
  else { const pad = (hi - lo) * .15 || Math.abs(hi) * .1 || 1; lo = lo - pad; hi = hi + pad * .4; }
  /* Grid: a round step (1, 2, 2.5 or 5 times a power of 10) for about 4 lines. */
  let step = 0;
  if (p.grid){
    step = nice((hi - lo) / 4 || 1);
    hi = Math.ceil(hi / step - 1e-9) * step; lo = Math.floor(lo / step + 1e-9) * step;
  }
  if (hi === lo) hi = lo + 1;
  const base = lo > 0 ? lo : (hi < 0 ? hi : 0);
  const gw = p.grid ? lf * 3.4 : 0;
  /* Numbers and labels fit their slot (smaller text, down to 14 px); labels that still do not fit
     are shown one in every k, so they never run into each other. */
  const n0 = rows.length, slot0 = (w - gw) / n0;
  const vlen = Math.max.apply(null, vals.map(function(v){ return fmtValue(v, p.unit).length; }));
  vf = fitSize(vlen * 1.08, vf, slot0 * (two && p.kind !== 'line' ? Math.min(.62, h * .5 / slot0) / 2 * .98 : .92));
  /* One label much longer than the others is cut (…): it must not hide or shrink all of them. */
  const lens = rows.map(function(r){ return String(r.l).length; }), mid = lens.slice().sort(function(a, b){ return a - b; })[Math.floor((lens.length - 1) / 2)];
  /* Many long labels are cut too, so that at least every second one is shown. */
  const lmax = Math.min(Math.max(8, Math.floor(slot0 * 1.9 / (EM * 20))), Math.max.apply(null, lens.filter(function(k){ return k <= Math.max(8, mid * 2); })));
  /* Never smaller than 20 px (unreadable from a seat with many rows): crowded labels are shown one in every few instead. */
  const lfb = fitSize(lmax, lf, slot0 * .95, Math.min(lf, 20)), every = Math.max(1, Math.ceil(lmax * EM * lfb / (slot0 * .95)));
  const room = Math.max(3, Math.floor(slot0 * every * .95 / (EM * lfb))), short = function(t){ t = String(t); return t.length > Math.max(room, lmax) ? t.slice(0, Math.max(room, lmax) - 1).trim() + '…' : t; };
  /* A legend line for two series, above the chart. */
  const leg = two ? lf * 1.6 : 0;
  if (two){
    const names = [p.names[0] || 'Series 1', p.names[1] || 'Series 2'];
    /* Made smaller when it would be wider than the chart (it ran past the slide's edge). */
    const need = function(f){ return names.reduce(function(a, nm){ return a + f * 2.2 + nm.length * EM * f * .85; }, 0); };
    const lg = need(lf) > w - gw ? Math.max(14, lf * (w - gw) / need(lf)) : lf;
    let lx = gw;
    names.forEach(function(nm, k){
      s += '<rect x="' + r1(lx) + '" y="' + r1(lf * .25) + '" width="' + r1(lg * .8) + '" height="' + r1(lg * .8) + '" rx="' + r1(lg * .2) + '" style="fill:' + (k ? col2 : col) + '"/>' + T(lx + lg * 1.2, lf * .95, lg * .85, fg, nm, 'start');
      lx += lg * 2.2 + nm.length * EM * lg * .85;
    });
  }
  /* Room above for the values of positive bars, and below the lowest bar for a negative value. */
  const top = leg + (p.values ? vf * 1.7 : vf * .6), bottom = h - lf * 2.1 - (p.values && lo < 0 && base === 0 ? vf * 1.6 : 0), x0 = gw, x1 = w;
  const Y = function(v){ return top + (hi - v) / (hi - lo) * (bottom - top); };
  const n = rows.length, slot = (x1 - x0) / n;
  if (p.grid){
    for (let v = lo; v <= hi + step / 2; v += step){
      const y = Y(v);
      s += '<line x1="' + r1(x0) + '" x2="' + r1(x1) + '" y1="' + r1(y) + '" y2="' + r1(y) + '" stroke-width="2" style="stroke:color-mix(in srgb,var(--t-muted) 22%,transparent)"/>' +
        T(x0 - lf * .5, y + lf * .34, lf * .8, mu, fmtValue(v, p.unit), 'end');
    }
  }
  const z = Y(base);
  if ((lo < 0 && base === 0) || !p.grid) s += '<line x1="' + r1(x0) + '" x2="' + r1(x1) + '" y1="' + r1(z) + '" y2="' + r1(z) + '" stroke-width="3" style="stroke:color-mix(in srgb,var(--t-muted) 45%,transparent)"/>';
  /* The highlighted row (hl, 1 to n): the others are drawn fainter. */
  const dim = function(i){ return p.hl && p.hl !== i + 1 ? ';opacity:.38' : ''; };
  if (p.kind === 'line'){
    const series = two ? [rows.map(function(r){ return r.v; }), rows.map(function(r){ return r.v2 || 0; })] : [rows.map(function(r){ return r.v; })];
    series.forEach(function(sv, k){
      const c = k ? col2 : col, pts = sv.map(function(v, i){ return [x0 + slot * (i + .5), Y(v)]; });
      const d = p.smooth ? smoothPath(pts) : pts.map(function(q, i){ return (i ? 'L' : 'M') + r1(q[0]) + ' ' + r1(q[1]); }).join('');
      if (!two) s += '<path class="ch-area" d="' + d + 'L' + r1(pts[n - 1][0]) + ' ' + r1(z) + 'L' + r1(pts[0][0]) + ' ' + r1(z) + 'Z" style="fill:color-mix(in srgb,' + c + ' 16%,transparent)"/>';
      s += '<path class="ch-line" pathLength="1" d="' + d + '" fill="none" stroke-width="' + r1(Math.max(5, h * .011)) + '" stroke-linecap="round" stroke-linejoin="round" style="stroke:' + c + '"/>';
      pts.forEach(function(q, i){
        const above = !two || k === 0 ? sv[i] >= (two ? (series[1][i]) : -Infinity) : sv[i] > series[0][i];
        /* With a highlight, only the other dots fade; their numbers stay readable (at .38 they were lost). */
        const faded = p.hl && p.hl !== i + 1;
        s += '<g class="ch-val" style="--i:' + i + '"><circle cx="' + r1(q[0]) + '" cy="' + r1(q[1]) + '" r="' + r1(Math.max(7, h * .016) * (p.hl === i + 1 ? 1.5 : 1)) + '" style="fill:' + c + ';stroke:var(--t-bg);stroke-width:4' + (faded ? ';opacity:.38' : '') + '"/>' +
          (p.values ? '<g' + (faded ? ' style="opacity:.72"' : '') + '>' + T(q[0], sv[i] < base || !above ? q[1] + vf * 1.25 : q[1] - vf * .6, vf, k ? mu : fg, fmtValue(sv[i], p.unit), 'middle', 700, '', '--t-fd', true) + '</g>' : '') + '</g>';
      });
    });
  } else {
    const bw = Math.min(slot * .62, h * .5), each = two ? bw / 2 : bw;
    rows.forEach(function(r, i){
      const cx = x0 + slot * (i + .5);
      (two ? [r.v, r.v2 || 0] : [r.v]).forEach(function(v, k){
        const bx = two ? cx - bw / 2 + k * each : cx - bw / 2, y = Y(Math.max(base, v)), yb = Y(Math.min(base, v)), bh = Math.max(2, yb - y);
        s += '<rect class="ch-bar' + (v < base ? ' neg' : '') + '" x="' + r1(bx + (two ? 2 : 0)) + '" y="' + r1(y) + '" width="' + r1(each - (two ? 4 : 0)) + '" height="' + r1(bh) + '" rx="' + r1(Math.min(12, each * .12)) + '" style="fill:' + (k ? col2 : col) + ';--i:' + i + dim(i) + '"/>';
        if (p.values) s += '<g class="ch-val" style="--i:' + i + dim(i) + '">' + T(bx + each / 2, v < base ? yb + vf * 1.15 : y - vf * .45, vf, fg, fmtValue(v, p.unit), 'middle', 700, '', '--t-fd') + '</g>';
      });
    });
  }
  rows.forEach(function(r, i){ if (i % every === 0) s += T(x0 + slot * (i + .5), h - lf * .55, lfb, p.hl === i + 1 ? fg : mu, short(r.l), 'middle', p.hl === i + 1 ? 700 : 400); });
  return '<svg class="ch ch-' + p.kind + '" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" aria-hidden="true">' + s + '</svg>';
}
