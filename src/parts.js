/* Settings for an object's parts (Phase 4b, all 18 objects; the 7 shared with the first deck keep their
   look because that deck passes no settings). Plain data, so the deck format (store.js), the builders and the editor share it without
   loading Three.js twice. Each setting: key, label, kind ('range', 'toggle' or 'choice'), its
   range or options, and its default. With every setting at its default, a builder makes exactly the object it made before.

   partsOf(kind, raw)     every setting, defaults filled in (for the builders)
   partsStored(kind, raw) only the settings changed from the default, or null (for the deck file) */
import { hasIcon } from './icons.js';
export const PARTS = {
  bars: [
    { key: 'count', label: 'Bars', kind: 'range', min: 3, max: 8, step: 1, def: 5, unit: '' },
    { key: 'height', label: 'Height', kind: 'range', min: 60, max: 140, step: 5, def: 100, unit: '%' },
    { key: 'move', label: 'Bars rise and fall', kind: 'toggle', def: true, hint: 'Off: the bars stay grown; the object still turns slowly.' }
  ],
  stack: [
    { key: 'count', label: 'Plates', kind: 'range', min: 3, max: 8, step: 1, def: 5, unit: '' },
    { key: 'gap', label: 'Gap', kind: 'range', min: 60, max: 160, step: 5, def: 100, unit: '%' },
    { key: 'move', label: 'Plates drop in', kind: 'toggle', def: true, hint: 'Off: the tower stays built; it still turns slowly.' }
  ],
  gyro: [
    { key: 'count', label: 'Rings', kind: 'range', min: 1, max: 4, step: 1, def: 3, unit: '' },
    { key: 'size', label: 'Ring size', kind: 'range', min: 70, max: 130, step: 5, def: 100, unit: '%' },
    { key: 'move', label: 'Rings swing out', kind: 'toggle', def: true, hint: 'Off: the rings only turn around the core.' }
  ],
  /* ---- the other 15 objects (Phase 4b, second step, 24 Nov 2026) ---- */
  network: [
    { key: 'size', label: 'Node size', kind: 'range', min: 60, max: 160, step: 5, def: 100, unit: '%' },
    { key: 'move', label: 'Pulse travels', kind: 'toggle', def: true, hint: 'Off: every node stays lit; the graph still turns.' }
  ],
  gears: [
    { key: 'count', label: 'Gears', kind: 'range', min: 2, max: 3, step: 1, def: 3, unit: '' },
    { key: 'move', label: 'Gears turn', kind: 'toggle', def: true, hint: 'Off: the gears stand still; the object still sways.' }
  ],
  terminal: [
    { key: 'count', label: 'Lines', kind: 'range', min: 2, max: 6, step: 1, def: 6, unit: '' },
    { key: 'move', label: 'Lines type out', kind: 'toggle', def: true, hint: 'Off: the lines stay written; the cursor still blinks.' }
  ],
  prompt: [
    { key: 'count', label: 'Code lines', kind: 'range', min: 2, max: 6, step: 1, def: 6, unit: '' },
    { key: 'move', label: 'Prompt flows into code', kind: 'toggle', def: true, hint: 'Off: everything stays written.' }
  ],
  /* ---- objects for other fields (0.8.0, scenes/fields.js) ---- */
  people: [
    { key: 'count', label: 'People', kind: 'range', min: 3, max: 7, step: 1, def: 5, unit: '' },
    { key: 'move', label: 'People arrive', kind: 'toggle', def: true, hint: 'Off: everyone is there from the start; the group still sways.' }
  ],
  globe: [
    { key: 'count', label: 'Places', kind: 'range', min: 0, max: 6, step: 1, def: 4, unit: '' },
    { key: 'move', label: 'Routes travel', kind: 'toggle', def: true, hint: 'Off: the routes stay drawn; the globe still turns.' }
  ],
  molecule: [
    { key: 'shape', label: 'Shape', kind: 'choice', def: 'methane', options: [['water', 'Water'], ['methane', 'Methane'], ['ring', 'Ring']], hint: 'Water: 3 atoms. Methane: 5. Ring: 12, like benzene.' },
    { key: 'move', label: 'Atoms tremble', kind: 'toggle', def: true, hint: 'Off: the atoms stay still; the molecule still turns.' }
  ],
  heart: [
    { key: 'line', label: 'Pulse line', kind: 'toggle', def: true, hint: 'The line behind the heart.' },
    { key: 'move', label: 'Heart beats', kind: 'toggle', def: true, hint: 'Off: the heart is still; it still sways slowly.' }
  ],
  scale: [
    { key: 'swing', label: 'Tipping', kind: 'range', min: 0, max: 200, step: 10, def: 100, unit: '%' },
    { key: 'rest', label: 'Comes to rest', kind: 'choice', def: 'level', options: [['level', 'Level'], ['yes', 'YES down'], ['no', 'NO down']], hint: 'Which side wins in the end.' }
  ],
  tower: [
    { key: 'count', label: 'Floors', kind: 'range', min: 5, max: 12, step: 1, def: 9, unit: '' },
    { key: 'move', label: 'A block is tested', kind: 'toggle', def: true, hint: 'Off: no block slides out; the tower still builds up.' }
  ],
  'vibe-tower': [
    { key: 'count', label: 'Blocks', kind: 'range', min: 6, max: 14, step: 1, def: 11, unit: '' },
    { key: 'move', label: 'Tower collapses', kind: 'toggle', def: true, hint: 'Off: the pile stays standing, leaning.' }
  ],
  volcano: [
    { key: 'ash', label: 'Ash cloud', kind: 'toggle', def: true, hint: 'Off: no ash rises from the crater.' },
    { key: 'move', label: 'Erupts', kind: 'toggle', def: true, hint: 'Off: it stays in the middle of the eruption; it still turns slowly.' }
  ],
  /* ---- 21 Dec 2026 (scenes/ideas.js, scenes/icon3d.js) ---- */
  rocket: [{ key: 'move', label: 'Takes off', kind: 'toggle', def: true, hint: 'Off: it is already flying.' }],
  bulb: [{ key: 'move', label: 'Lights up', kind: 'toggle', def: true, hint: 'Off: it stays lit.' }],
  target: [{ key: 'move', label: 'Arrow flies in', kind: 'toggle', def: true, hint: 'Off: the arrow is already in the middle.' }],
  dna: [{ key: 'move', label: 'Grows', kind: 'toggle', def: true, hint: 'Off: it is whole from the start; it still turns.' }],
  book: [{ key: 'move', label: 'Opens and turns pages', kind: 'toggle', def: true, hint: 'Off: it stays open.' }],
  solar: [
    { key: 'count', label: 'Planets', kind: 'range', min: 1, max: 8, step: 1, def: 8, unit: '', hint: 'From the Sun outward: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune. Sizes and distances are not to scale.' },
    { key: 'move', label: 'Planets appear', kind: 'toggle', def: true, hint: 'Off: they are all there from the start; they still turn around the Sun.' }
  ],
  /* kind 'icon': the name of an icon of the library (icons.js). */
  icon3d: [
    { key: 'icon', label: 'Icon', kind: 'icon', def: 'trophy' },
    { key: 'move', label: 'Pieces lock together', kind: 'toggle', def: true, hint: 'Off: it stays whole; it still sways slowly.' }
  ],
  link: [
    { key: 'device', label: 'Devices', kind: 'choice', def: 'real', options: [['real', 'Routers (real box)'], ['router', 'Routers (symbol)'], ['server', 'Servers']], hint: 'Real box: a rack-mount router with ports and lights. Symbol: a round body with crossed arrows, like the network diagram.' }
  ],
  shield: [
    { key: 'arrow', label: 'Arrow and crack', kind: 'toggle', def: true },
    { key: 'smoke', label: 'Smoke', kind: 'toggle', def: true },
    { key: 'virus', label: 'Virus and code', kind: 'toggle', def: true }
  ],
  core: [
    { key: 'count', label: 'Panels', kind: 'range', min: 3, max: 9, step: 1, def: 6, unit: '' },
    { key: 'rings', label: 'Rings', kind: 'range', min: 0, max: 3, step: 1, def: 3, unit: '' },
    { key: 'move', label: 'Parts turn', kind: 'toggle', def: true, hint: 'Off: the core and the panels stand still.' }
  ],
  ring: [
    { key: 'count', label: 'Nodes', kind: 'range', min: 3, max: 10, step: 1, def: 7, unit: '' },
    { key: 'lit', label: 'Lit nodes', kind: 'range', min: 0, max: 10, step: 1, def: 4, unit: '', hint: 'Counted from the end of the ring.' },
    { key: 'move', label: 'Lit nodes pulse', kind: 'toggle', def: true }
  ],
  stages: [
    { key: 'count', label: 'Stages', kind: 'range', min: 2, max: 6, step: 1, def: 4, unit: '' },
    { key: 'move', label: 'Stages appear one by one', kind: 'toggle', def: true, hint: 'Off: every stage stays built.' }
  ],
  escalation: [
    { key: 'count', label: 'Items', kind: 'range', min: 4, max: 8, step: 1, def: 6, unit: '' },
    { key: 'move', label: 'An item escalates', kind: 'toggle', def: true, hint: 'Off: the items only circle inside the cage.' }
  ],
  assembly: [
    { key: 'count', label: 'Blocks per side', kind: 'range', min: 2, max: 4, step: 1, def: 3, unit: '' },
    { key: 'move', label: 'Pieces fly in', kind: 'toggle', def: true, hint: 'Off: the cube stays built.' },
    { key: 'scan', label: 'Quality scan', kind: 'toggle', def: true }
  ],
  morph: [
    { key: 'move', label: 'Changes shape', kind: 'toggle', def: true, hint: 'Off: it stays a sphere and only turns.' },
    { key: 'rings', label: 'Rings', kind: 'toggle', def: true }
  ],
  orbits: [
    { key: 'count', label: 'Orbits', kind: 'range', min: 1, max: 4, step: 1, def: 4, unit: '' },
    { key: 'points', label: 'Points', kind: 'range', min: 500, max: 3000, step: 250, def: 1500, unit: '' },
    { key: 'move', label: 'Orbits turn', kind: 'toggle', def: true }
  ],
  /* ---- 25 Dec 2026 (scenes/cutaway.js, world.js, topics.js) ---- */
  'heart-cut': [{ key: 'move', label: 'Heart beats', kind: 'toggle', def: true, hint: 'Off: it rests between two beats.' }],
  engine: [{ key: 'move', label: 'Engine runs', kind: 'toggle', def: true, hint: 'Off: it stops at the start of the power stroke.' }],
  leaf: [{ key: 'move', label: 'Everything moves', kind: 'toggle', def: true, hint: 'Off: a still picture.' }],
  tajine: [
    { key: 'lift', label: 'The lid lifts', kind: 'toggle', def: false, hint: 'On: the tajine is closed, then the lid lifts and shows the dish. Off: it is cut open.' },
    { key: 'move', label: 'Steam moves', kind: 'toggle', def: true, hint: 'Off: a still picture.' }
  ],
  'water-cycle': [{ key: 'move', label: 'The water moves', kind: 'toggle', def: true, hint: 'Off: it stops while it rains.' }],
  smoke: [{ key: 'move', label: 'The smoke comes down', kind: 'toggle', def: true, hint: 'Off: it stops with the person bent low.' }],
  oven: [{ key: 'move', label: 'Loaves go in and out', kind: 'toggle', def: true, hint: 'Off: the bread is baked and out.' }],
  eclipse: [
    { key: 'tilt', label: 'Tilted orbit', kind: 'toggle', def: false, hint: 'On: the shadow passes above, then below, then hits the Earth: why an eclipse is rare.' },
    { key: 'move', label: 'The Moon moves', kind: 'toggle', def: true, hint: 'Off: it stops in the middle of the eclipse.' }
  ],
  'black-hole': [
    { key: 'merge', label: 'Two that merge', kind: 'toggle', def: false, hint: 'On: two black holes circle, join and send ripples.' },
    { key: 'move', label: 'Matter falls in', kind: 'toggle', def: true, hint: 'Off: a still picture.' }
  ],
  earthquake: [
    { key: 'trace', label: 'Seismograph', kind: 'toggle', def: true, hint: 'The strip with the line that jumps.' },
    { key: 'move', label: 'The ground slips', kind: 'toggle', def: true, hint: 'Off: it stops after the slip.' }
  ],
  pitch: [{ key: 'move', label: 'Players move', kind: 'toggle', def: true, hint: 'Off: it stops when the gap is open.' }],
  crossroads: [
    { key: 'kind', label: 'Shape', kind: 'choice', def: 'cross', options: [['cross', 'Crossroads'], ['round', 'Roundabout']], hint: 'Crossroads: the car on the right goes first. Roundabout: the car that enters waits. Traffic keeps to the right.' },
    { key: 'move', label: 'Cars move', kind: 'toggle', def: true, hint: 'Off: the cars wait.' }
  ],
  bell: [{ key: 'move', label: 'The bell rings', kind: 'toggle', def: true, hint: 'Off: it hangs still, with its sound around it.' }],
  tuning: [{ key: 'move', label: 'Waves fall into step', kind: 'toggle', def: true, hint: 'Off: they are all in step.' }],
  bee: [{ key: 'move', label: 'The bee dances', kind: 'toggle', def: true, hint: 'Off: it hovers in one place.' }],
  antibodies: [{ key: 'move', label: 'Antibodies arrive', kind: 'toggle', def: true, hint: 'Off: the germ is covered.' }],
  wall: [{ key: 'move', label: 'The panel falls', kind: 'toggle', def: true, hint: 'Off: the wall is open.' }],
  backup: [{ key: 'move', label: 'Disaster and rebuilding', kind: 'toggle', def: true, hint: 'Off: it stops after the disaster.' }],
  loan: [{ key: 'move', label: 'Payments arrive', kind: 'toggle', def: true, hint: 'Off: three payments are made.' }]
};
export function hasParts(kind){ return !!PARTS[kind]; }
function one(s, v){
  if (s.kind === 'toggle') return v === false ? false : (v === true ? true : s.def);
  if (s.kind === 'icon') return typeof v === 'string' && hasIcon(v) ? v : s.def;
  if (s.kind === 'choice') return s.options.some(function(o){ return o[0] === v; }) ? v : s.def;
  if (typeof v !== 'number' || !isFinite(v)) return s.def;
  return Math.min(s.max, Math.max(s.min, Math.round(v / s.step) * s.step));
}
/* The logo object's "parts" are its outlines (scenes/logo3d.js). They come from a deck file, so every
   number and color is checked and the sizes are capped. */
