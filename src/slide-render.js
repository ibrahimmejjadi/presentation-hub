/* Draws one of your own slides (deck format v1, see store.js) as HTML on a 1920x1080 page.
   The same renderer is used by the editor canvas, the slide strip and, in Phase D, present mode,
   so a slide always looks the same everywhere.
   Colors come from the deck theme as CSS variables; slides only ever refer to theme roles
   (fg, muted, accent, surface), so changing the theme restyles every slide. */
import { esc } from './store.js';
import { THEMES, themeLook, themeD3, themeIsDark } from './themes.js';
import { iconSVG, iconLabel } from './icons.js';
import { partsOf } from './parts.js';
import { objectStill, objectStillAnchors, objectProject } from './engine.js';
import { ownTagsHTML } from './tags.js';
import { OBJECT_BY_ID, objectView } from './objects.js';
import { assetURL, assetMeta } from './assets.js';
import { codeHTML, LANG_NAME } from './code.js';
import { chartSVG } from './chart.js';
import { shapeNeedsSVG, shapeSVG } from './shapes.js';
import { connectorHTML } from './connector.js';

/* Hint text shown in empty fields, only while editing. */
const PLACEHOLDER = {
  FR: { eyebrow: 'Sujet ou module', title: 'Titre', subtitle: 'Sous-titre', point: 'Point', text: 'Texte' },
  EN: { eyebrow: 'Topic or module', title: 'Title', subtitle: 'Subtitle', point: 'Point', text: 'Text' }
};
export const LAYOUT_INFO = [
  { id: 'cover', label: 'Cover' },
  { id: 'title-points', label: 'Title + points' },
  { id: 'statement', label: 'Statement' },
  { id: 'end', label: 'End' },
  { id: 'blank', label: 'Blank' }
];

function lines(s){ return esc(s).replace(/\n/g, '<br>'); }
/* A gradient title is made for the theme's own colors: changing the text or accent color turns it
   back into a plain title in the chosen color. */
function gradTitle(t, L){ const p = THEMES[t.preset]; return L && L.grad && t.fg === p.fg && t.accent === p.accent; }
export function themeStyle(t){
  const L = themeLook(t);
  return (L ? Object.keys(L.vars).map(function(k){ return k + ':' + L.vars[k] + ';'; }).join('') : '') + '--t-bg:' + t.bg + ';--t-surface:' + t.surface + ';--t-fg:' + t.fg + ';--t-muted:' + t.muted + ';--t-accent:' + t.accent +
    ";--t-fd:'" + t.fontDisplay + "',system-ui,sans-serif;--t-fb:'" + t.fontBody + "',system-ui,sans-serif";
}

/* field(): one template text. data-f names the field so the editor can find and edit it (B3). */
function field(tag, cls, name, value, ph, editing, block){
  const empty = !value;
  if (empty && !editing) return '';
  return '<' + tag + ' class="' + cls + (empty ? ' u-ph' : '') + '"' + (block || '') + ' data-f="' + name + '"' + (empty ? ' data-ph="' + esc(ph) + '"' : '') + '>' + lines(value) + '</' + tag + '>';
}

/* Your own place, width and look for a template block (store.js, normFmt), as inline style. The block
   stays in the layout and is only shifted from its place, so the other texts do not jump. */
export function fmtStyle(f, key){
  if (!f) return '';
  let c = f.x || f.y ? 'position:relative;left:' + (f.x || 0) + 'px;top:' + (f.y || 0) + 'px;' : '';
  if (f.w) c += 'width:' + f.w + 'px;max-width:none;';
  if (key === 'rule') return c + (f.color ? 'background:var(--t-' + f.color + ');' : '');
  if (f.align) c += 'text-align:' + f.align + ';';
  if (f.font) c += 'font-family:' + (f.font === 'mono' ? 'var(--f-mono)' : 'var(--t-f' + f.font.charAt(0) + ')') + ';';
  if (key === 'points') return c + (f.size ? '--p-size:' + f.size + 'px;--p-dash:' + Math.round(22 + f.size * .7 - 2) + 'px;' : '') + (f.weight ? 'font-weight:' + f.weight + ';' : '') + (f.color ? '--p-color:var(--t-' + f.color + ');' : '');
  return c + (f.size ? 'font-size:' + f.size + 'px;' : '') + (f.weight ? 'font-weight:' + f.weight + ';' : '') + (f.color ? 'color:var(--t-' + f.color + ');' : '');
}

