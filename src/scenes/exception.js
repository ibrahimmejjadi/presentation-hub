import * as THREE from 'three';

import { C, base, rnd, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

/* 5: tolerance cage, one objective drifts out and escalates upward */
export function buildException(P, parts){
  P = P || palette();
  /* Parts (Phase 4b): settings from the 3D panel. The first deck passes none, so it gets the
     defaults, which give every number below exactly as before (checked byte for byte). */
  const o = partsOf('escalation', parts), nI = o.count, esc = o.move;
  const b = base(P), g = b.g;
  const lowMat = new THREE.MeshStandardMaterial({ color: C('#16203A'), metalness: .8, roughness: .3, transparent: true, opacity: .9 });
  const low = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, .04, 96), lowMat); low.position.y = -1.0; g.add(low);
  const upMat = new THREE.MeshStandardMaterial({ color: C('#1E2A48'), metalness: .7, roughness: .3, emissive: C(P.deep), emissiveIntensity: .05 });
  const up = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, .04, 96), upMat); up.position.y = 1.35; g.add(up);
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(.9, .9, .04, 48)), P.line(.3)).translateY(1.35));
  /* Design pass 2 (9 Dec 2026): the cage read as a few thin lines; its edges are a little stronger
     and it has faint glass walls, so it reads as a box that holds the items. */
  const cageMat = new THREE.LineBasicMaterial({ color: C(P.accent), transparent: true, opacity: .55 });
  const cage = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.5, 1.2, 2.5)), cageMat); cage.position.y = -.38; g.add(cage);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.2, 2.5), new THREE.MeshBasicMaterial({ color: C(P.accent), transparent: true, opacity: .05, depthWrite: false, side: THREE.DoubleSide })); glass.position.y = -.38; g.add(glass);
  const core = new THREE.Mesh(new THREE.SphereGeometry(.3, 48, 32), P.MAT.satin); core.position.y = -.38; g.add(core);
  const ng = new THREE.SphereGeometry(.13, 24, 16), nodes = [];
  for (let i = 0; i < nI; i++){ const m = new THREE.Mesh(ng, P.MAT.dim); g.add(m); nodes.push(m); }
  const beamPts = new Float32Array(6), bgeo = new THREE.BufferGeometry(); bgeo.setAttribute('position', new THREE.BufferAttribute(beamPts, 3));
  const beamMat = new THREE.LineBasicMaterial({ color: C(P.ice), transparent: true, opacity: 0 });
  g.add(new THREE.Line(bgeo, beamMat));
  const spark = new THREE.Mesh(new THREE.SphereGeometry(.06, 20, 12), new THREE.MeshBasicMaterial({ color: C('#E6EEFF') })); g.add(spark);
  const ripM = new THREE.MeshBasicMaterial({ color: C(P.accent), transparent: true, opacity: 0 });
  const rip = new THREE.Mesh(new THREE.TorusGeometry(1, .008, 6, 96), ripM); rip.rotation.x = Math.PI / 2; rip.position.y = 1.39; g.add(rip);
  g.rotation.set(.32, 0, 0); g.scale.setScalar(.95);
  const Q = new THREE.Vector3(), top = new THREE.Vector3(0, 1.35, 0);
  b.update = function(t){
    const cyc = Math.floor(t / 5), u = (t % 5) / 5, k = esc ? cyc % nI : -1;
    g.rotation.y = t * .12;
    let flash = 0;
    nodes.forEach(function(n, i){
      const a = i / nI * Math.PI * 2 + t * .5;
      let r = .82;
      if (i === k){
        const out = u < .25 ? easeIO(u / .25) : (u > .8 ? 1 - easeIO((u - .8) / .2) : 1);
        r += out * .43; flash = out;
        n.material = (u > .12 && u < .85) ? P.MAT.accent : P.MAT.dim;
        if (i === k) Q.set(Math.cos(a) * r, -.38 + Math.sin(a * 2) * .12, Math.sin(a) * r);
      }
      n.position.set(Math.cos(a) * r, -.38 + Math.sin(a * 2) * .12, Math.sin(a) * r);
    });
    cageMat.opacity = .3 + .45 * flash;
    const bt = clamp((u - .25) / .3, 0, 1), on = esc && u > .25 && u < .62;
    spark.visible = on; spark.position.copy(Q).lerp(top, easeIO(bt));
    beamPts[0] = Q.x; beamPts[1] = Q.y; beamPts[2] = Q.z; beamPts[3] = spark.position.x; beamPts[4] = spark.position.y; beamPts[5] = spark.position.z;
    bgeo.attributes.position.needsUpdate = true; beamMat.opacity = on ? .7 : Math.max(0, beamMat.opacity - .03);
    const gl = esc && u > .55 && u < .9 ? Math.sin((u - .55) / .35 * Math.PI) : 0;
    upMat.emissiveIntensity = .05 + 1.1 * gl;
    const rp = clamp((u - .55) / .35, 0, 1); rip.scale.setScalar(.3 + rp * .9); ripM.opacity = esc && u > .55 && u < .9 ? .6 * (1 - rp) : 0;
  };
  return b;
}