export function cleanLogo(raw){
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.shapes)) return null;
  const n = function(v, a, b, d){ return typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
  const shapes = [];
  raw.shapes.slice(0, 12).forEach(function(p){
    if (!p || !Array.isArray(p.pts) || !/^#[0-9a-f]{6}$/i.test(p.color)) return;
    const pts = p.pts.slice(0, 200).filter(function(q){ return Array.isArray(q) && isFinite(q[0]) && isFinite(q[1]); }).map(function(q){ return [n(q[0], -5000, 5000, 0), n(q[1], -5000, 5000, 0)]; });
    if (pts.length < 3) return;
    const o = { pts: pts, color: String(p.color), z: n(p.z, -3, 3, 0), depth: n(p.depth, .01, 2, .4), at: n(p.at, 0, .8, 0) };
    if (p.drop === true) o.drop = true;
    shapes.push(o);
  });
  return shapes.length ? { k: n(raw.k, 1, 5000, 100), cx: n(raw.cx, -5000, 5000, 0), ground: n(raw.ground, -5000, 5000, 0), lift: n(raw.lift, -10, 10, 0), shapes: shapes } : null;
}
export function partsOf(kind, raw){
  if (kind === 'logo3d') return cleanLogo(raw);
  const list = PARTS[kind]; if (!list) return null;
  const o = {}, r = raw && typeof raw === 'object' ? raw : {};
  list.forEach(function(s){ o[s.key] = one(s, r[s.key]); });
  return o;
}
export function partsStored(kind, raw){
  if (kind === 'logo3d') return cleanLogo(raw);
  const list = PARTS[kind]; if (!list || !raw || typeof raw !== 'object') return null;
  const o = {}; let any = false;
  list.forEach(function(s){ const v = one(s, raw[s.key]); if (v !== s.def){ o[s.key] = v; any = true; } });
  return any ? o : null;
}

/* Your own labels on an object's parts (0.7.0, after the coverage test: without text the 3D
   objects were decoration outside IT). The slots of an object, in the order of its anchors
   (each builder sets b.anchors in the same order). A label is plain text, up to 40 characters;
   an empty one shows nothing. The count follows the part settings (5 bars: 5 slots). */
const numbered = function(n, word){ return Array.from({ length: n }, function(_, i){ return word + ' ' + (i + 1); }); };
const SLOTS = {
  bars: function(o){ return numbered(o.count, 'Bar'); },
  stack: function(o){ return numbered(o.count, 'Plate').map(function(t, i){ return i === 0 ? t + ' (bottom)' : t; }); },
  scale: function(){ return ['Left pan', 'Right pan']; },
  volcano: function(){ return ['Crater', 'Conduit', 'Magma chamber', 'Ash cloud', 'Lava flow']; },
  rocket: function(){ return ['Nose', 'Body', 'Fins', 'Engine']; },
  bulb: function(){ return ['Above', 'Glass', 'Base']; },
  target: function(){ return ['Target', 'Arrow']; },
  dna: function(){ return ['Top', 'Middle', 'Bottom']; },
  book: function(){ return ['Left page', 'Right page', 'Above']; },
  solar: function(o){ return ['Sun'].concat(['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'].slice(0, o.count)); },
  ring: function(o){ return numbered(o.count, 'Node').map(function(t, i){ return i === 0 ? t + ' (top)' : t; }); },
  network: function(){ return ['Center'].concat(numbered(8, 'Node').map(function(t, i){ return 'Node ' + (i + 2); })); },
  stages: function(o){ return numbered(o.count, 'Stage'); },
  people: function(o){ return numbered(o.count, 'Person'); },
  globe: function(o){ return numbered(o.count, 'Place'); },
  molecule: function(o){ return numbered(o.shape === 'water' ? 3 : (o.shape === 'ring' ? 12 : 5), 'Atom'); },
  'heart-cut': function(){ return ['Right atrium', 'Right ventricle', 'Left atrium', 'Left ventricle', 'Aorta']; },
  engine: function(){ return ['Spark plug', 'Intake', 'Exhaust', 'Piston', 'Connecting rod', 'Crankshaft']; },
  leaf: function(){ return ['Light', 'Water', 'CO2', 'Oxygen', 'Sugar']; },
  tajine: function(){ return ['Lid', 'Steam', 'Drops', 'Dish', 'Fire']; },
  'water-cycle': function(){ return ['Evaporation', 'Cloud', 'Rain', 'River', 'Sea']; },
  smoke: function(){ return ['Smoke', 'Person', 'Exit']; },
  oven: function(){ return ['Oven', 'Loaves']; },
  eclipse: function(){ return ['Sun', 'Moon', 'Earth', 'Shadow']; },
  earthquake: function(){ return ['Focus', 'Surface', 'Fault', 'Waves']; },
  pitch: function(){ return ['Attackers', 'Defenders', 'The gap']; },
  bell: function(){ return ['Bell', 'Sound']; },
  tuning: function(){ return ['Reference', 'The others']; },
  bee: function(){ return ['Bee', 'Honeycomb']; },
  antibodies: function(){ return ['Germ', 'Antibody']; },
  wall: function(){ return ['Wall', 'Opening']; },
  backup: function(){ return ['Server', 'Near copy', 'Far copy']; },
  loan: function(){ return ['Debt', 'Last payment', 'First payment']; },
  'black-hole': function(o){ return o.merge ? ['Black hole', 'Ripples'] : ['Black hole', 'Disc', 'Matter']; },
  crossroads: function(o){ return o.kind === 'round' ? ['In the ring', 'Entering'] : ['First', 'Second', 'Third']; }
};
export const LABEL_MAX = 40;
export function labelSlots(kind, rawParts){ return SLOTS[kind] ? SLOTS[kind](partsOf(kind, rawParts)) : []; }
/* The labels as stored: trimmed, cut to the object's slots, null when all are empty. */
export function labelsStored(kind, rawParts, raw){
  const n = labelSlots(kind, rawParts).length; if (!n || !Array.isArray(raw)) return null;
  const out = raw.slice(0, n).map(function(t){ return String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, LABEL_MAX); });
  while (out.length && !out[out.length - 1]) out.pop();
  return out.some(Boolean) ? out : null;
}
