/* Any icon of the icon library as a solid 3D object (21 Dec 2026).
   The icons are two-tone drawings: a soft shape and the line work over it. Here the soft shape becomes
   a dark body and the line work a thicker accent frame, both with real sides and a back, in the theme's
   materials. The pieces fly in and lock together, the object makes one full turn, then it rests.
   Loop 8 s. Cached geometry: one icon is cut once, whatever the theme. */
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { iconSVG } from '../icons.js';
import { partsOf } from '../parts.js';
import { base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';

const CUT = {}, SIZE = 3.5;
/* Icons drawn with lines (the app's own network symbols): each line becomes a bar with round ends, each
   box or circle a frame. */
function strokeShapes(path, w){
  const r = w / 2, out = [], node = path.userData.node, at = function(k){ return parseFloat(node.getAttribute(k)) || 0; };
  const box = function(target, d){
    const x = at('x') - d, y = at('y') - d, W = at('width') + 2 * d, H = at('height') + 2 * d, q = Math.max(.5, at('rx') + d);
    target.absarc(x + W - q, y + q, q, -Math.PI / 2, 0, false); target.absarc(x + W - q, y + H - q, q, 0, Math.PI / 2, false);
    target.absarc(x + q, y + H - q, q, Math.PI / 2, Math.PI, false); target.absarc(x + q, y + q, q, Math.PI, Math.PI * 1.5, false); target.closePath(); return target;
  };
  if (node.nodeName === 'rect'){ const sh = box(new THREE.Shape(), r); sh.holes.push(box(new THREE.Path(), -r)); return [sh]; }
  if (node.nodeName === 'circle'){
    const ring = function(target, d){ for (let i = 0; i < 4; i++) target.absarc(at('cx'), at('cy'), at('r') + d, i * Math.PI / 2, (i + 1) * Math.PI / 2, false); return target; }, sh = ring(new THREE.Shape(), r);
    sh.holes.push(ring(new THREE.Path(), -r)); return [sh];
  }
  path.subPaths.forEach(function(sp){
    const pts = sp.getPoints(10);
    for (let i = 1; i < pts.length; i++){
      const a = pts[i - 1], b = pts[i]; if (a.distanceTo(b) < .01) continue;
      const q = Math.atan2(b.y - a.y, b.x - a.x), sh = new THREE.Shape(); sh.absarc(b.x, b.y, r, q - Math.PI / 2, q + Math.PI / 2, false); sh.absarc(a.x, a.y, r, q + Math.PI / 2, q + Math.PI * 1.5, false); sh.closePath(); out.push(sh);
    }
  });
  return out;
}
/* body and frame: lists of { geo, c (center) }, in scene units, centered on the drawing's own box. */
export function cut(name){
  if (CUT[name]) return CUT[name];
  const paths = new SVGLoader().parse(iconSVG(name).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/currentColor/g, '#000').replace(/M[\d.]+,[\d.]+h0Z/g, ''))   /* h0Z: an empty piece left in one drawing (chat) */.paths;
  const solid = function(path, depth, bevel){
    const st = path.userData.style, shapes = st.stroke && st.stroke !== 'none' ? strokeShapes(path, st.strokeWidth) : SVGLoader.createShapes(path);
    return shapes.map(function(sh){
      const g = new THREE.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 7 });
      g.translate(0, 0, -depth / 2); g.rotateX(Math.PI);      /* SVG draws downward: a half turn, so nothing is mirrored inside out */
      return g;
    });
  };
  const parts = { body: [], frame: [] };
  paths.forEach(function(p){
    const soft = parseFloat((p.userData.style || {}).opacity) < .9 || parseFloat((p.userData.node && p.userData.node.getAttribute('opacity')) || 1) < .9;
    (soft ? parts.body : parts.frame).push.apply(soft ? parts.body : parts.frame, solid(p, soft ? 26 : 40, soft ? 1.5 : 2.6));
  });
  const box = new THREE.Box3(); parts.body.concat(parts.frame).forEach(function(g){ g.computeBoundingBox(); box.union(g.boundingBox); });
  const mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), k = SIZE / Math.max(size.x, size.y, 150);
  ['body', 'frame'].forEach(function(n){
    parts[n] = parts[n].map(function(g){
      g.translate(-mid.x, -mid.y, 0); g.scale(k, k, k); g.computeBoundingBox();
      const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z);
      return { geo: g, c: c };
    });
  });
  CUT[name] = parts;
  return parts;
}
/* The motion shared with Picture in 3D: the pieces fly in and lock together, one full turn, then rest.
   pieces: [{ m (mesh), c (its place), from (-1 from behind, 1 from the front), i, n (its number of how many) }] */
export function lockTogether(b, turn, pieces, move){
  b.update = function(t){
    const u = move ? (t % 8) / 8 : .86, out = easeIO((u - .94) / .06);
    pieces.forEach(function(p){
      const s = p.from < 0 ? 0 : .05 + .12 * p.i / Math.max(1, p.n), k = easeOut((u - s) / .16) * (1 - out);
      p.m.position.set(p.c.x * (1 + (1 - k) * .5), p.c.y * (1 + (1 - k) * .5), p.c.z + p.from * (1 - k) * 1.5);
      p.m.scale.setScalar(Math.max(.001, k));
    });
    turn.rotation.y = -.42 + easeIO(clamp((u - .3) / .42, 0, 1)) * Math.PI * 2 + Math.sin(t * .7) * .12 * b.live;
    turn.position.y = Math.sin(t * 1.1) * .04 * b.live;
  };
}
export function buildIcon3D(P, parts0){
  P = P || palette();
  const o = partsOf('icon3d', parts0);
  const b = base(P), g = b.g, parts = cut(o.icon), turn = new THREE.Group(), pieces = []; g.add(turn);
  const add = function(list, mat, from){ list.forEach(function(q, i){ const m = new THREE.Mesh(q.geo, mat); turn.add(m); pieces.push({ m: m, c: q.c, from: from, i: i, n: list.length }); }); };
  add(parts.body, P.MAT.glossy, -1); add(parts.frame, P.MAT.accent, 1);
  g.rotation.set(.16, 0, 0);
  lockTogether(b, turn, pieces, o.move);
  return b;
}
export const ICON_OBJECTS = [
  { id: 'icon3d', name: 'Icon in 3D', desc: 'Any icon of the library as a solid object: its pieces lock together, it makes one full turn. Pick the icon in the 3D panel.', build: buildIcon3D, loop: 8, rest: .86 }
];