function itemHTML(it, theme){
  const p = it.props, box = 'left:' + it.x + 'px;top:' + it.y + 'px;width:' + it.w + 'px;height:' + it.h + 'px;' + (it.rot ? 'transform:rotate(' + it.rot + 'deg);' : '');
  if (it.type === 'text'){
    return '<div class="u-item u-text u-f-' + p.font + (it.anim ? ' u-anim' : '') + '" data-item="' + it.id + '" style="' + box + 'font-size:' + p.size + 'px;font-weight:' + p.weight + ';text-align:' + p.align + ';color:var(--t-' + p.color + ')">' + lines(p.text) + '</div>';
  }
  if (it.type === 'shape'){
    if (shapeNeedsSVG(p) || p.style === 'outline') return '<div class="u-item u-shape u-shape-svg' + (it.anim ? ' u-anim' : '') + '" data-item="' + it.id + '" style="' + box + '">' + shapeSVG(it) + '</div>';
    const r = p.kind === 'circle' ? '50%' : (p.kind === 'line' ? '999px' : p.radius + 'px');
    return '<div class="u-item u-shape' + (it.anim ? ' u-anim' : '') + '" data-item="' + it.id + '" style="' + box + 'border-radius:' + r + ';background:var(--t-' + p.fill + ')"></div>';
  }
  if (it.type === 'image'){
    const url = assetURL(p.asset), m = assetMeta(p.asset);
    /* Fit: the corners are rounded on the picture itself, not on the empty part of its box. */
    let cut = '';
    if (p.fit === 'contain' && p.radius && m && m.w && m.h){ const k = Math.min(it.w / m.w, it.h / m.h), dx = Math.max(0, (it.w - m.w * k) / 2), dy = Math.max(0, (it.h - m.h * k) / 2); cut = ';clip-path:inset(' + dy.toFixed(1) + 'px ' + dx.toFixed(1) + 'px round ' + p.radius + 'px)'; }
    if (url) return '<div class="u-item u-img' + (it.anim ? ' u-anim' : '') + (p.tags ? ' has-own' : '') + '" data-item="' + it.id + '" style="' + box + 'border-radius:' + p.radius + 'px"><img src="' + url + '" alt="" draggable="false" style="object-fit:' + p.fit + ';opacity:' + (p.opacity / 100) + cut + '">' + ownTagsHTML(p, it.w, it.h) + '</div>';
    return '<div class="u-item u-img u-img-missing' + (it.anim ? ' u-anim' : '') + '" data-item="' + it.id + '" style="' + box + 'border-radius:' + p.radius + 'px"><span>Image not found</span></div>';
  }
  if (it.type === 'code'){
    const bar = p.frame === 'window' ? '<div class="u-code-bar"><i></i><i></i><i></i><span>' + esc(LANG_NAME[p.lang] || '') + '</span></div>' : '';
    return '<div class="u-item u-code u-code-' + p.frame + (p.lines ? ' u-code-ln' : '') + (it.anim ? ' u-anim' : '') + '" data-item="' + it.id + '" style="' + box + 'font-size:' + p.size + 'px">' + bar + '<pre class="u-code-body"><code>' + codeHTML(p) + '</code></pre></div>';
  }
  if (it.type === 'video'){
    const vu = assetURL(p.asset), cls = 'u-item u-video' + (it.anim ? ' u-anim' : '');
    if (!vu) return '<div class="' + cls + ' u-img-missing" data-item="' + it.id + '" style="' + box + 'border-radius:' + p.radius + 'px"><span>Video not found</span></div>';
    return '<div class="' + cls + '" data-item="' + it.id + '" data-start="' + p.start + '" style="' + box + 'border-radius:' + p.radius + 'px"><video src="' + vu + '#t=0.1" preload="metadata" playsinline' + (p.loop ? ' loop' : '') + (p.sound ? '' : ' muted') + ' style="object-fit:' + p.fit + '"></video><span class="u-vbadge">Video · ' + (p.start === 'open' ? 'plays when the slide opens' : 'click or V to play') + '</span></div>';
  }
  if (it.type === 'icon') return '<div class="u-item u-icon' + (it.anim ? ' u-anim' : '') + '" data-item="' + it.id + '" role="img" aria-label="' + esc(iconLabel(p.name)) + '" style="' + box + 'color:var(--t-' + p.color + ')">' + iconSVG(p.name) + ownTagsHTML(p, it.w, it.h) + '</div>';
  if (it.type === 'chart') return '<div class="u-item u-chart' + (it.anim ? ' u-anim' : '') + '" data-item="' + it.id + '" style="' + box + '">' + chartSVG(it) + '</div>';
  /* 3D objects: a still picture of the object at its rest pose, in the theme color (the live
     animation is drawn by the engine on top when presenting, or with Play in the editor). The
     picture is rendered at about half the slide size and cached, so it stays light. */
  const def = OBJECT_BY_ID[p.kind];
  if (def){
    const sw = Math.max(40, Math.min(800, Math.round(it.w / 2 / 40) * 40)), sh = Math.max(40, Math.round(sw * it.h / it.w));
    const url = objectStill(p.kind, theme[p.color] || theme.accent, sw, sh, themeD3(theme), themeIsDark(theme), objectView(p), p.parts, p.labels);
    if (url){
      /* Your labels (0.7.0): one tag per labelled part, placed at that part's anchor in the still
         picture; while the object plays, the engine moves them (placeTags). */
      let tags = '';
      if (p.labels){
        const an = objectStillAnchors(p.kind, theme[p.color] || theme.accent, sw, sh, themeD3(theme), themeIsDark(theme), objectView(p), p.parts, p.labels) || [];
        tags = tagsHTML(p.labels, an, it.w, it.h);
      }
      return '<div class="u-item u-obj has-still' + (tags ? ' has-tags' : '') + '" data-item="' + it.id + '" style="' + box + '"><img src="' + url + '" alt="3D object: ' + esc(def.name) + (p.kind === 'icon3d' ? ', ' + esc(iconLabel(partsOf(p.kind, p.parts).icon)) : '') + '" draggable="false">' + tags + ownObjHTML(it, theme) + '</div>';
    }
  }
  return '<div class="u-item u-obj" data-item="' + it.id + '" style="' + box + '"><span>3D · ' + esc(def ? def.name : p.kind) + '</span></div>';
}

