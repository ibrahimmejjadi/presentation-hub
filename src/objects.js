/* The 3D object library (Phase C). Each object: id (stored on slides as props.kind), a name and
   a one-line description for the gallery, its builder (takes a palette made from the chosen
   color), its loop length in seconds and its rest point (fraction of the loop where it stops). */
import { buildHub } from './scenes/hub.js';
import { buildCover } from './scenes/cover.js';
import { buildStages } from './scenes/stages.js';
import { buildException } from './scenes/exception.js';
import { buildProduct } from './scenes/product.js';
import { buildAdapt } from './scenes/adapt.js';
import { buildFin } from './scenes/fin.js';
import { buildBars } from './scenes/bars.js';
import { buildStack } from './scenes/stack.js';
import { buildNetwork } from './scenes/network.js';
import { buildGyro } from './scenes/gyro.js';
import { VIBE_OBJECTS } from './scenes/vibe.js';
import { FIELD_OBJECTS } from './scenes/fields.js';
import { LOGO_OBJECT } from './scenes/logo3d.js';
import { ARROW_OBJECTS } from './scenes/arrow.js';
import { SUPERVISION_OBJECTS } from './scenes/supervision.js';
import { EARTH_OBJECTS } from './scenes/earth.js';
import { IDEA_OBJECTS } from './scenes/ideas.js';
import { ICON_OBJECTS } from './scenes/icon3d.js';
import { CUTAWAY_OBJECTS } from './scenes/cutaway.js';
import { WORLD_OBJECTS } from './scenes/world.js';
import { TOPIC_OBJECTS } from './scenes/topics.js';

export const OBJECTS = [
  { id: 'core', name: 'Core', desc: 'A faceted core with panels orbiting it. A calm opener or section title.', build: buildHub, loop: 10, rest: 1 },
  { id: 'network', name: 'Network graph', desc: 'Linked nodes; a pulse travels the links and lights each node. Networks, systems, flows.', build: buildNetwork, loop: 6, rest: .9 },
  { id: 'bars', name: 'Growth bars', desc: 'Bars rise one after another, the last one highlighted. Results, progress, comparisons.', build: buildBars, loop: 6, rest: .78 },
  { id: 'stack', name: 'Layer stack', desc: 'Plates drop in and stack into a tower. Layers, levels, architecture.', build: buildStack, loop: 7, rest: .75 },
  { id: 'gyro', name: 'Gyroscope', desc: 'Three rings turning around a core. Balance, how parts work together.', build: buildGyro, loop: 8, rest: 1 },
  { id: 'ring', name: 'Node ring', desc: 'Seven nodes around a core, some lit. Parts of a whole, a list of principles.', build: buildCover, loop: 6, rest: 1 },
  { id: 'stages', name: 'Stages', desc: 'Blocks appear one by one past checkpoint gates. Steps, phases, a timeline.', build: buildStages, loop: 7, rest: .8 },
  { id: 'escalation', name: 'Escalation', desc: 'One item leaves its group and rises to a higher level. Limits, alerts, escalation.', build: buildException, loop: 5, rest: 1 },
  { id: 'assembly', name: 'Assembly', desc: 'Pieces fly together into a cube, then a scan checks it. Building, quality, delivery.', build: buildProduct, loop: 8, rest: .74 },
  { id: 'morph', name: 'Morph', desc: 'One shape smoothly changes form. Change, adaptation, flexibility.', build: buildAdapt, loop: 10.8, rest: 1 },
  { id: 'orbits', name: 'Orbits', desc: 'A sphere of points with four orbits. A calm closing or summary.', build: buildFin, loop: 8, rest: 1 }
/* Added for the vibe-coding talk (scenes/vibe.js): balance scale, prompt to code, engineered
   tower, security shield, terminal, vibe tower, gears. */
/* Added after the coverage test, for fields outside IT (scenes/fields.js): people, globe,
   molecule, heart. */
].concat(VIBE_OBJECTS, FIELD_OBJECTS, ARROW_OBJECTS, SUPERVISION_OBJECTS, EARTH_OBJECTS, IDEA_OBJECTS, ICON_OBJECTS, CUTAWAY_OBJECTS, WORLD_OBJECTS, TOPIC_OBJECTS);
export const OBJECT_BY_ID = { logo3d: LOGO_OBJECT };
OBJECTS.forEach(function(o){ OBJECT_BY_ID[o.id] = o; });
/* The 3D panel shows the objects in these groups (1.6.0); one that is in no group comes last. */
const GROUPS = [
  ['Ideas and methods', 'core ring gyro gears morph orbits target bulb rocket book arrow scale stages assembly escalation tower vibe-tower stack bars'],
  ['Computers and networks', 'network link clocks padlock shield terminal prompt backup globe'],
  ['Space and Earth', 'solar eclipse black-hole earthquake volcano water-cycle'],
  ['Life and health', 'heart heart-cut antibodies dna molecule leaf bee people'],
  ['Everyday life', 'engine tajine oven smoke bell tuning loan wall pitch crossroads']
];
export const OBJECT_GROUPS = (function(){
  const seen = {}, out = GROUPS.map(function(g){ return { name: g[0], list: g[1].split(' ').filter(function(id){ return OBJECT_BY_ID[id]; }).map(function(id){ seen[id] = 1; return OBJECT_BY_ID[id]; }) }; });
  out.push({ name: 'More', list: OBJECTS.filter(function(o){ return !seen[o.id]; }) });
  return out.filter(function(g){ return g.list.length; });
})();

/* The view settings of a 3D object on a slide (Phase 4a), from its props, for the engine:
   { yaw, pitch (degrees), zoom (1 = 100%), rest (fraction of the loop where it stops), spin }.
   null when nothing is changed, so the object looks exactly as before. */
export const VIEW_DEFAULT = { yaw: 0, pitch: 0, zoom: 100, spin: true };
export function objectView(p){
  if (!p) return null;
  const has = (p.yaw || 0) !== 0 || (p.pitch || 0) !== 0 || (p.zoom != null && p.zoom !== 100) || typeof p.pose === 'number' || p.spin === false;
  if (!has) return null;
  return { yaw: p.yaw || 0, pitch: p.pitch || 0, zoom: (p.zoom || 100) / 100, rest: typeof p.pose === 'number' ? p.pose / 100 : null, spin: p.spin !== false };
}
/* The default stop pose of an object, in % of its loop. */
export function defaultPose(kind){ const d = OBJECT_BY_ID[kind]; return d ? Math.round(d.rest * 100) : 100; }
