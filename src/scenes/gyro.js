import * as THREE from 'three';
import { base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

/* Gyroscope: three rings turning around a glossy core on different axes, one in the accent
   color, with a faint outer halo. Each loop the rings swing out and line up again. Loop 8 s.
   Parts (Phase 4b, parts.js): how many rings, their size, and whether they swing out. With the
   defaults every number below is the one the object always had. */
export function buildGyro(P, parts){
  P = P || palette();
  const o = partsOf('gyro', parts), rk = o.size / 100;
  const b = base(P), g = b.g;
  g.add(new THREE.Mesh(new THREE.SphereGeometry(.45, 48, 32), P.MAT.glossy));
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(.62, 1)), P.line(.2)));
  const R = [[1.2, P.MAT.satin], [1.5, P.MAT.accent], [1.8, P.MAT.glossy], [2.1, P.MAT.satin]].slice(0, o.count), rings = [];
  R.forEach(function(r, i){
    const rad = r[0] * rk;
    /* Design pass 2 (9 Dec 2026): thicker rings and beads (they read as thin wires). */
    const piv = new THREE.Group(), m = new THREE.Mesh(new THREE.TorusGeometry(rad, .065, 20, 160), r[1]);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(.11, 24, 16), P.MAT.ice); bead.position.x = rad;
    piv.add(m); piv.add(bead); g.add(piv); rings.push(piv);
  });
  const halo = new THREE.Mesh(new THREE.TorusGeometry((o.count > 3 ? 2.45 : 2.15) * Math.max(1, rk), .005, 6, 240), P.MAT.ring); halo.rotation.x = Math.PI / 2.3; g.add(halo);
  g.rotation.set(.2, 0, 0); g.scale.setScalar(.9);
  b.update = function(t){
    const u = (t % 8) / 8, swing = o.move ? Math.sin(u * Math.PI) : 0;
    rings.forEach(function(r, i){
      r.rotation.set(Math.PI / 2 * (i === 0 ? 1 : 0) + swing * (.5 + i * .35), t * (.4 + i * .18) * (i % 2 ? -1 : 1), swing * (i - 1) * .6);
    });
    halo.rotation.z = t * .08;
    g.rotation.y = Math.sin(t * .2) * .3;
  };
  return b;
}