/* renderSlide(deck, slide, { editing }) -> HTML for a .us page (1920x1080, not scaled). */
/* A theme's footer (title left, number right) is left out when an item lies on it: half of it showed. */
function footCovered(s){
  const w = 1920 - 125, c = s.content;
  /* The layout's own text, when there is so much of it that it reaches down to the footer. */
  if (s.layout === 'title-points'){
    const lines = function(t, per){ return Math.max(1, Math.ceil(String(t || '').length / per)); };
    const pts = c.points.filter(Boolean);
    if (lines(c.title, 34) * 100 + pts.reduce(function(a, p){ return a + lines(p, 62) * 68 + 20; }, 0) > 800) return true;
  }
  return s.items.some(function(i){
    if (i.type === 'connector') return false;
    const h = i.type === 'text' ? Math.min(i.h, 40) : i.h;
    return i.y < 1026 && i.y + h > 990 && ((i.x < 700 && i.x + i.w > 125) || (i.x < w && i.x + i.w > w - 140));
  });
}
export function renderSlide(deck, s, opt){
  const editing = !!(opt && opt.editing), ph = PLACEHOLDER[deck.lang] || PLACEHOLDER.FR, c = s.content, F = (s.fmt && s.fmt[s.layout]) || {}, tfx = (s.titleFx ? ' u-tfx' : '') + (F.title && F.title.color ? ' u-fc' : '');
  const B = function(key){ const st = fmtStyle(F[key], key); return ' data-fb="' + key + '"' + (st ? ' style="' + st + '"' : ''); };
  let h = '';
  if (s.layout === 'cover'){
    h = field('p', 'u-eb', 'eyebrow', c.eyebrow, ph.eyebrow, editing, B('eyebrow')) + field('h1', 'u-h1' + tfx, 'title', c.title, ph.title, editing, B('title')) +
      field('p', 'u-lead', 'subtitle', c.subtitle, ph.subtitle, editing, B('subtitle')) + (F.rule && F.rule.off ? '' : '<div class="u-rule"' + B('rule') + '></div>');
  } else if (s.layout === 'title-points'){
    const pts = c.points.length ? c.points : (editing ? [''] : []);
    h = field('h2', 'u-h2' + tfx, 'title', c.title, ph.title, editing, B('title')) +
      (pts.length ? '<ul class="u-pts"' + B('points') + '>' + pts.map(function(x, i){ return field('li', 'u-pt', 'points.' + i, x, ph.point + ' ' + (i + 1), editing); }).join('') + '</ul>' : '');
  } else if (s.layout === 'statement'){
    h = field('h1', 'u-h1 u-statement' + tfx, 'title', c.title, ph.title, editing, B('title')) + field('p', 'u-lead', 'subtitle', c.subtitle, ph.subtitle, editing, B('subtitle'));
  } else if (s.layout === 'end'){
    h = field('h1', 'u-h1 u-end' + tfx, 'title', c.title, ph.title, editing, B('title')) + field('p', 'u-lead', 'subtitle', c.subtitle, ph.subtitle, editing, B('subtitle'));
  }
  const center = s.layout === 'statement' || s.layout === 'end';
  /* Full themes add a background wash, a frame, a card around the text and a footer. */
  const L = themeLook(deck.theme), n = deck.slides.indexOf(s) + 1;
  const cls = L ? ' u-look' + (L.card ? ' u-card' : '') + (gradTitle(deck.theme, L) ? ' u-grad' : '') + (s.items.some(function(i){ return i.type === 'object3d' || i.x >= 1000; }) ? ' u-has3d' : '') : '';
  const under = L ? '<div class="u-wash"></div>' + (L.frame ? '<div class="u-frame"></div>' : '') +
    (L.foot && !footCovered(s) ? '<div class="u-foot"><span>' + esc(deck.title) + '</span><span>' + String(n).padStart(2, '0') + ' / ' + String(deck.slides.length).padStart(2, '0') + '</span></div>' : '') : '';
  return '<div class="us u-' + s.layout + (center ? ' u-center' : '') + cls + (editing ? ' u-editing' : '') + '" style="' + themeStyle(deck.theme) + '">' + under +
    '<div class="u-flow">' + h + '</div>' +
    /* Connectors are drawn first, under the boxes they join. */
    s.items.filter(function(it){ return it.type === 'connector'; }).map(function(it){ return connectorHTML(it, s.items, it.anim); }).join('') +
    s.items.filter(function(it){ return it.type !== 'connector'; }).map(function(it){
      const t = itemHTML(it, deck.theme);
      /* In the editor, an item that waits for a click shows its number (styles.css). */
      return editing && it.click ? t.replace('data-item="', 'data-click="' + it.click + '" data-item="') : t;
    }).join('') + '</div>';
}

