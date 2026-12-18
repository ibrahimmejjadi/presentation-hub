import * as THREE from 'three';

import { C, base, rnd, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

/* Cover: the 7 principles around a core, 4 to 7 lit */
export function buildCover(P, parts){
  P = P || palette();
  /* Parts (Phase 4b): settings from the 3D panel. The first deck passes none, so it gets the
     defaults, which give every number below exactly as before (checked byte for byte). */
  const o = partsOf('ring', parts), nN = o.count, nLit = Math.min(o.lit, nN);
  const b = base(P), g = b.g, R = 1.7;
  const core = new THREE.Mesh(new THREE.SphereGeometry(.55, 64, 48), P.MAT.glossy); g.add(core);
  const cage = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(.8, 1)), P.line(.22)); g.add(cage);
  g.add(new THREE.Mesh(new THREE.TorusGeometry(R, .006, 8, 260), P.MAT.ring));
  const ng = new THREE.SphereGeometry(.15, 32, 24), lit = [], all = [];
  for (let i = 0; i < nN; i++){
    const a = Math.PI / 2 - i * Math.PI * 2 / nN, mine = i >= nN - nLit;
    const n = new THREE.Mesh(ng, mine ? P.MAT.accent : P.MAT.dim); n.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); g.add(n); all.push(n);
    const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), n.position.clone()]);
    g.add(new THREE.Line(lg, mine ? P.line(.5) : P.line(.12)));
    if (mine){
      const hm = new THREE.MeshBasicMaterial({ color: C(P.accent), transparent: true, opacity: .5 });
      const h = new THREE.Mesh(new THREE.TorusGeometry(.24, .005, 6, 64), hm); h.position.copy(n.position); g.add(h);
      lit.push({ n: n, h: h, m: hm, i: i });
    }
  }
  /* Label anchors: each node, the label on its outer side. */
  b.anchors = all.map(function(n){ return { o: n, p: [0, 0, 0], side: 'out' }; });
  b.update = function(t){
    g.rotation.y = Math.sin(t * .35) * .5; g.rotation.x = -.18 + Math.sin(t * .25) * .12;
    core.rotation.y = t * .3; cage.rotation.y = -t * .2; cage.rotation.x = t * .1;
    const pulse = o.move;
    lit.forEach(function(o){
      o.n.scale.setScalar(pulse ? 1 + .1 * Math.sin(t * 2 + o.i) * b.live : 1);
      const p = (t * .55 + o.i * .25) % 1; o.h.scale.setScalar(1 + p * 1.2); o.m.opacity = pulse ? .55 * (1 - p) * b.live : 0;
    });
  };
  return b;
}
