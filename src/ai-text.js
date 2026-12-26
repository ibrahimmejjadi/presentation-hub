/* A deck from the simple text any AI can write (ai-guide.md). The AI writes the story and the
   words; this file does the design: places, sizes, arrows, the order things appear in, the quiz.
   It keeps the marks of outline.js (# deck, ## slide, - point, > notes) and adds a few.

   aiTextDeck(text, kinds, measure) -> { deck, report } or null when the text has no slide.
     kinds   the ids of the 3D objects that exist ({ id: anything })
     deck    a raw deck (store.js normDeck checks it)
     measure (word, size, font, bold, theme) -> its width in the real letters; without it, an estimate
     report  what was changed or dropped, in plain words, for the user: [{ slide, text }]
   Rules: an unknown icon becomes the nearest one; an unknown 3D object is left out, never replaced;
   nothing the AI wrote disappears without a line in the report. */
import { hasIcon, searchIcons } from './icons.js';
import { labelSlots, PARTS } from './parts.js';
import { THEMES } from './themes.js';

const L = 96, R = 1824, FULL = R - L, TOP = 200;
/* The width of the objects cut at the sides at zoom 100 in a square box (measured for the AI guide). */
const WIDE = { 'black-hole': .82, 'water-cycle': .84, eclipse: .95, backup: .85, wall: .84, leaf: .82, tuning: .82, pitch: .8, earthquake: .8, bee: .78, crossroads: .78, smoke: .78, bell: .75, loan: .8, link: 1.04, solar: .93, volcano: .85, assembly: .81, stages: .8, people: .76 };
const WORDS = {
  FR: { remember: 'À retenir', end: 'Des questions ?', more: ' (suite)' }, EN: { remember: 'Remember', end: 'Any questions?', more: ' (continued)' },
  ES: { remember: 'Recuerda', end: '¿Preguntas?', more: ' (sigue)' }, DE: { remember: 'Merke', end: 'Fragen?', more: ' (weiter)' },
  IT: { remember: 'Da ricordare', end: 'Domande?', more: ' (segue)' }, PT: { remember: 'Para lembrar', end: 'Perguntas?', more: ' (continua)' }
};
const LANGS = { french: 'FR', francais: 'FR', fr: 'FR', english: 'EN', anglais: 'EN', en: 'EN', spanish: 'ES', espanol: 'ES', es: 'ES', german: 'DE', deutsch: 'DE', de: 'DE', italian: 'IT', italiano: 'IT', it: 'IT', portuguese: 'PT', portugues: 'PT', pt: 'PT' };
/* The parts of the objects of one subject, in the languages people ask for (French and
   Spanish): a word goes to its real part, whatever the order. Same order as the slots in parts.js. */
