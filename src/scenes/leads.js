/* Label lines that go into the object (25 Dec 2026). The 3D layer is drawn over the slide, so a
   label's flat line is hidden where it crosses the object. For a part inside, the label stops at the
   edge and this line, part of the object itself, goes on to the part and marks it with a dot.
   b.leads[i] belongs to the label slot i; the engine shows it only when that label is written. */
import * as THREE from 'three';

export function lead(o, from, to, z){
  const g = new THREE.Group(), dark = new THREE.MeshBasicMaterial({ color: 0x0a1430 }), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const tube = function(r, mat, dz){
    const c = new THREE.LineCurve3(new THREE.Vector3(from[0], from[1], z + dz), new THREE.Vector3(to[0], to[1], z + dz));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 2, r, 8, false), mat));
  };
  tube(.022, white, -.012); tube(.011, dark, .012);
  [[.065, white, 0], [.042, dark, .035]].forEach(function(q){ const d = new THREE.Mesh(new THREE.SphereGeometry(q[0], 16, 12), q[1]); d.position.set(to[0], to[1], z + q[2]); g.add(d); });
  g.visible = false; o.add(g); return g;
}