/* A slide that fills the width of its container (16:9), for cards whose size depends on the
   window. fitBoxes() scales it to the container; a ResizeObserver keeps it right when the
   window or the layout changes (and when a hidden page is shown again). */
export function slideBoxFit(deck, s){
  return '<div class="u-box u-fit" style="background:' + deck.theme.bg + '">' + renderSlide(deck, s) + '</div>';
}
let fitRO = null;
function fitOne(box){
  const us = box.querySelector('.us'), w = box.clientWidth;
  if (us && w){ us.style.transform = 'scale(' + (w / 1920) + ')'; us.style.visibility = 'visible'; }
}
export function fitBoxes(root){
  if (!fitRO && window.ResizeObserver) fitRO = new ResizeObserver(function(es){ es.forEach(function(e){ fitOne(e.target); }); });
  (root || document).querySelectorAll('.u-fit').forEach(function(b){ fitOne(b); if (fitRO) fitRO.observe(b); });
}

/* A slide scaled into a box of the given width (16:9). Used for thumbnails and the canvas. */
export function slideBox(deck, s, width, opt){
  const k = width / 1920;
  return '<div class="u-box" style="width:' + width + 'px;height:' + (width * 9 / 16) + 'px;background:' + deck.theme.bg + '">' +
    renderSlide(deck, s, opt).replace('class="us', 'data-k="' + k + '" class="us').replace('style="', 'style="transform:scale(' + k + ');') + '</div>';
}