const PART_NAMES = {
  'heart-cut': [['oreillette droite', 'auricula derecha'], ['ventricule droit', 'ventriculo derecho'], ['oreillette gauche', 'auricula izquierda'], ['ventricule gauche', 'ventriculo izquierdo'], ['aorte', 'aorta']],
  volcano: [['cratere', 'crater'], ['cheminee', 'conduit', 'chimenea', 'vent'], ['chambre magmatique', 'magma', 'camara magmatica'], ['nuage de cendres', 'panache', 'cendres', 'nube de ceniza', 'ash'], ['coulee de lave', 'lave', 'lava', 'colada de lava']],
  leaf: [['lumiere', 'soleil', 'sunlight', 'luz'], ['eau', 'agua'], ['co2', 'dioxyde de carbone', 'carbon dioxide', 'gaz carbonique'], ['oxygene', 'o2', 'oxigeno'], ['sucre', 'glucose', 'azucar']],
  'water-cycle': [['evaporation', 'evaporacion'], ['nuage', 'condensation', 'nube'], ['pluie', 'precipitation', 'precipitations', 'lluvia'], ['riviere', 'fleuve', 'ruissellement', 'rio'], ['mer', 'ocean', 'mar']],
  eclipse: [['soleil', 'sol'], ['lune', 'luna'], ['terre', 'tierra'], ['ombre', 'sombra']],
  earthquake: [['foyer', 'hypocentre', 'hypocenter', 'foco'], ['surface', 'epicentre', 'epicenter', 'superficie'], ['faille', 'falla'], ['ondes', 'ondes sismiques', 'seismic waves', 'ondas']],
  engine: [['bougie', 'bujia'], ['admission', 'admision'], ['echappement', 'escape'], ['piston'], ['bielle', 'biela'], ['vilebrequin', 'ciguenal']],
  tajine: [['couvercle', 'tapa'], ['vapeur', 'vapor'], ['gouttes', 'gotas'], ['plat', 'plato'], ['feu', 'fuego']],
  smoke: [['fumee', 'humo'], ['personne', 'persona'], ['sortie', 'salida']]
};
const flat = function(s){ return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); };
const slugOf = function(s){ return flat(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); };
/* Marks an AI adds out of habit: bold, inline code. */
const clean = function(s){ return String(s).replace(/\*\*(.+?)\*\*/g, '$1').replace(/__(.+?)__/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\\([|*_#>-])/g, '$1').replace(/\s+/g, ' ').trim(); };
const cells = function(s){ return s.split(/(?<!\\)\|/).map(clean); };

/* Names from other icon sets that AIs use by habit. */
const ALIAS = { mountain: 'mountains', flame: 'fire', layers: 'stack', activity: 'pulse', 'circle-dot': 'target', search: 'magnifying-glass', home: 'house', mail: 'envelope', settings: 'gear', cog: 'gear', zap: 'lightning', bolt: 'lightning', alert: 'warning', 'alert-triangle': 'warning', 'triangle-alert': 'warning', award: 'medal',
  'trending-up': 'chart-line-up', 'bar-chart': 'chart-bar', droplet: 'drop', droplets: 'drop', 'dollar-sign': 'coins', money: 'coins', people: 'users', team: 'users', idea: 'lightbulb', 'light-bulb': 'lightbulb', time: 'clock', location: 'map-pin', pin: 'map-pin', earth: 'globe', world: 'globe', water: 'drop', plant: 'plant', computer: 'desktop', laptop: 'laptop', security: 'shield-check', wind: 'wind', sprout: 'plant', truck: 'truck', ruler: 'ruler', rock: 'mountains', microscope: 'microscope', lungs: 'wind', lung: 'wind', body: 'person', muscle: 'barbell', up: 'arrow-up', down: 'arrow-down', scale: 'scales', lava: 'fire', magma: 'fire', volcano: 'mountains', crater: 'mountains', ash: 'cloud', smoke: 'cloud', gas: 'wind', gauge: 'thermometer', pressure: 'thermometer', temperature: 'thermometer', explosion: 'lightning', wave: 'waves', seismometer: 'pulse', earthquake: 'pulse', satellite: 'planet', date: 'calendar', book: 'book-open', conduit: 'arrow-up', vent: 'arrow-up', pipe: 'arrow-up', chamber: 'drop' };

/* ---- Reading the text ---- */
const KEYS = { theme: 'theme', language: 'lang', lang: 'lang', langue: 'lang', by: 'by', author: 'by', par: 'by', label: 'label', chapter: 'chapter', chapitre: 'chapter', icon: 'icon', '3d': 'object', remember: 'remember', takeaway: 'remember', 'a retenir': 'remember',
  big: 'big', real: 'real', chart: 'chart', because: 'because', source: 'source', note: 'note', notes: 'note' };
const newSlide = function(title){ return { title: title, lines: [], cards: [], steps: [], rows: [], columns: [], arrows: [], answers: [], code: null, note: '' }; };

export function readAiText(text){
  const out = { title: '', subtitle: '', theme: '', lang: '', by: '', label: '', note: '', slides: [], cover: {} };
  let raw = String(text || '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').split('\n');
  /* Talk before the deck ("Sure! Here is...") goes; so does the code fence around the whole answer. */
  let a = raw.findIndex(function(l){ return /^\s*#\s+\S/.test(l); });
  if (a < 0) a = raw.findIndex(function(l){ return /^\s*##\s+\S/.test(l); });
  if (a < 0) return null;
  const fenced = raw.slice(0, a).filter(function(l){ return /^\s*(```|~~~)/.test(l); }).length % 2 === 1;
  raw = raw.slice(a);
  if (fenced){
    /* The closing fence of the whole answer: the first bare ``` that does not close a code block inside. */
    let open = false, end = -1;
    for (let i = 0; i < raw.length && end < 0; i++){
      const m = raw[i].match(/^\s*(```|~~~)\s*(\S*)/); if (!m) continue;
      if (open) open = false; else if (m[2] || m[1] === '~~~') open = true; else end = i;
    }
    if (end >= 0) raw = raw.slice(0, end);
  }
  let cur = null, code = null;
  raw.forEach(function(line){
    const f = line.match(/^\s*(```|~~~)\s*(\S*)/);
    if (code){ if (f) code = null; else code.text.push(line.replace(/\s+$/, '')); return; }
    if (f){ if (cur) cur.code = code = { lang: f[2].toLowerCase(), text: [] }; return; }
    let t = line.trim(); if (/^<\/?[A-Za-z][^>]*>?$/.test(t) || /^!\[[^\]]*\]\([^)]*\)$/.test(t)){ out.dropped = (out.dropped || 0) + 1; return; }
    t = t.replace(/<br\s*\/?>/gi, ' ').replace(/<\/?(b|i|u|em|strong|span|p|sub|sup)\b[^>]*>/gi, '').trim(); if (!t || /^(-{3,}|\*{3,}|_{3,})$/.test(t)) return;
    const tg = cur || out;
    let m;
    if ((m = t.match(/^###+\s+(.*)/))){ if (cur) cur.columns.push({ title: clean(m[1]), items: [] }); return; }
    if ((m = t.match(/^##\s+(.*)/))){ cur = newSlide(clean(m[1]).replace(/^(slide|diapo(sitive)?)\s*\d+\s*[:.)-]\s*/i, '')); out.slides.push(cur); return; }
    if ((m = t.match(/^#\s+(.*)/))){
      if (!out.title && !cur) out.title = clean(m[1]); else { cur = newSlide(clean(m[1])); out.slides.push(cur); }
      return;
    }
    if ((m = t.match(/^>\s?(.*)/))){ tg.note = (tg.note ? tg.note + ' ' : '') + clean(m[1]); return; }
    const box = t.match(/^(?:[-*•]\s*)?\[\s*([xX✓ ]?)\s*\]\s*(.+)/);
    if (box && cur){ cur.answers.push({ text: clean(box[2]).replace(/^[A-Da-d][).:]\s+/, ''), good: !!box[1].trim() }); return; }
    const bare = t.replace(/^[-*•]\s+/, '').replace(/^\*\*(.+?)\*\*/, '$1').replace(/^\*\*|\*\*$/g, '');
    if ((m = bare.match(/^([A-Za-zÀ-ÿ0-9 ]{2,12}?)\s*:\s*(.*)$/)) && KEYS[flat(m[1])]){
      const k = KEYS[flat(m[1])], v = m[2].trim();
      if (k === 'note') tg.note = (tg.note ? tg.note + ' ' : '') + clean(v);
      else if (k === 'theme' || k === 'lang' || k === 'by' || k === 'label') out[k] = clean(v);
      else if (cur) cur[k] = v; else out.cover[k] = v;
      return;
    }
    if (!cur){ if (!out.subtitle) out.subtitle = clean(t.replace(/^[-*•]\s+/, '')); else out.subtitle += ' ' + clean(t); return; }
    if (/^\|.*\|/.test(t)){
      const c = cells(t.replace(/^\|/, '').replace(/\|\s*$/, ''));
      if (!c.every(function(x){ return /^:?-+:?$/.test(x) || !x; })) cur.rows.push(c);
      return;
    }
    if ((m = bare.match(/^(.{1,60}?)\s*(?:<->|<-->|↔)\s*([^:]{1,60}?)\s*(?::\s*(.*))?$/))){ cur.arrows.push({ a: clean(m[1]), b: clean(m[2]), label: clean(m[3] || ''), both: true }); return; }
    if ((m = bare.match(/^(.{1,60}?)\s*(?:-{1,2}>|→|=>)\s*(.+)$/)) && !/\|/.test(bare)){
      /* A chain on one line, A -> B -> C, is two arrows. The label follows the last colon. */
      const lab = m[2].match(/^(.*?)\s*:\s*(.*)$/), names = [m[1]].concat((lab ? lab[1] : m[2]).split(/\s*(?:-{1,2}>|→|=>)\s*/)).map(clean).filter(Boolean);
      for (let i = 0; i + 1 < names.length; i++) cur.arrows.push({ a: names[i], b: names[i + 1], label: i + 2 === names.length && lab ? clean(lab[2]) : '' });
      return;
    }
    if ((m = t.match(/^\d{1,2}[.)]\s+(.*)/))){ cur.steps.push(cells(m[1])); return; }
    if ((m = t.match(/^[-*•–]\s+(.*)/))){
      const c = cells(m[1]);
      if (cur.columns.length) cur.columns[cur.columns.length - 1].items.push(c); else cur.cards.push(c);
      return;
    }
    cur.lines.push(clean(t));
  });
  return out.title || out.slides.length ? out : null;
}

/* ---- Measuring text (the same estimate as the checker of the long guide) ---- */
/* Capitals and m, w are wider than the average letter (except in the code font). */
function widthOf(word){ let n = 0; for (const c of word) n += /[A-ZÀ-ÞmwMW%@—]/.test(c) ? 1.3 : /[ijl.,:;'’!|]/.test(c) ? .8 : 1; return n; }
let real = null;
function needs(text, w, size, font, bold){
  if (real){
    let lines = 0, widest = 0; const sp = real(' ', size, font, bold);
    String(text).split('\n').forEach(function(para){
      let cur = 0; lines++;
      para.split(' ').forEach(function(word){ const ww = real(word, size, font, bold); widest = Math.max(widest, ww); if (cur && cur + sp + ww > w){ lines++; cur = ww; } else cur += (cur ? sp : 0) + ww; });
    });
    return { h: lines * size * 1.25, widest: widest, lines: lines };
  }
  const k = (font === 'mono' ? .61 : font === 'display' ? .57 : bold ? .54 : .5) * size; let lines = 0, widest = 0;
  String(text).split('\n').forEach(function(para){
    let cur = 0; lines++;
    para.split(' ').forEach(function(word){
      const ww = (font === 'mono' ? word.length : widthOf(word)) * k; widest = Math.max(widest, ww);
      if (cur && cur + k + ww > w){ lines++; cur = ww; } else cur += (cur ? k : 0) + ww;
    });
  });
  return { h: lines * size * 1.25, widest: widest, lines: lines };
}
/* The largest size, from max down to min, at which the text fits the box; 0 when none does. */
function fit(text, w, h, max, min, font, bold){
  for (let s = max; s >= min; s -= 2){ const n = needs(text, w, s, font, bold); if (n.h <= h && n.widest <= w) return s; }
  return 0;
}

/* ---- Building the slides ---- */
export function aiTextDeck(text, kinds, measure){
  const src = readAiText(text); if (!src) return null;
  /* "2/8 Title": the number keeps the AI from losing count. Only when most slides have it ("1/2 of us" is a title). */
  const nums = src.slides.map(function(x){ return x.title.match(/^(\d{1,3})\s*\/\s*(\d{1,3})\s*[:.)-]?\s+(.+)/); }), got = nums.filter(Boolean); let total = 0;
  if (got.length > 1 && got.length >= src.slides.length / 2){ total = +got[0][2]; nums.forEach(function(m, k){ if (m) src.slides[k].title = m[3].charAt(0).toUpperCase() + m[3].slice(1); }); }
  const report = [], slides = [], lang = LANGS[flat(src.lang)] || (/[àâçéèêëîïôùûœ]/i.test(text) && /\b(le|la|les|des|une|est)\b/i.test(text) && !src.lang ? 'FR' : 'EN');
  const W = WORDS[lang], themeId = slugOf(src.theme);
  const say = function(t){ report.push({ slide: slides.length, text: t }); };
  if (src.dropped) report.push({ slide: 0, text: 'The AI tried to add ' + src.dropped + (src.dropped === 1 ? ' picture or web tag' : ' pictures or web tags') + ': left out. You can add your own pictures in the editor.' });
  let preset = THEMES[themeId] ? themeId : '';
  if (!preset){ preset = 'paper'; if (src.theme) report.push({ slide: 0, text: 'The theme "' + src.theme + '" does not exist: Paper is used.' }); }
  /* A little wider than measured, so a line never breaks where the plan had none. */
  const kept = {}; real = measure ? function(t, size, font, bold){ const k = (font || 'body') + (bold ? 'b' : '') + t; return (kept[k] || (kept[k] = measure(t, 100, font || 'body', !!bold, THEMES[preset]) * 1.025)) * size / 100; } : null;
  let S = null, nItem = 0, chapter = null, lastShape = '', lastGood = -1;

  /* One item. o: delay, click, enter. */
  const add = function(type, x, y, w, h, props, o){
    o = o || {};
    const it = { id: 'i-' + (++nItem), type: type, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), props: props };
    if (type !== 'object3d' && type !== 'connector') it.anim = { in: o.enter || 'fade', delay: o.delay || 0 };
    if (o.click) it.click = o.click;
    S.items.push(it); return it.id;
  };
  const text_ = function(t, x, y, w, h, size, o){
    o = o || {};
    return add('text', x, y, w, h, { text: t, size: size, weight: o.bold ? 700 : 400, color: o.color || 'fg', align: o.align || 'left', font: o.font || 'body' }, o);
  };
  const box = function(x, y, w, h, o){
    o = o || {}; const p = { kind: o.kind || 'rect', fill: o.fill || 'surface', radius: o.radius == null ? 24 : o.radius };
    if (o.outline){ p.style = 'outline'; p.stroke = o.outline; }
    return add('shape', x, y, w, h, p, o);
  };
  const icon = function(name, x, y, size, o){ return add('icon', x, y, size, size, { name: name, color: (o && o.color) || 'accent' }, o); };
  const connect = function(a, b, o){
    o = o || {}; const p = { from: a, to: b, path: 'straight', arrows: o.both ? 'both' : 'end', width: 5, color: 'accent', flow: false };
    if (o.label) p.label = o.label.slice(0, 40);
    return add('connector', 0, 0, 100, 100, p);
  };

  /* An icon name as the AI wrote it -> one that exists ('' when nothing is close). */
  const iconFor = function(name){
    const id = slugOf(name); if (!id) return '';
    if (hasIcon(id)) return id;
    if (ALIAS[id] && hasIcon(ALIAS[id])) return ALIAS[id];
    let got = searchIcons(id.replace(/-/g, ' '))[0];
    if (!got) id.split('-').some(function(w){ if (w.length > 2) got = searchIcons(w)[0]; return !!got; });
    say(got ? 'The icon "' + name + '" does not exist: "' + got + '" is used.' : 'The icon "' + name + '" does not exist and nothing is close.');
    return got || '';
  };
  /* A card line -> { icon, title, text }. Three cells: icon | title | text. Two: the first one is an
     icon only when it is exactly an icon's name in small letters. */
  /* A name in small letters that is an icon, or one we know by another name. */
  const known = function(t){ return /^[a-z0-9-]+$/.test(t) ? (hasIcon(t) ? t : ALIAS[t] && hasIcon(ALIAS[t]) ? ALIAS[t] : '') : ''; };
  const up = function(t){ return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; };
  const card = function(c, noIcon){ const k = cardOf(c, noIcon); k.title = up(k.title); return k; };
  const cardOf = function(c, noIcon){
    if (c.length > 3 && !noIcon) c = [c[0], c[1], c.slice(2).join(', ')];
    if (noIcon) return { icon: '', title: c[0] || '', text: c.slice(1).join(', ') };
    if (c.length === 3) return { icon: iconFor(c[0]) || searchIcons(c[1])[0] || '', title: c[1], text: c[2] };
    if (c.length === 2 && known(c[0])) return { icon: known(c[0]), title: c[1], text: '' };
    if (c.length === 2) return { icon: '', title: c[0], text: c[1] };
    const m = c[0].match(/^(.{2,40}?)\s*:\s+(.+)$/);
    return m ? { icon: '', title: m[1], text: m[2] } : { icon: '', title: c[0], text: '' };
  };

  const start = function(title, note){
    S = { id: 's-' + (slides.length + 1), layout: 'blank', content: {}, items: [], note: note || '', trans: 'fade' };
    slides.push(S);
    if (!title) return;
    let w = FULL;
    if (chapter){
      const cw = 112 + chapter.name.length * 20, x = R - cw; w = cw + 1000 < FULL ? x - L - 40 : FULL;
      if (w < FULL){ box(x, 78, cw, 64, { radius: 32 }); icon(chapter.icon || 'book-open', x + 22, 90, 40); text_(chapter.name, x + 74, 88, cw - 80, 44, 32, { color: 'accent', bold: true }); }
    }
    /* One line at 64; a longer title becomes smaller, then takes two lines. */
    const one = fit(title, w, 82, 64, 48, 'display', true), size = one || fit(title, w, 124, 48, 36, 'display', true) || 36;
    if (!one && needs(title, w, 36, 'display', true).h > 124) say('The title is very long: shorten it.');
    text_(title, L, one ? 64 : 48, w, one ? 90 : 130, size, { font: 'display', bold: true, enter: 'rise' });
  };
  const bar = function(t){
    const lab = W.remember, lw = lab.length * 20 + 30, w = 1590 - lw, size = fit(t, w, 76, 36, 26) || 26;
    if (needs(t, w, 26).h > 76) say('The "remember" sentence is too long for its bar: shorten it.');
    const h = needs(t, w, size).h;
    box(L, 890, FULL, 88, { radius: 18, delay: 500 }); icon('lightbulb', 122, 908, 52, { delay: 500 });
    text_(lab, 196, 912, lw, 46, 32, { color: 'accent', bold: true, delay: 500 });
    text_(t, 206 + lw, 890 + (88 - h) / 2, w, h + 4, size, { delay: 500 });
  };
  /* The 3D object of a slide, in a box. Returns false when it does not exist. */
  const object = function(v, x, y, w, h){
    const c = cells(v), id = slugOf(c[0]), m = c[0].match(/^icon(?:3d)?\s+(.+)$/i);
    let kind = m ? 'icon3d' : id, parts = null;
    if (m){ const n = iconFor(m[1]); if (!n) return false; parts = { icon: n }; }
    if (!kinds[kind]){ say('There is no 3D object "' + c[0] + '": left out, the slide uses the whole width.'); return false; }
    const labels = c.slice(1).filter(Boolean), want = PARTS[kind] && PARTS[kind].filter(function(p){ return p.key === 'count'; })[0];
    if (want && labels.length && labels.length >= want.min && labels.length <= want.max && labels.length !== want.def && labelSlots(kind, { count: labels.length }).length === labels.length) parts = Object.assign(parts || {}, { count: labels.length });
    const slots = labelSlots(kind, parts).length;
    if (slots && labels.length > slots) say('The 3D object "' + kind + '" has ' + slots + ' places for words: the others are left out.');
    if (!slots && labels.length){
      const t = labels.join('  \u00b7  '), z = fit(t, w - 40, 46, 34, 28) || 28; h -= 70;
      text_(t, x + 20, y + h + 12, w - 40, 50, z, { align: 'center', color: 'muted', delay: 400 });
    }
    const p = { kind: kind, color: 'accent', plays: 3, speed: 1, zoom: Math.min(kind === 'icon3d' ? 105 : 115, WIDE[kind] ? Math.floor(100 * Math.max(1, w / h) / WIDE[kind]) : 150) };
    if (parts) p.parts = parts;
    /* The words stand beside the object: it becomes smaller when they are long, so none leaves the slide. */
    if (slots && labels.length){ const tw = Math.max.apply(null, labels.map(function(t){ return Math.min(40, t.length); })) * 14.5 + 60; p.zoom = Math.max(58, Math.min(p.zoom, Math.round(100 * (w / 2 - 6 - tw) / ((WIDE[kind] || .72) * Math.min(w, h) / 2)))); }
    if (slots && labels.length){
      /* A word that is the English name of a part goes to that part, whatever order the AI wrote. */
      const names = labelSlots(kind, parts).map(flat), put = names.map(function(){ return ''; }), rest = [];
      labels.slice(0, slots).forEach(function(t){ const w = flat(t).replace(/^(?:(?:the|la|le|les|el|los)\s+|l['\u2019]\s*)/, ''); let i = names.indexOf(w); if (i < 0 && PART_NAMES[kind]) i = PART_NAMES[kind].findIndex(function(a){ return a.indexOf(w) >= 0; }); if (i >= 0 && !put[i]) put[i] = t; else rest.push(t); });
      if (rest.length && PART_NAMES[kind] && labels.length < slots) say('Check the words on the 3D object: "' + rest.join('", "') + '" may stand on the wrong part.');
      put.forEach(function(t, i){ if (!t && rest.length) put[i] = rest.shift(); }); p.labels = put;
    }
    add('object3d', x, y, w, h, p); return true;
  };

  /* ---- Blocks. A = the free area { x, y, w, h }. Each returns true when it could be drawn. ---- */
  /* Cards in a grid of n columns: icon on top, title, text. */
  const SCALES = [[60, 44, 150], [54, 40, 128], [48, 36, 112], [42, 34, 96], [38, 32, 80], [34, 30, 68], [32, 28, 56]];
  const grid = function(list, A, cols, o){
    o = o || {}; const gap = 36, rows = Math.ceil(list.length / cols), w = (A.w - gap * (cols - 1)) / cols, pad = 34, iw = w - pad * 2, hasI = list.some(function(c){ return c.icon; }) || o.numbers;
    for (let k = 0; k < SCALES.length; k++){
      const ts = SCALES[k][0], bs = SCALES[k][1], z = hasI ? SCALES[k][2] : 0;
      const th = Math.max.apply(null, list.map(function(c){ return needs(c.title, iw, ts, 'body', true).h; })), bh = Math.max.apply(null, list.map(function(c){ return c.text ? needs(c.text, iw, bs).h : 0; }));
      if (list.some(function(c){ return needs(c.title, iw, ts, 'body', true).widest > iw || needs(c.text, iw, bs).widest > iw; })) continue;
      const h = pad * 2 + (z ? z + 24 : 0) + th + (bh ? 14 + bh : 0) + 6;
      if (h * rows + gap * (rows - 1) > A.h) continue;
      const y0 = A.y + (o.top ? 0 : (A.h - h * rows - gap * (rows - 1)) / 2);
      list.forEach(function(c, i){
        const r = Math.floor(i / cols), inRow = r === rows - 1 ? list.length - r * cols : cols, x = A.x + (A.w - inRow * w - (inRow - 1) * gap) / 2 + (i % cols) * (w + gap), y = y0 + r * (h + gap), d = { delay: (o.delay || 0) + i * 170 };
        box(x, y, w, h, d); let ty = y + pad;
        if (z){ if (c.icon) icon(c.icon, x + pad, ty, z, d); ty += z + 24; }
        text_(c.title, x + pad, ty, iw, th + 4, ts, { color: 'accent', bold: true, delay: d.delay });
        if (c.text) text_(c.text, x + pad, ty + th + 14, iw, bh + 4, bs, d);
      });
      return true;
    }
    return false;
  };
  /* Cards one under the other: icon (or number) on the left. */
  const stack = function(list, A, o){
    o = o || {}; const gap = 22, n = o.rows || list.length, pad = 26;
    for (let k = 0; k < SCALES.length; k++){
      const ts = Math.min(44, SCALES[k][0]), bs = Math.min(36, SCALES[k][1]), z = Math.min(92, SCALES[k][2]), left = list.some(function(c){ return c.icon; }) || o.numbers ? z + 30 : 0, iw = A.w - pad * 2 - left;
      const tall = function(c){ return needs(c.title, iw, ts, 'body', true).h + (c.text ? 6 + needs(c.text, iw, bs).h : 0); }, hs = list.map(tall), h = Math.max(left ? z : 0, Math.max.apply(null, (o.all || list).map(tall))) + pad * 2;
      if (h * n + gap * (n - 1) > A.h || list.some(function(c){ return needs(c.title + ' ' + c.text, iw, ts, 'body', true).widest > iw; })) continue;
      const g = Math.min(40, n > 1 ? (A.h - h * n) / (n - 1) : 0), y0 = A.y + (A.h - h * n - g * (n - 1)) / 2;
      list.forEach(function(c, i){
        const y = y0 + i * (h + g), d = { delay: i * 170 }, th = needs(c.title, iw, ts, 'body', true).h, top = y + (h - hs[i]) / 2;
        box(A.x, y, A.w, h, d);
        if (o.numbers) text_(String(i + 1), A.x + pad, y + (h - z * 1.1) / 2, z + 10, z * 1.15, Math.round(z * .88), { color: 'accent', bold: true, font: 'display', align: 'center', delay: d.delay });
        else if (c.icon) icon(c.icon, A.x + pad, y + (h - z) / 2, z, d);
        text_(c.title, A.x + pad + left, top, iw, th + 4, ts, { color: 'accent', bold: true, delay: d.delay });
        if (c.text) text_(c.text, A.x + pad + left, top + th + 6, iw, hs[i] - th, bs, d);
      });
      return true;
    }
    return false;
  };
  const cards = function(list, A, narrow){
    const n = list.length;
    if (list.some(function(c){ return !c.icon; })) list = list.map(function(c){ return { icon: '', title: c.title, text: c.text }; });
    if (narrow){ lastShape = 'stack'; return stack(list, A) || (n > 2 && grid(list, A, 2)); }
    /* Several shapes suit most counts: never the one of the slide before. */
    const long = list.some(function(c){ return c.text.length > 90; });
    const tries = n === 1 ? ['1'] : n === 2 ? (list.some(function(c){ return c.icon; }) ? ['2', 'stack'] : ['2']) : n === 3 ? ['3', 'stack'] : n === 4 ? (long ? ['2', '4', 'stack'] : ['4', '2', 'stack']) : n <= 6 ? ['3', '2'] : ['4'];
    if (tries.length > 1 && tries[0] === lastShape) tries.push(tries.shift());
    return tries.some(function(t){ const ok = t === 'stack' ? stack(list, A) : grid(list, A, +t); if (ok) lastShape = t; return ok; });
  };
  /* Numbered steps: joined boxes in a row, or numbers down the side. */
  const steps = function(list, A, narrow){
    const n = list.length, gap = 96, w = (A.w - gap * (n - 1)) / n, pad = 26, iw = w - pad * 2;
    if (!narrow && n >= 2 && n <= 5 && lastShape !== 'steps') for (let k = 0; k < SCALES.length; k++){
      const ts = SCALES[k][0], bs = SCALES[k][1], z = SCALES[k][2];
      if (list.some(function(c){ return needs(c.title, iw, ts, 'body', true).widest > iw || needs(c.text, iw, bs).widest > iw; })) continue;
      const th = Math.max.apply(null, list.map(function(c){ return needs(c.title, iw, ts, 'body', true).h; })), bh = Math.max.apply(null, list.map(function(c){ return c.text ? needs(c.text, iw, bs).h : 0; }));
      const h = pad * 2 + z * 1.2 + 14 + th + (bh ? 12 + bh : 0) + 6; if (h > A.h) continue;
      const y = A.y + (A.h - h) / 2; let last = null;
      const ids = list.map(function(c, i){
        const x = A.x + i * (w + gap), d = { delay: i * 260 }, id = box(x, y, w, h, d);
        text_(String(i + 1), x + pad, y + pad, iw, z * 1.2, z, { color: 'accent', bold: true, font: 'display', delay: d.delay });
        text_(c.title, x + pad, y + pad + z * 1.2 + 14, iw, th + 4, ts, { bold: true, delay: d.delay });
        if (c.text) text_(c.text, x + pad, y + pad + z * 1.2 + 26 + th, iw, bh + 4, bs, d);
        return id;
      });
      ids.forEach(function(id){ if (last) connect(last, id); last = id; });
      lastShape = 'steps'; return true;
    }
    lastShape = 'stack';
    if (n > 5 && !narrow){
      /* Two columns, read downwards. */
      const half = Math.ceil(n / 2), w2 = (A.w - 36) / 2, mark = S.items.length;
      const all = list.map(function(c, i){ return { icon: '', title: (i + 1) + '. ' + c.title, text: c.text }; });
      if (stack(all.slice(0, half), { x: A.x, y: A.y, w: w2, h: A.h }, { rows: half, all: all }) && stack(all.slice(half), { x: A.x + w2 + 36, y: A.y, w: w2, h: A.h }, { rows: half, all: all })) return true;
      S.items.length = mark; return false;
    }
    return stack(list, A, { numbers: true });
  };
  const table = function(rows, A){
    const nc = Math.max.apply(null, rows.map(function(r){ return r.length; })), nr = rows.length;
    if (nc * nr + nr > 50) return false;
    const len = []; for (let c = 0; c < nc; c++) len.push(Math.max(7, Math.min(34, Math.max.apply(null, rows.map(function(r){ return (r[c] || '').length; })))));
    const sum = len.reduce(function(a, b){ return a + b; }, 0), cw = len.map(function(l){ return A.w * l / sum; });
    for (let size = 38; size >= 26; size -= 2){
      const hs = rows.map(function(r){ return Math.max.apply(null, r.map(function(t, c){ return needs(t, cw[c] - 40, size, 'body', true).h; })) + 30; });
      const total = hs.reduce(function(a, b){ return a + b; }, 0);
      if (total > A.h || rows.some(function(r){ return r.some(function(t, c){ return needs(t, cw[c] - 40, size, 'body', true).widest > cw[c] - 40; }); })) continue;
      const more = Math.min(34, (A.h - total) / nr); let y = A.y + (A.h - total - more * nr) / 2;
      box(A.x, y, A.w, hs[0] + more, { radius: 12 });
      rows.forEach(function(r, i){
        const h = hs[i] + more, d = { delay: 120 + i * 90 }; let x = A.x;
        r.forEach(function(t, c){
          const th = needs(t, cw[c] - 40, size, 'body', true).h;
          if (t) text_(t, x + 20, y + (h - th) / 2, cw[c] - 40, th + 4, size, { color: i ? 'fg' : 'accent', bold: !i || !c, delay: d.delay }); x += cw[c];
        });
        y += h; if (i) add('shape', A.x, y, A.w, 2, { kind: 'line', fill: 'muted', radius: 0 }, d);
      });
      lastShape = 'table'; return true;
    }
    return false;
  };
  /* Two or three columns to compare (### headings). */
  const columns = function(cols, A){
    const n = cols.length, gap = 48, w = (A.w - gap * (n - 1)) / n, pad = 38, iw = w - pad * 2;
    const items = cols.map(function(c){ return c.items.map(function(i){ return card(i); }); });
    for (let size = 46; size >= 28; size -= 2){
      const hs = items.map(function(l){ return l.map(function(c){ const x = c.icon ? iw - size * 1.9 : iw - 34; return needs((c.title + (c.text ? '\n' + c.text : '')), x, size, 'body', true).h + size * .7; }); });
      const h = Math.max.apply(null, hs.map(function(l){ return l.reduce(function(a, b){ return a + b; }, 0); })) + 96 + pad * 2;
      if (h > A.h) continue;
      const y0 = A.y + (A.h - h) / 2;
      cols.forEach(function(c, i){
        const x = A.x + i * (w + gap), d0 = i * 350; box(x, y0, w, h, { delay: d0 });
        const ts = fit(c.title, iw, 66, 48, 28, 'body', true) || 28;
        text_(c.title, x + pad, y0 + pad, iw, 66, ts, { color: 'accent', bold: true, delay: d0 }); let y = y0 + pad + 90;
        items[i].forEach(function(p, j){
          const o = { delay: d0 + 120 + j * 120 }, left = p.icon ? size * 1.9 : 34;
          if (p.icon) icon(p.icon, x + pad, y - size * .1, size * 1.5, o); else box(x + pad, y + size * .5, 12, 12, { kind: 'circle', fill: 'accent', radius: 0, delay: o.delay });
          const th = needs(p.title, iw - left, size, 'body', !!p.text).h;
          text_(p.title, x + pad + left, y, iw - left, th + 4, size, { bold: !!p.text, delay: o.delay });
          if (p.text) text_(p.text, x + pad + left, y + th, iw - left, needs(p.text, iw - left, size).h + 4, size, o);
          y += hs[i][j];
        });
      });
      lastShape = 'columns'; return true;
    }
    return false;
  };
  /* Boxes and arrows. The cards of the slide describe the boxes with the same name. */
  const diagram = function(s, A){
    const names = [], by = {}, bare = function(n){ return flat(n).replace(/^(?:(?:the|la|le|les|un|une|el|los|las)\s+|l['\u2019]\s*)/, ''); }, at = function(n){ const k = bare(n); if (!by[k]){ by[k] = { name: n, i: names.length, icon: '', text: '' }; names.push(by[k]); } return by[k]; };
    const E = s.arrows.map(function(e){ return { a: at(e.a), b: at(e.b), label: e.label, both: e.both }; }).filter(function(e){ return e.a !== e.b; }), n = names.length;
    if (!E.length || n > 9) return false;
    const rest = [];
    s.cards.forEach(function(c){ const d = card(c), t = by[bare(d.title)]; if (t){ t.icon = d.icon; t.text = d.text; } else rest.push(d); });
    /* Cards that describe no box: two or more go in a row under the diagram, a single one is reported. */
    if (rest.length > 1 && A.h > 560){
      const mark = S.items.length, low = A.h * .36, ok = [Math.min(rest.length, 4)].every(function(c){ return grid(rest.slice(0, 4), { x: A.x, y: A.y + A.h - low, w: A.w, h: low }, c, { delay: 600 }) || grid(rest.slice(0, 4).map(function(d){ return { icon: '', title: d.title, text: d.text }; }), { x: A.x, y: A.y + A.h - low, w: A.w, h: low }, c, { delay: 600 }); });
      if (ok){ A = { x: A.x, y: A.y, w: A.w, h: A.h - low - 36 }; if (rest.length > 4) say('Only four cards fit under the diagram: left out: ' + rest.slice(4).map(function(d){ return d.title; }).join(', ')); } else { S.items.length = mark; say('No room under the diagram for: ' + rest.map(function(d){ return d.title; }).join(', ')); }
    } else if (rest.length){ say('A card names no box of the diagram: moved to the speaker notes: ' + rest.map(function(d){ return d.title; }).join(', ')); S.note = (S.note ? S.note + ' ' : '') + rest.map(function(d){ return d.title + (d.text ? ': ' + d.text : ''); }).join('. ') + '.'; }
    const put = function(o, x, y, w, h, i){
      const d = { delay: i * 180 }; o.id = box(x, y, w, h, d); o.x = x; o.y = y; o.w = w; o.h = h;
      const pad = h < 170 ? 12 : 20, iw = w - pad * 2, room = h - pad * 2, z = o.icon && room > 170 ? Math.min(96, room * .36) : 0;
      if (room < 100) o.text = '';
      let ts = 40, bs = 32;
      for (; ts > 26; ts -= 2){ bs = Math.max(26, ts - 8); const a = needs(o.name, iw, ts, 'body', true), b = o.text ? needs(o.text, iw, bs) : { h: 0, widest: 0 }; if (a.widest <= iw && b.widest <= iw && a.h + b.h + (z ? z + 12 : 0) <= room) break; }
      const th = needs(o.name, iw, ts, 'body', true).h, bh = o.text ? needs(o.text, iw, bs).h : 0; let ty = y + (h - (z ? z + 12 : 0) - th - bh) / 2;
      if (ty < y + 4) say('The box "' + o.name + '" has too much text.');
      if (z){ icon(o.icon, x + (w - z) / 2, ty, z, d); ty += z + 12; }
      text_(o.name, x + pad, ty, iw, th + 4, ts, { bold: true, color: 'accent', align: 'center', delay: d.delay });
      if (bh) text_(o.text, x + pad, ty + th, iw, bh + 4, bs, { align: 'center', delay: d.delay });
    };
    lastShape = 'diagram';
    /* Two boxes that talk: every message is its own arrow, from top to bottom. */
    if (n === 2){
      const w = Math.min(430, A.w * .27), h = Math.min(A.h, Math.max(340, E.length * 130)), y = A.y + (A.h - h) / 2;
      put(names[0], A.x, y, w, h, 0); put(names[1], A.x + A.w - w, y, w, h, 1);
      E.forEach(function(e, i){
        const ey = y + h * (i + 1) / (E.length + 1), l = box(A.x + w + 8, ey - 6, 12, 12, { kind: 'circle', fill: 'accent', radius: 0 }), r = box(A.x + A.w - w - 20, ey - 6, 12, 12, { kind: 'circle', fill: 'accent', radius: 0 });
        connect(e.a === names[0] ? l : r, e.a === names[0] ? r : l, { label: e.label, both: e.both });
      });
      return true;
    }
    /* An arrow and its answer between the same two boxes become one arrow with two heads. */
    for (let i = 0; i < E.length; i++) for (let j = E.length - 1; j > i; j--) if (E[i].a === E[j].b && E[i].b === E[j].a){ E[i].both = true; const two = [E[i].label, E[j].label].filter(Boolean).join(' / ');
      /* Too long for one arrow: the words of the way back go in the box they leave from. */
      if (two.length <= 30) E[i].label = two; else if (!E[j].a.text) E[j].a.text = E[j].label; else say('Words of a two-way arrow left out: ' + E[j].label);
      E.splice(j, 1); }
    const outs = function(o){ return E.filter(function(e){ return e.a === o; }); }, ins = function(o){ return E.filter(function(e){ return e.b === o; }); };
    /* A closed loop: round the slide, clockwise. */
    const loop = n >= 3 && n <= 6 && E.length === n && names.every(function(o){ return outs(o).length === 1 && ins(o).length === 1; });
    const first = names.filter(function(o){ return !ins(o).length; }), chain = !loop && n >= 4 && n <= 6 && E.length === n - 1 && first.length === 1 && names.every(function(o){ return outs(o).length <= 1 && ins(o).length <= 1; });
    const wide = Math.max.apply(null, E.map(function(e){ return e.label.length; })), bend = chain && (n > 4 || (A.w - Math.max(130, 70 + wide * 15) * (n - 1)) / n < 270);
    if (loop || bend){
      const order = [bend ? first[0] : names[0]]; while (order.length < n) order.push(outs(order[order.length - 1])[0].b);
      const top = Math.ceil(n / 2), low = n - top, w = Math.min(420, (A.w - 240 * (top - 1)) / top), h = Math.min(260, (A.h - 130) / 2), spread = Math.min(A.w, top * w + (top - 1) * 420), x0 = A.x + (A.w - spread) / 2;
      const px = function(i, c){ return c === 1 ? A.x + (A.w - w) / 2 : x0 + i * (spread - w) / (c - 1); };
      order.forEach(function(o, i){ if (i < top) put(o, px(i, top), A.y, w, h, i); else put(o, px(low - 1 - (i - top), low), A.y + A.h - h, w, h, i); });
    } else {
      /* Columns from left to right: a box stands after the ones that point to it. */
      const col = names.map(function(){ return 0; });
      for (let k = 0; k < n; k++) E.forEach(function(e){ if (e.b.i !== names[0].i && col[e.b.i] < col[e.a.i] + 1 && col[e.a.i] + 1 < n) col[e.b.i] = col[e.a.i] + 1; });
      const used = Array.from(new Set(col)).sort(function(a, b){ return a - b; }), nc = used.length, by2 = used.map(function(c){ return names.filter(function(o){ return col[o.i] === c; }); }), most = Math.max.apply(null, by2.map(function(l){ return l.length; }));
      const gapFor = Math.max(130, 70 + Math.max.apply(null, E.map(function(e){ return e.label.length; })) * 15), w = Math.min(440, (A.w - gapFor * (nc - 1)) / nc);
      if (nc < 2 || nc > 5 || most > 4 || w < 200) return false;
      const gap = Math.min(Math.max(300, gapFor), (A.w - w * nc) / (nc - 1)), h = Math.min(most === 1 ? 340 : 260, (A.h - 40 * (most - 1)) / most), x0 = A.x + (A.w - w * nc - gap * (nc - 1)) / 2;
      by2.forEach(function(l, c){ const t = (A.h - l.length * h) / (l.length + 1), v = l.length === 1 ? 0 : Math.min(t, 90), y0 = A.y + (A.h - l.length * h - (l.length - 1) * v) / 2; l.forEach(function(o, r){ put(o, x0 + c * (w + gap), y0 + r * (h + v), w, h, c + r); }); });
    }
    E.forEach(function(e){ connect(e.a.id, e.b.id, { label: e.label, both: e.both }); });
    return true;
  };
  /* A question: the answers, then the right one lights at the first press of Next. */
  const quiz = function(s, A){
    let list = s.answers.slice(0, 6); const good = list.filter(function(a){ return a.good; }).length;
    if (!good) say('No answer is marked as right ([x]): nothing lights up.');
    if (!/[?\uff1f]/.test(s.title)) say('The title of the quiz is not a question: write the full question there.');
    /* The place of the right answer changes from one question to the next, unless the answers speak of
       each other ("all of the above", "A and B"). */
    const fixed = list.some(function(a){ return /\b(above|below|ci-dessus|ci-dessous|all of|none of|toutes|tous les|aucune|both|les deux|[A-D] (and|et|or|ou) [A-D])\b/i.test(a.text); });
    if (good === 1 && !fixed && list.length > 2){
      let to = (Array.from(s.title + list.map(function(a){ return a.text; }).join('')).reduce(function(a, c){ return Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; }, 2166136261) >>> 16) % list.length; if (to === lastGood) to = (to + 1) % list.length;
      const g = list.filter(function(a){ return a.good; })[0]; list = list.filter(function(a){ return a !== g; }); list.splice(to, 0, g); lastGood = to;
    }
    const why = s.because ? clean(s.because) : '', ah = A.h - (why ? 150 : 0), short = list.every(function(a){ return a.text.length <= 60; }), cols = short && list.length > 3 ? 2 : 1, rows = Math.ceil(list.length / cols), gap = 30;
    const w = (A.w - gap * (cols - 1)) / cols, h = Math.min(190, (ah - gap * (rows - 1)) / rows), y0 = A.y + (ah - h * rows - gap * (rows - 1)) / 2;
    const size = Math.min.apply(null, list.map(function(a){ return fit(a.text, w - 230, h - 24, 42, 26) || 26; }));
    list.forEach(function(a, i){
      const x = A.x + (i % cols) * (w + gap), y = y0 + Math.floor(i / cols) * (h + gap), d = { delay: i * 150 }, th = needs(a.text, w - 230, size).h;
      box(x, y, w, h, d); text_('ABCDEF'[i], x + 30, y + (h - 70) / 2, 70, 70, 56, { color: 'accent', bold: true, font: 'display', align: 'center', delay: d.delay });
      text_(a.text, x + 124, y + (h - th) / 2, w - 230, th + 4, size, d);
      if (a.good){ box(x, y, w, h, { outline: 6, fill: 'accent', click: 1 }); icon('check-circle', x + w - 92, y + (h - 64) / 2, 64, { click: 1 }); }
    });
    if (why){ const sz = fit(why, FULL - 60, 120, 36, 28) || 28; text_(why, A.x + 30, A.y + A.h - 128, A.w - 60, 124, sz, { align: 'center', click: 1 }); }
    lastShape = 'quiz'; return true;
  };
  const chart = function(s, A){
    const v = clean(s.chart), kind = /donut|pie|camembert/i.test(v) ? 'donut' : /line|courbe/i.test(v) ? 'line' : 'bar', unit = v.replace(/\b(bars?|lines?|donut|pie|courbe|barres?|camembert|chart)\b/ig, '').replace(/[|,]/g, ' ').trim().slice(0, 8);
    const rows = s.cards.concat(s.rows).map(function(c){ const num = c[c.length - 1].replace(/[^\d.,-]/g, '').replace(/[ ,](?=\d{3}\b)/g, '').replace(',', '.'); return { l: c[c.length - 2] || '', v: num === '' ? NaN : parseFloat(num) }; }).filter(function(r){ return r.l && isFinite(r.v); }).slice(0, 12);
    if (rows.length < 2){ say('The chart needs at least two lines "- name | number".'); return false; }
    if (rows.some(function(r){ return r.l.length > 14; })) say('Some names under the chart are long and may be hidden: 14 letters at most.');
    add('chart', A.x, A.y, A.w, A.h, { kind: kind, rows: rows, unit: unit ? (unit === '%' ? '%' : ' ' + unit) : '', values: true, grid: kind !== 'donut', color: 'accent' });
    if (!s.source || /moyen|average|exemple|example|grandeur|estim|approx|typical/i.test(flat(s.source))) say('The chart has no real source: check its numbers.');
    lastShape = 'chart'; return true;
  };
  const code = function(c, A){
    const t = c.text.join('\n').replace(/^\n+|\n+$/g, ''), ls = t.split('\n'), long = Math.max.apply(null, ls.map(function(l){ return l.length; }));
    const size = Math.floor(Math.min(38, (A.h - 110) / (ls.length * 1.55), (A.w - 90) / (long * .61)));
    if (size < 24) say('The code is long: hard to read from the back of the room.');
    const h = Math.min(A.h, ls.length * Math.max(16, size) * 1.55 + 120);
    add('code', A.x, A.y + (A.h - h) / 2, A.w, h, { code: t, lang: c.lang || 'plain', size: Math.max(16, size), lines: false, frame: 'window' }); lastShape = 'code'; return true;
  };
  const words = function(t, A, max, o){
    const size = fit(t, A.w, A.h, max, 28, o && o.font, o && o.bold) || 28, h = needs(t, A.w, size, o && o.font, o && o.bold).h;
    if (h > A.h) say('There is too much text on this slide.');
    text_(t, A.x, A.y + (A.h - h) / 2, A.w, h + 6, size, o); return h;
  };

  /* ---- The cover ---- */
  if (src.title){
    start('', src.note); const v = src.cover, has = v.object ? object(v.object, 1130, 130, 700, 800) : false; let w = has ? 1000 : v.icon ? 1080 : FULL;
    /* No 3D object and no icon: the first three icons of the deck, so the cover is never bare. */
    const seen = []; if (!has && !v.icon) src.slides.forEach(function(s){ s.cards.concat(s.columns.reduce(function(a, c){ return a.concat(c.items); }, [])).forEach(function(c){ const n = slugOf(c[0]); if (c.length > 1 && seen.length < 3 && hasIcon(n) && !/^(arrow|check|x$|star$|circle$)/.test(n) && seen.indexOf(n) < 0) seen.push(n); }); });
    if (seen.length === 3){
      w = 1060; [[1290, 150, 330], [1530, 440, 300], [1250, 600, 260]].forEach(function(b, i){ box(b[0], b[1], b[2], b[2], { kind: 'circle', radius: 0, delay: 150 + i * 150 }); icon(seen[i], b[0] + b[2] * .24, b[1] + b[2] * .24, b[2] * .52, { delay: 250 + i * 150 }); });
    }
    if (!has && v.icon){ const n = iconFor(v.icon); if (n){ box(1284, 280, 520, 520, { kind: 'circle', radius: 0, delay: 200 }); icon(n, 1399, 395, 290, { delay: 350 }); } }
    const ts = fit(src.title, w, 480, 120, 64, 'display', true) || 64, th = needs(src.title, w, ts, 'display', true).h, ss = src.subtitle ? fit(src.subtitle, w, 150, 44, 30) || 30 : 0, sh = ss ? needs(src.subtitle, w, ss).h : 0;
    let y = (1000 - (src.label ? 62 : 0) - th - (sh ? sh + 36 : 0) - (src.by ? 90 : 0)) / 2;
    if (src.label){ text_(src.label.toUpperCase(), L, y, w, 44, 30, { color: 'accent', font: 'mono' }); y += 62; }
    text_(src.title, L, y, w, th + 8, ts, { font: 'display', bold: true, enter: 'rise' }); y += th + 36;
    if (sh){ text_(src.subtitle, L, y, w, sh + 6, ss, { color: 'muted', delay: 250 }); y += sh; }
    if (src.by) text_(src.by, L, y + 44, w, 46, 32, { delay: 400 });
  } else report.push({ slide: 0, text: 'The deck has no title (a line that starts with one #).' });

  /* ---- The other slides ---- */
  const END = /^(merci|thank you|thanks|any questions|questions|des questions|vos questions|¿?preguntas|gracias|fragen|danke|domande|grazie|perguntas|obrigad)/i;
  const draw = function(s, title, last){
    if (s.chapter){ const c = cells(s.chapter); chapter = /^(none|aucun|-)?$/i.test(c[0]) ? null : { name: c[0], icon: c[1] ? iconFor(c[1]) : '' }; }
    if (last && END.test(flat(s.title))) chapter = null;
    const empty = !s.cards.length && !s.steps.length && !s.rows.length && !s.columns.length && !s.arrows.length && !s.answers.length && !s.code && !s.big && !s.real && !s.chart;
    /* The end, or a slide that is one sentence. */
    if (empty && !s.lines.length && !s.object){
      start('', s.note); const i = s.icon ? iconFor(s.icon) : '';
      if (i) icon(i, 870, 210, 180);
      words(title, { x: 220, y: i ? 410 : 240, w: 1480, h: i ? 380 : 560 }, 110, { font: 'display', bold: true, align: 'center', enter: 'rise' });
      if (s.remember) bar(clean(s.remember)); lastShape = 'one'; return;
    }
    start(title, s.note);
    const A = { x: L, y: TOP, w: FULL, h: (s.remember ? 866 : 950) - TOP };
    if (s.source){ A.h -= 50; text_((lang === 'FR' ? 'Source : ' : 'Source: ') + clean(s.source), L, A.y + A.h + 14, FULL, 36, 26, { color: 'muted', delay: 400 }); }
    let has = false;
    /* Many cards that only name the parts of the 3D object: the object says it, their words go to the notes
       (beside it they would not fit, and the slide would be cut in two). */
    if (s.object && s.cards.length > 3){
      const lab = cells(s.object).slice(1).map(flat), named = s.cards.map(function(c){ return card(c); });
      if (named.every(function(c){ return lab.indexOf(flat(c.title)) >= 0; })){
        S.note = (S.note ? S.note + ' ' : '') + named.map(function(c){ return c.title + (c.text ? ': ' + c.text : ''); }).join('. ') + '.';
        say('The cards only name the parts of the 3D object: the object is shown large and their sentences are in the speaker notes.');
        if (object(s.object, L + 200, A.y - 10, FULL - 400, A.h + 10)){ if (s.remember) bar(clean(s.remember)); lastShape = 'object'; return; }
      }
    }
    /* A 3D object takes the right side; not beside something that needs the whole width. */
    if (s.object){
      if (s.arrows.length || s.real || s.answers.length || s.steps.length > 5 || s.cards.length > 5) say('The slide is already full: the 3D object is left out.');
      else { const c0 = cells(s.object), long = Math.max.apply(null, c0.slice(1).map(function(t){ return t.length; }).concat(0)), ow = s.rows.length || s.columns.length || s.chart || s.code ? 560 : long > 13 ? 950 : long > 9 ? 880 : long ? 760 : 680; has = object(s.object, R - ow + 16, A.y - 10, ow, A.h + 10); if (has) A.w = FULL - ow - 20; }
    }
    /* Plain sentences: above the main block, or alone in large letters. */
    const lead = s.lines.join(empty ? '\n\n' : ' ');
    if (empty){
      const big = lead.length < 140, pic = !has && s.icon ? iconFor(s.icon) : '';
      if (pic) icon(pic, 870, A.y + 30, 180, { delay: 150 });
      if (lead) words(lead, has ? { x: A.x, y: A.y, w: A.w, h: A.h - 40 } : { x: L + 130, y: A.y + (pic ? 220 : 0), w: FULL - 260, h: A.h - 40 - (pic ? 220 : 0) }, big ? 84 : 56, { font: big ? 'display' : 'body', color: big ? 'accent' : 'fg', align: has ? 'left' : 'center', delay: 250 }); if (s.remember) bar(clean(s.remember)); lastShape = 'words'; return; }
    const top = function(t){ const size = fit(t, A.w, 100, 36, 28) || 28, h = needs(t, A.w, size).h; text_(t, A.x, A.y, A.w, h + 4, size, { color: 'muted' }); A.y += h + 26; A.h -= h + 26; };
    if (lead) top(lead);
    let ok = true; const mark = S.items.length;
    if (s.big){
      const c = cells(s.big), t = c.slice(1).join(' '), more = s.cards.length ? .5 : 1, H = A.h * more, bs = fit(c[0], A.w, H * (t ? .62 : 1), 300, 90, 'display', true) || 90, bh = needs(c[0], A.w, bs, 'display', true).h, ss = t ? fit(t, A.w - 80, H - bh - 10, 52, 28) || 28 : 0, sh = t ? needs(t, A.w - 80, ss).h : 0, y = A.y + (H - bh - sh) / 2, al = has ? 'left' : 'center';
      text_(c[0], A.x, y, A.w, bh, bs, { font: 'display', bold: true, color: 'accent', align: al, enter: 'rise' });
      if (t) text_(t, has ? A.x : A.x + 40, y + bh, A.w - 80, sh + 6, ss, { align: al, delay: 300 });
      lastShape = 'big'; if (s.cards.length) ok = cards(s.cards.map(function(c2){ return card(c2); }), { x: A.x, y: A.y + H + 24, w: A.w, h: A.h - H - 24 }, false);
    } else if (s.real){
      /* The real thing in a bar, then one card for each of its parts. */
      const t = clean(s.real), size = fit(t, FULL - 80, 120, 54, 28, 'mono') || 28, h = Math.max(120, needs(t, FULL - 80, size, 'mono').h + 44);
      box(L, A.y, FULL, h); text_(t, L + 40, A.y + (h - needs(t, FULL - 80, size, 'mono').h) / 2, FULL - 80, h - 40, size, { font: 'mono', align: 'center' });
      const list = s.cards.concat(s.steps).map(function(c){ return card(c); });
      if (list.length) ok = grid(list, { x: L, y: A.y + h + 40, w: FULL, h: A.h - h - 40 }, list.length > 5 ? Math.ceil(list.length / 2) : list.length, { delay: 250 }) || grid(list, { x: L, y: A.y + h + 40, w: FULL, h: A.h - h - 40 }, Math.min(4, Math.ceil(list.length / 2)), { delay: 250 });
      lastShape = 'real';
    } else if (s.answers.length) ok = quiz(s, A);
    else if (s.chart) ok = chart(s, A) || cards(s.cards.map(function(c){ return card(c, true); }), A, has);
    else if (s.arrows.length){
      ok = diagram(s, A);
    }
    else if (s.columns.length > 1) ok = columns(s.columns.slice(0, 3), A);
    else if (s.rows.length > 1) ok = table(s.rows, A);
    else if (s.code){
      const both = s.cards.length > 0; ok = code(s.code, both ? { x: A.x, y: A.y, w: A.w * .56, h: A.h } : A);
      if (both) ok = cards(s.cards.map(function(c){ return card(c); }), { x: A.x + A.w * .56 + 40, y: A.y, w: A.w * .44 - 40, h: A.h }, true) && ok;
    }
    else if (s.steps.length) ok = steps(s.steps.map(function(c){ return c.length === 3 ? card(c.slice(1)) : card(c, c.length === 2); }), A, has);
    else {
      let list = s.cards; if (s.columns.length) list = list.concat(s.columns[0].items);
      ok = list.length ? cards(list.map(function(c){ return card(c); }), A, has) : true;
    }
    if (!ok){
      S.items.length = mark;
      const key = s.rows.length > 3 ? 'rows' : s.steps.length > 3 ? 'steps' : s.cards.length > 1 && !s.arrows.length ? 'cards' : '';
      if (key){
        /* Too much for one slide: the rest goes on a second one with the same title. */
        const list = s[key], head = key === 'rows' ? list.slice(0, 1) : [], body = list.slice(head.length), half = Math.ceil(body.length / 2);
        slides.pop(); const one = Object.assign({}, s, { remember: '', chapter: '' }), two = Object.assign({}, s, { chapter: '', object: '', lines: [], note: '' });
        one[key] = head.concat(body.slice(0, half)); two[key] = head.concat(body.slice(half));
        draw(one, title, false); say('Too much for one slide: it is now two.'); draw(two, title.replace(/ \([^)]*\)$/, '') + W.more, last); return;
      }
      if (s.arrows.length){
        say('The diagram has too many boxes: its arrows are written as a list.');
        ok = stack(s.arrows.slice(0, 7).map(function(e){ return { icon: '', title: e.a + ' \u2192 ' + e.b, text: e.label }; }), A);
      }
      if (!ok){ say('The text is too long: small letters are used, shorten it.'); words([].concat(s.cards, s.steps, s.rows).map(function(c){ return c.join(': '); }).join('\n').slice(0, 1200), A, 34); }
    }
    if (s.remember) bar(clean(s.remember));
  };
  if (total && got.length + 1 < total) report.push({ slide: 0, text: 'The AI announced ' + total + ' slides and wrote ' + (got.length + 1) + ': ask it to continue.' });
  /* "Quiz: which side...?" keeps only the question. */
  src.slides.forEach(function(s){ if (s.answers.length) s.title = s.title.replace(/^quiz\s*[:\u2013-]\s*(?=.{8,}\?)/i, '').replace(/^./, function(c){ return c.toUpperCase(); }); });
  /* The guide's own English words, left as they are in a deck in another language. */
  const close = src.slides[src.slides.length - 1]; if (close && lang !== 'EN' && /^any questions\s*\??$/i.test(close.title)) close.title = WORDS[lang].end;
  src.slides.slice(0, 120).forEach(function(s, i){ draw(s, s.title, i === src.slides.length - 1); });
  if (src.slides.length){
    const l = src.slides[src.slides.length - 1];
    if (!END.test(flat(l.title)) && !l.note && src.slides.some(function(s){ return s.note; })) say('The text seems to stop in the middle of this slide: ask the AI to continue, or finish the slide yourself.');
    const mute = slides.filter(function(s, i){ return i && !s.note; }).length;
    if (mute > slides.length / 2) report.push({ slide: 0, text: 'Most slides have no speaker notes.' });
  }
  return { deck: { title: src.title || (src.slides[0] && src.slides[0].title) || 'Presentation', lang: lang === 'FR' ? 'FR' : 'EN', theme: { preset: preset }, slides: slides }, report: report };
}
