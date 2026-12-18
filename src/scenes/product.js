import * as THREE from 'three';

import { C, base, rnd, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

/* 6: product assembles, then an acceptance scan validates it */
export function buildProduct(P, opts){
  P = P || palette();
  /* Parts (Phase 4b): settings (opts) from the 3D panel. The first deck passes none, so it gets the
     defaults, which give every number below exactly as before (checked byte for byte). */
  const o = partsOf('assembly', opts), K = o.count, hK = (K - 1) / 2, sc = K / 3;
  const b = base(P), g = b.g, s = .48, cg = new THREE.BoxGeometry(.42, .42, .42), ce = new THREE.EdgesGeometry(cg), parts = [];
  /* Same order of the shared random numbers as before, so the first scene is unchanged. */
  for (let xi = 0; xi < K; xi++) for (let yi = 0; yi < K; yi++) for (let zi = 0; zi < K; zi++){
    const x = xi - hK, y = yi - hK, z = zi - hK;
    const corner = Math.abs(x) === hK && Math.abs(y) === hK && Math.abs(z) === hK;
    const m = new THREE.Mesh(cg, corner ? P.MAT.satin : P.MAT.glossy); m.add(new THREE.LineSegments(ce, P.line(.22)));
    const home = new THREE.Vector3(x * s, y * s, z * s);
    const dir = home.clone().add(new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(.9));
    if (dir.lengthSq() < .01) dir.set(rnd() - .5, 1, rnd() - .5);
    const scat = dir.normalize().multiplyScalar(1.5 + rnd() * .9);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3));
    g.add(m); parts.push({ m: m, home: home, scat: scat, q: q, base: corner ? P.MAT.satin : P.MAT.glossy });
  }
  const scan = new THREE.Group();
  const sq = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(function(p){ return new THREE.Vector3(p[0] * .95 * sc, 0, p[1] * .95 * sc); });
  scan.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(sq), P.line(.9, P.ice)));
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.9 * sc, 1.9 * sc), new THREE.MeshBasicMaterial({ color: C(P.ice), transparent: true, opacity: .06, side: THREE.DoubleSide }));
  sp.rotation.x = -Math.PI / 2; scan.add(sp); g.add(scan);
  const I = new THREE.Quaternion();
  g.rotation.set(.45, .6, 0);
  b.update = function(t){
    const u = (t % 8) / 8;
    g.rotation.y = .6 + t * .18;
    const a = !o.move ? 1 : u < .32 ? easeIO(u / .32) : (u < .76 ? 1 : 1 - easeIO((u - .76) / .24));
    const scanOn = o.scan && u > .36 && u < .7, sy = -1.05 * sc + clamp((u - .36) / .32, 0, 1) * 2.1 * sc;
    scan.visible = scanOn; scan.position.y = sy;
    parts.forEach(function(p){
      p.m.position.copy(p.scat).lerp(p.home, a);
      p.m.quaternion.copy(p.q).slerp(I, a);
      const ok = o.scan && u > .36 && u < .78 && p.home.y < sy + .05;
      p.m.material = ok ? P.MAT.ice : p.base;
    });
  };
  return b;
}
