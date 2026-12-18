import * as THREE from 'three';

import { C, base, rnd, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

/* 7: one shape adapts between forms (sphere, cube, octahedron) */
export function buildAdapt(P, parts){
  P = P || palette();
  /* Parts (Phase 4b): settings from the 3D panel. The first deck passes none, so it gets the
     defaults, which give every number below exactly as before (checked byte for byte). */
  const o = partsOf('morph', parts);
  const b = base(P), g = b.g;
  const geo = new THREE.SphereGeometry(1, 80, 56), pos = geo.attributes.position, n = pos.count, dirs = new Float32Array(n * 3);
  for (let i = 0; i < n; i++){ const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize(); dirs[i*3] = v.x; dirs[i*3+1] = v.y; dirs[i*3+2] = v.z; }
  const mesh = new THREE.Mesh(geo, P.MAT.glossy); g.add(mesh);
  const wire = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: C(P.accent), wireframe: true, transparent: true, opacity: .07 })); wire.scale.setScalar(1.002); g.add(wire);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.95, .006, 8, 240), P.MAT.ring); ring.rotation.x = Math.PI / 2.4; g.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.15, .004, 8, 240), P.MAT.ringAccent); ring2.rotation.set(1.1, .4, 0); g.add(ring2);
  ring.visible = ring2.visible = o.rings;
  const states = [{ p: 2, s: 1.18 }, { p: 7, s: 1.0 }, { p: 1.05, s: 1.45 }];
  b.update = function(t){
    /* The clock can be a little below 0 (rest pose, replay): keep the step and the fraction positive,
       or states[c % 3] reads a missing entry (fixed 1 Dec 2026). */
    t = Math.max(0, t);
    const T = 3.6, c = o.move ? Math.floor(t / T) : 0, u = o.move ? (t % T) / T : 0;
    const A = states[c % 3], B = states[(c + 1) % 3], k = easeIO((u - .55) / .45);
    const p = A.p + (B.p - A.p) * k, sc = A.s + (B.s - A.s) * k;
    for (let i = 0; i < n; i++){
      const x = dirs[i*3], y = dirs[i*3+1], z = dirs[i*3+2];
      const nn = Math.pow(Math.pow(Math.abs(x), p) + Math.pow(Math.abs(y), p) + Math.pow(Math.abs(z), p), 1 / p);
      const r = sc / nn; pos.setXYZ(i, x * r, y * r, z * r);
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
    mesh.rotation.y = t * .3; mesh.rotation.x = .35 + Math.sin(t * .4) * .15; wire.rotation.copy(mesh.rotation);
    ring.rotation.z = t * .1; ring2.rotation.z = -t * .07;
  };
  return b;
}
