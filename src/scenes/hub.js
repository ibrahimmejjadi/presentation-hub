import * as THREE from 'three';

import { C, base, rnd, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

/* Hub: a core with presentations orbiting it */
export function buildHub(P, parts){
  P = P || palette();
  /* Parts (Phase 4b): settings from the 3D panel. The first deck passes none, so it gets the
     defaults, which give every number below exactly as before (checked byte for byte). */
  const o = partsOf('core', parts), np = o.count;
  const b = base(P), g = b.g;
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.8, 1), P.MAT.glossyFlat); g.add(core);
  const shell = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.1, 1)), P.line(.26)); g.add(shell);
  const rings = [];
  [[1.45, .3, 0], [1.72, -.55, .6], [2.0, 1.2, -.3]].slice(0, o.rings).forEach(function(a){
    const m = new THREE.Mesh(new THREE.TorusGeometry(a[0], .006, 8, 220), P.MAT.ring); m.rotation.set(a[1], a[2], 0); g.add(m); rings.push(m);
  });
  const orbit = new THREE.Group(); g.add(orbit);
  const pg = new THREE.BoxGeometry(.58, .36, .02), pe = new THREE.EdgesGeometry(pg);
  for (let i = 0; i < np; i++){
    const a = i / np * Math.PI * 2, p = new THREE.Group();
    p.position.set(Math.cos(a) * 1.85, Math.sin(a * 2) * .28, Math.sin(a) * 1.85);
    p.add(new THREE.Mesh(pg, i === 0 ? P.MAT.accent : P.MAT.satin));
    p.add(new THREE.LineSegments(pe, P.line(.5)));
    p.lookAt(0, p.position.y, 0); orbit.add(p);
  }
  g.rotation.x = .2;
  b.update = function(t){
    if (!o.move) t = 0;
    core.rotation.y = t * .25; core.rotation.x = t * .12; shell.rotation.y = -t * .1;
    orbit.rotation.y = t * .18; rings.forEach(function(r, i){ r.rotation.z = t * (.05 + i * .03); });
  };
  return b;
}
