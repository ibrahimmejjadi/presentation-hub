import * as THREE from 'three';
import { C, base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

/* Network graph: nodes spread on a soft sphere, linked to their nearest neighbours. A pulse
   travels along a path of links; each node lights up as the pulse reaches it. Loop 6 s. */
export function buildNetwork(P, parts){
  P = P || palette();
  /* Parts (Phase 4b): node size, and whether the pulse travels (off: held where it rests). */
  const o = partsOf('network', parts), sk = o.size / 100;
  const b = base(P), g = b.g;
  const pts = [[0, 0, 0], [1.3, .5, .3], [-1.2, .7, .1], [.4, 1.35, -.5], [-.5, -1.2, .4], [1.1, -.9, -.4], [-1.45, -.4, -.6], [.2, -.2, 1.4], [.6, .3, -1.3]];
  const V = pts.map(function(p){ return new THREE.Vector3(p[0], p[1], p[2]); });
  const links = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 7], [1, 3], [1, 5], [2, 6], [2, 3], [4, 6], [4, 5], [5, 8], [3, 8], [7, 1], [7, 4], [6, 8]];
  const lp = [];
  links.forEach(function(l){ lp.push(V[l[0]], V[l[1]]); });
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lp), P.line(.22)));
  const nodes = V.map(function(v, i){
    const m = new THREE.Mesh(new THREE.SphereGeometry((i === 0 ? .2 : .12) * sk, 32, 20), i === 0 ? P.MAT.satin : P.MAT.dim);
    m.position.copy(v); g.add(m); return m;
  });
  /* The pulse path: a walk through the graph, ending back at the center. */
  const path = [6, 2, 0, 1, 5, 8, 3, 0, 7, 4];
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(.07, 20, 12), new THREE.MeshBasicMaterial({ color: C('#E6EEFF') })); g.add(pulse);
  const trailMat = new THREE.LineBasicMaterial({ color: C(P.accent), transparent: true, opacity: .9 });
  const trailPts = new Float32Array(6), trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPts, 3));
  g.add(new THREE.Line(trailGeo, trailMat));
  const lit = new Array(V.length).fill(0);
  g.rotation.set(.25, 0, 0); g.scale.setScalar(.92);
  /* Label anchors: each node (the center first), the label on its outer side. */
  b.anchors = nodes.map(function(m){ return { o: m, p: [0, 0, 0], side: 'out' }; });
  const P0 = new THREE.Vector3();
  b.update = function(t){
    const u = o.move ? (t % 6) / 6 : .9, seg = path.length - 1, f = clamp(u / .85, 0, 1) * seg, i = Math.min(Math.floor(f), seg - 1), k = easeIO(f - i);
    g.rotation.y = t * .16;
    const a = V[path[i]], c = V[path[i + 1]];
    P0.copy(a).lerp(c, k); pulse.position.copy(P0); pulse.visible = u < .86;
    trailPts[0] = a.x; trailPts[1] = a.y; trailPts[2] = a.z; trailPts[3] = P0.x; trailPts[4] = P0.y; trailPts[5] = P0.z;
    trailGeo.attributes.position.needsUpdate = true; trailMat.opacity = pulse.visible ? .9 : 0;
    for (let n = 0; n < lit.length; n++) lit[n] = 0;
    for (let s = 0; s <= i; s++) lit[path[s]] = 1;
    if (k > .95) lit[path[i + 1]] = 1;
    nodes.forEach(function(m, n){
      const on = lit[n] && u < .95;
      m.material = n === 0 ? P.MAT.satin : (on ? P.MAT.accent : P.MAT.dim);
      m.scale.setScalar(1 + (on ? .15 * Math.sin(t * 3 + n) * b.live : 0));
    });
  };
  return b;
}