/* ---- Labels on 3D objects (0.7.0) ----
   tagLayout places the tags of one object: each at its part's anchor (fractions of the object's
   box, from the engine), on the side the anchor asks for, then moved apart so no two overlap; a
   tag that had to move gets a thin line back to its part. Pure arithmetic (a tag's size is
   estimated from its text), so the still picture (tagsHTML) and the playing object (placeTags, on
   every frame) use the same placing and nothing has to be measured in the page. */
function tagLayout(labels, pts, w, h){
  const font = Math.max(18, Math.min(26, Math.round(Math.min(w, h) * .045))), th = Math.round(font * 1.2) + 13, gap = 12, sp = 6;
  const tags = [];
  labels.forEach(function(t, i){
    const a = pts && pts[i]; if (!t || !a) return;
    tags.push({ i: i, side: a.side, align: a.align, ax: a.x * w, ay: a.y * h, tw: Math.round(t.length * font * .58) + 27, th: th, font: font });
  });
  const hit = function(p, q){ return p.x < q.x + q.tw + sp && q.x < p.x + p.tw + sp && p.y < q.y + q.th + sp && q.y < p.y + p.th + sp; };
  /* Above or below the part: each tag keeps its x and steps away until it is clear of the others. */
  ['top', 'bottom'].forEach(function(side){
    const list = tags.filter(function(t){ return t.side === side; }).sort(function(p, q){ return p.ax - q.ax; }), done = [], dir = side === 'top' ? -1 : 1;
    list.forEach(function(t){
      /* align (from the anchor): 'start' opens to the right of the part, 'end' to the left, else centered. */
      t.x = t.align === 'start' ? t.ax - 24 : (t.align === 'end' ? t.ax - t.tw + 24 : t.ax - t.tw / 2); t.y = side === 'top' ? t.ay - gap - t.th : t.ay + gap;
      for (let n = 0; n < 12 && done.some(function(q){ return hit(t, q); }); n++) t.y += dir * (t.th + sp);
      done.push(t);
    });
  });
  /* Beside the part: one column, the tags in the order of their parts, never closer than a line. */
  ['right', 'left'].forEach(function(side){
    const list = tags.filter(function(t){ return t.side === side; }).sort(function(p, q){ return p.ay - q.ay; }); if (!list.length) return;
    const many = list.length > 1, edge = side === 'right' ? Math.max.apply(null, list.map(function(t){ return t.ax; })) : Math.min.apply(null, list.map(function(t){ return t.ax; }));
    let push = 0;
    list.forEach(function(t, n){
      t.y = t.ay - t.th / 2;
      if (n && t.y < list[n - 1].y + t.th + sp){ push += list[n - 1].y + t.th + sp - t.y; t.y = list[n - 1].y + t.th + sp; }
      t.x = side === 'right' ? (many ? edge + 34 : t.ax + 16) : (many ? edge - 34 - t.tw : t.ax - 16 - t.tw);
    });
    list.forEach(function(t){ t.y -= push / 2; });
  });
  /* The line back to the part, from the nearest point of the tag's edge; none when the tag is right next to it. */
  tags.forEach(function(t){
    const ex = Math.max(t.x, Math.min(t.x + t.tw, t.ax)), ey = Math.max(t.y, Math.min(t.y + t.th, t.ay)), len = Math.hypot(ex - t.ax, ey - t.ay);
    t.len = len > 20 ? len : 0; t.ang = Math.atan2(ey - t.ay, ex - t.ax) * 180 / Math.PI;
  });
  return tags;
}
/* The settings of a 3D item's still picture, for your own labels (tags.js). */
export function stillQuery(it, theme){
  const p = it.props, sw = Math.max(40, Math.min(800, Math.round(it.w / 2 / 40) * 40)), sh = Math.max(40, Math.round(sw * it.h / it.w));
  return { kind: p.kind, color: theme[p.color] || theme.accent, w: sw, h: sh, look: themeD3(theme), dark: themeIsDark(theme), view: objectView(p), parts: p.parts };
}
function ownObjHTML(it, theme){
  const tags = it.props.tags; if (!tags) return '';
  return ownTagsHTML(it.props, it.w, it.h, objectProject(stillQuery(it, theme), tags));
}
const r1 = function(v){ return Math.round(v * 10) / 10; };
/* A label on the left is held by its right edge: its width is only estimated, and its line must touch it. */
function tagCSS(t){ const L = t.side === 'left'; return 'left:' + r1(L ? t.x + t.tw : t.x) + 'px;top:' + r1(t.y) + 'px;font-size:' + t.font + 'px' + (L ? ';translate:-100% 0' : ''); }
function lineCSS(t){ return 'left:' + r1(t.ax) + 'px;top:' + r1(t.ay) + 'px;width:' + r1(t.len) + 'px;transform:rotate(' + r1(t.ang) + 'deg)'; }
function tagsHTML(labels, pts, w, h){
  const lay = tagLayout(labels, pts, w, h), by = {}; lay.forEach(function(t){ by[t.i] = t; });
  return labels.map(function(text, i){
    if (!text) return '';
    const t = by[i];
    return '<i class="u-tagl" data-tagl="' + i + '"' + (t && t.len ? ' style="' + lineCSS(t) + '"' : ' hidden') + '></i>' +
      '<span class="u-tag" data-tag="' + i + '"' + (t ? ' style="' + tagCSS(t) + '"' : ' hidden') + '>' + esc(text) + '</span>';
  }).join('');
}
export function placeTags(el, pts){
  if (!el || !pts) return;
  const spans = el.querySelectorAll('.u-tag'), labels = [];
  spans.forEach(function(n){ labels[+n.dataset.tag] = n.textContent; });
  for (let i = 0; i < labels.length; i++) if (!labels[i]) labels[i] = '';
  const lay = tagLayout(labels, pts, el.offsetWidth, el.offsetHeight), by = {}; lay.forEach(function(t){ by[t.i] = t; });
  spans.forEach(function(n){ const t = by[+n.dataset.tag]; n.hidden = !t; if (t) n.style.cssText = tagCSS(t); });
  el.querySelectorAll('.u-tagl').forEach(function(n){ const t = by[+n.dataset.tagl]; n.hidden = !(t && t.len); if (t && t.len) n.style.cssText = lineCSS(t); });
}
