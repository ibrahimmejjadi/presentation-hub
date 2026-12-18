import * as THREE from 'three';

import { C, base, rnd, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

/* End: a calm sphere of points with four orbits (the four principles) */
export function buildFin(P, parts){
  P = P || palette();
  /* Parts (Phase 4b): settings from the 3D panel. The first deck passes none, so it gets the
     defaults, which give every number below exactly as before (checked byte for byte). */
  const o = partsOf('orbits', parts);
  const b = base(P), g = b.g, N = o.points, arr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++){
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    arr[i*3] = Math.cos(th) * r * 1.55; arr[i*3+1] = y * 1.55; arr[i*3+2] = Math.sin(th) * r * 1.55;
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: C(P.ice), size: .026, transparent: true, opacity: .75, sizeAttenuation: true })); g.add(pts);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(.42, 48, 32), P.MAT.glossy));
  const orbits = [];
  [[0, 0], [1.05, 0], [.5, 1.0], [-.5, 2.1]].slice(0, o.count).forEach(function(a, i){
    const o = new THREE.Group(); o.rotation.set(Math.PI / 2 + a[0], a[1], 0);
    o.add(new THREE.Mesh(new THREE.TorusGeometry(1.95, .005, 6, 240), i === 3 ? P.MAT.ringAccent : P.MAT.ring));
    const d = new THREE.Mesh(new THREE.SphereGeometry(.07, 20, 12), P.MAT.accent); d.position.x = 1.95; o.add(d);
    g.add(o); orbits.push(o);
  });
  b.update = function(t){
    pts.rotation.y = t * .06; pts.rotation.x = Math.sin(t * .1) * .1;
    const to = o.move ? t : 0;
    orbits.forEach(function(o, i){ o.rotation.z = to * (.25 + i * .07) + i; });
  };
  return b;
}
