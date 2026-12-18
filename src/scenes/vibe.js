import * as THREE from 'three';
import { base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

/* Six 3D objects for the vibe-coding talk (Phase 4, preview first). Like every library object they
   take a palette (the theme's materials), so full themes restyle them. Each loop ends on a calm rest
   pose: the playback rule plays them 3 times, then eases to rest. */

/* ---- shared shapes ---- */
function roundRect(w, h, r){
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
/* A rounded slab, centered, with soft edges. */
function slab(w, h, d, r){
  const bv = Math.min(.05, d / 3);
  const geo = new THREE.ExtrudeGeometry(roundRect(w - bv * 2, h - bv * 2, Math.max(.01, r - bv)), { depth: Math.max(.01, d - bv * 2), bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 3, curveSegments: 10 });
  geo.translate(0, 0, -(d - bv * 2) / 2);
  return geo;
}
/* A bar that grows from its left end (scale.x 0 to 1). */
function barGeo(w, h, d){ const g = new THREE.BoxGeometry(w, h, d); g.translate(w / 2, 0, 0); return g; }
const wave = function(u, a, b){ return clamp((u - a) / (b - a), 0, 1); };

/* ---- Balance scale: YES on one side, NO on the other. It tips one way, then the other, and
   settles level. Loop 8 s. ---- */
export function buildScale(P, parts){
  P = P || palette();
  /* Parts (Phase 4b): how far it tips, and which side wins at rest (YES is the left pan). */
  const o = partsOf('scale', parts), sw = o.swing / 100, tilt = o.rest === 'yes' ? .2 : (o.rest === 'no' ? -.2 : 0);
  const b = base(P), g = b.g;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(.62, .78, .16, 48), P.MAT.dim); foot.position.y = -1.32; g.add(foot);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 2.3, 24), P.MAT.glossy); post.position.y = -.12; g.add(post);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.13, 32, 20), P.MAT.accent); knob.position.y = 1.08; g.add(knob);
  const beam = new THREE.Group(); beam.position.y = .95; g.add(beam);
  /* A stronger beam and a bigger scale in its box (design pass, 9 Dec 2026: it looked thin and small). */
  beam.add(new THREE.Mesh(new THREE.BoxGeometry(3.1, .1, .16), P.MAT.satin));
  [-1, 1].forEach(function(s){ const c = new THREE.Mesh(new THREE.SphereGeometry(.07, 20, 12), P.MAT.satin); c.position.x = s * 1.55; beam.add(c); });
  const pans = [-1, 1].map(function(s){
    const p = new THREE.Group(); g.add(p);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(.56, .42, .08, 48), P.MAT.glossy); dish.position.y = -.82; p.add(dish);
    const pts = [];
    [[.5, 0], [-.25, .43], [-.25, -.43]].forEach(function(o){ pts.push(new THREE.Vector3(0, 0, 0), new THREE.Vector3(o[0], -.78, o[1])); });
    p.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), P.line(.45)));
    /* YES: a cube in the accent color. NO: a pale sphere. */
    const w = s < 0 ? new THREE.Mesh(new THREE.BoxGeometry(.34, .34, .34), P.MAT.accent) : new THREE.Mesh(new THREE.SphereGeometry(.22, 32, 20), P.MAT.ice);
    w.position.y = s < 0 ? -.6 : -.56; if (s < 0) w.rotation.y = .5; p.add(w);
    return { g: p, s: s };
  });
  g.rotation.set(.16, -.35, 0); g.scale.setScalar(1.06);
  /* Label anchors: under each pan (left, then right). */
  /* Each label opens away from the pole (the left one to the left, the right one to the right):
     centered, a long label reached over the pole and was hidden behind it (coverage test, 8 Dec). */
  b.anchors = pans.map(function(p){ return { o: p.g, p: [0, -.92, 0], side: 'bottom', align: p.s < 0 ? 'end' : 'start' }; });
  b.update = function(t){
    const u = (t % 8) / 8, a = .24 * sw * Math.sin(u * Math.PI * 3) * (1 - easeIO(u)) + tilt * easeIO(u);
    beam.rotation.z = a;
    pans.forEach(function(p){ p.g.position.set(p.s * 1.55 * Math.cos(a), .95 + p.s * 1.55 * Math.sin(a), 0); });
    g.rotation.y = -.35 + Math.sin(t * .25) * .14;
  };
  return b;
}

/* ---- Prompt to code: a chat bubble sends a stream to a code window, where the lines write
   themselves. Rests with every line written. Loop 7 s. ---- */
export function buildPrompt(P, parts){
  P = P || palette();
  /* Parts (Phase 4b): how many code lines, and whether the prompt flows (off: all written). */
  const o = partsOf('prompt', parts);
  const b = base(P), g = b.g;
  const bubble = new THREE.Group(); bubble.position.set(-1.12, .55, .25); g.add(bubble);
  bubble.add(new THREE.Mesh(slab(1.45, .95, .12, .24), P.MAT.satin));
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0, .14, .26, 3), P.MAT.satin); tail.rotation.z = 2.4; tail.position.set(-.48, -.5, 0); bubble.add(tail);
  const words = [1.0, .78, .55].map(function(w, i){ const m = new THREE.Mesh(barGeo(w, .075, .03), P.MAT.dim); m.position.set(-.55, .2 - i * .2, .08); bubble.add(m); return m; });
  const win = new THREE.Group(); win.position.set(.78, -.28, 0); g.add(win);
  win.add(new THREE.Mesh(slab(2.0, 1.55, .12, .14), P.MAT.glossy));
  [P.MAT.accent, P.MAT.ice, P.MAT.satin].forEach(function(m, i){ const d = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 10), m); d.position.set(-.82 + i * .14, .62, .08); win.add(d); });
  const lines = [[0, .95, P.MAT.accent], [.18, 1.15, P.MAT.ice], [.18, .7, P.MAT.satin], [.36, .9, P.MAT.ice], [.18, 1.05, P.MAT.satin], [0, .5, P.MAT.accent]].slice(0, o.count).map(function(l, i){
    const m = new THREE.Mesh(barGeo(l[1], .085, .03), l[2]); m.position.set(-.82 + l[0], .38 - i * .19, .08); win.add(m); return m;
  });
  const dots = [];
  for (let i = 0; i < 6; i++){ const d = new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 10), P.MAT.ice); g.add(d); dots.push(d); }
  const from = new THREE.Vector3(-.5, .3, .3), to = new THREE.Vector3(.2, .05, .2);
  g.rotation.set(.14, -.32, 0); g.scale.setScalar(.95);
  b.update = function(t){
    const u = o.move ? (t % 7) / 7 : .9, clear = 1 - easeIO(wave(u, .93, 1));
    words.forEach(function(m, i){ m.scale.x = Math.max(.001, easeOut(wave(u, .02 + i * .05, .16 + i * .05)) * clear); });
    dots.forEach(function(d, i){
      const k = wave(u, .18 + i * .05, .42 + i * .05);
      d.visible = k > 0 && k < 1;
      d.position.lerpVectors(from, to, easeIO(k)); d.position.y += Math.sin(k * Math.PI) * .35;
      d.scale.setScalar(.6 + .6 * Math.sin(k * Math.PI));
    });
    lines.forEach(function(m, i){ m.scale.x = Math.max(.001, easeOut(wave(u, .36 + i * .08, .5 + i * .08)) * clear); });
    g.rotation.y = -.32 + Math.sin(t * .3) * .12;
  };
  return b;
}

/* ---- Code tower: blocks stack into a tower; then one block slides out and the top wobbles, as in
   code nobody understands. Rests as a whole tower. Loop 8 s. ---- */
export function buildTower(P, parts){
  P = P || palette();
  /* Parts (Phase 4b): how many floors, and whether a block is tested (slid out). A taller tower
     builds a little faster and is made smaller to fit; at 9 floors every number is as before. */
  const o = partsOf('tower', parts), N = o.count, st = .045 * Math.min(1, 9 / N);
  const b = base(P), g = b.g;
  const geo = new THREE.BoxGeometry(.4, .24, 1.28), edge = new THREE.EdgesGeometry(geo), blocks = [];
  const tower = new THREE.Group(); tower.position.y = -1.15; g.add(tower);
  for (let l = 0; l < N; l++){
    for (let k = 0; k < 3; k++){
      const accent = (l === 4 && k === 1) || (l === 7 && k === 0) || (l === 1 && k === 2);
      const m = new THREE.Mesh(geo, accent ? P.MAT.accent : ((l + k) % 2 ? P.MAT.satin : P.MAT.glossy));
      m.add(new THREE.LineSegments(edge, P.line(.22)));
      const off = (k - 1) * .43, rot = l % 2 ? Math.PI / 2 : 0;
      const home = new THREE.Vector3(l % 2 ? 0 : off, .12 + l * .255, l % 2 ? off : 0);
      m.rotation.y = rot; tower.add(m);
      blocks.push({ m: m, home: home, l: l, k: k, rot: rot });
    }
  }
  const pulled = blocks.find(function(o){ return o.l === 4 && o.k === 1; });
  g.rotation.set(.22, -.62, 0); g.scale.setScalar(N > 9 ? .92 * 9 / N : .92);
  b.update = function(t){
    const u = (t % 8) / 8, out = o.move ? Math.sin(Math.PI * wave(u, .52, .7)) : 0, wob = Math.sin(t * 9) * .02 * out, leave = easeIO(wave(u, .9, 1));
    blocks.forEach(function(o){
      const k = easeOut(wave(u, o.l * st + o.k * .012, o.l * st + o.k * .012 + .16));
      o.m.position.copy(o.home); o.m.position.y += (1 - k) * 1.4 + leave * (1.5 + o.l * .1);
      o.m.scale.setScalar(Math.max(.001, k * (1 - leave)));
      o.m.rotation.set(0, o.rot, 0);
      if (o.l > 4){ o.m.rotation.z = wob * (o.l - 4); o.m.position.x += wob * (o.l - 4) * 2; }
    });
    /* The block slides out along its own length. */
    pulled.m.position.z += out * .62;
    g.rotation.y = -.62 + Math.sin(t * .22) * .12;
  };
  return b;
}

/* Smoke ribbon alpha (made once): soft across the width, fades in near the hole and out at the top,
   with faint streaks along its length so it looks like silk, not fog. Used as an alphaMap (green). */
let smokeTex = null;
function smokeTexture(){
  if (smokeTex || typeof document === 'undefined') return smokeTex;
  const W = 64, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), img = x.createImageData(W, H);
  for (let j = 0; j < H; j++){
    const s = 1 - j / (H - 1);                                   /* 0 at the hole (bottom), 1 at the top */
    const along = Math.min(1, s / .08) * Math.pow(1 - s, 1.3);
    for (let i = 0; i < W; i++){
      const w = i / (W - 1), across = Math.pow(Math.sin(Math.PI * w), 1.6);
      const streak = .75 + .25 * Math.sin(w * 31 + s * 9) * Math.sin(w * 13 - s * 5);
      const v = Math.round(255 * across * along * streak), k = (j * W + i) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  smokeTex = new THREE.CanvasTexture(c);
  return smokeTex;
}

/* ---- Security shield (cracked): vulnerability. The same shield and
   lock, already pierced by three tiny holes that glow with light leaking through. An arrow flies in,
   hits, and stays stuck; a glowing crack spreads from the impact without breaking the shield. Then
   the arrow pulls out and falls and the crack fades, so the endless loop restarts clean.
   Smoke comes from behind, passes through every hole and sweeps out in a wide arc, as thin silky ribbons that twist and fade: light smoke on dark themes, dark smoke
   on light themes (P.dark).
   Holes and crack: a dark edge around a bright core, visible on dark and light themes.
   Loop 7 s; rest pose 0.7 (arrow in, crack complete). ---- */
export function buildShieldCrack(P, parts){
  P = P || palette();
  /* Parts (Phase 4b): the arrow with its crack, the smoke, the virus with its code, each on or off. */
  const op = partsOf('shield', parts);
  const b = base(P), g = b.g;
  const outline = function(k){
    const s = new THREE.Shape();
    s.moveTo(0, 1.12 * k);
    s.bezierCurveTo(.45 * k, 1.0 * k, .8 * k, .95 * k, .98 * k, .86 * k); s.lineTo(.98 * k, .15 * k);
    s.bezierCurveTo(.98 * k, -.55 * k, .5 * k, -.98 * k, 0, -1.22 * k);
    s.bezierCurveTo(-.5 * k, -.98 * k, -.98 * k, -.55 * k, -.98 * k, .15 * k); s.lineTo(-.98 * k, .86 * k);
    s.bezierCurveTo(-.8 * k, .95 * k, -.45 * k, 1.0 * k, 0, 1.12 * k);
    return s;
  };
  const sg = new THREE.ExtrudeGeometry(outline(1), { depth: .16, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 4, curveSegments: 24 }); sg.translate(0, 0, -.08);
  const shield = new THREE.Group(); g.add(shield);
  shield.add(new THREE.Mesh(sg, P.MAT.glossy));
  const ig = new THREE.ExtrudeGeometry(outline(.8), { depth: .04, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2, curveSegments: 24 });
  const inner = new THREE.Mesh(ig, P.MAT.satin); inner.position.z = .14; shield.add(inner);
  shield.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(outline(1.07).getPoints(60).map(function(p){ return new THREE.Vector3(p.x, p.y, .2); })), P.line(.55)));
  const lock = new THREE.Group(); lock.position.set(0, -.15, .3); shield.add(lock);
  lock.add(new THREE.Mesh(slab(.54, .44, .18, .07), P.MAT.accent));
  const kh = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .2, 16), P.MAT.dim); kh.rotation.x = Math.PI / 2; kh.position.y = .03; lock.add(kh);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(.17, .045, 14, 40, Math.PI), P.MAT.ice); shackle.position.y = .2; lock.add(shackle);

  /* Own materials (the shared ones must not fade): bright light, dark edges, the soft leak. */
  /* The light that gets through is the theme's accent color, so the holes and the crack read as
     "something passes here" on every theme. Halos and beams add light (glow on dark themes). */
  const ACC = P.MAT.ringAccent && P.MAT.ringAccent.color ? P.MAT.ringAccent.color.clone() : new THREE.Color('#88AAFF');
  const GLOW = new THREE.MeshBasicMaterial({ color: ACC.clone().lerp(new THREE.Color('#FFFFFF'), .15), transparent: true });
  const EDGE = new THREE.MeshBasicMaterial({ color: new THREE.Color('#0A1222'), transparent: true });
  const HALO = new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending });
  const SMOKE = new THREE.Color(P.dark === false ? '#2A3550' : '#DDE5F2');
  const CRACK = new THREE.MeshBasicMaterial({ color: new THREE.Color('#F2FAFD'), transparent: true });
  const CEDGE = new THREE.MeshBasicMaterial({ color: new THREE.Color('#0A1222'), transparent: true });
  const CHALO = new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending });
  const FACE = .205;

  /* A smoke ribbon: a long strip (SEG segments) whose centre line rises and curls, and whose width
     turns as it rises, so it shows its thin edge, then its wide side (silk, like incense smoke).
     w0: width at the hole, w1: extra width at the top, h: height, op: opacity. */
  const SEG = 48;
  function ribbon(w0, w1, h, op){
    const geo = new THREE.BufferGeometry(), pos = new Float32Array((SEG + 1) * 2 * 3), uv = new Float32Array((SEG + 1) * 2 * 2), idx = [];
    for (let s = 0; s <= SEG; s++){
      uv.set([0, s / SEG, 1, s / SEG], s * 4);
      if (s < SEG){ const a = s * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ color: SMOKE, alphaMap: smokeTexture(), transparent: true, opacity: Math.min(1, op * (P.dark === false ? 1.9 : 1.5)), depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false;
    return { mesh: mesh, pos: pos, w0: w0, w1: w1, h: h };
  }
  /* Shape the ribbon at loop time u: it starts behind the shield (hidden by it), passes through the
     hole, then sweeps out in a wide arc toward d (the blue lines in the author's sketch), swaying and
     twisting. Every phase uses whole turns of the loop, so it is seamless. */
  /* A point on the path at fraction f (0 behind the shield, 1 at the end of the arc). */
  function pathAt(h, u, seed, k, d, f){
    const TAU = Math.PI * 2, px = -d.y, py = d.x, R = .62 + k * .06;
    const F = Math.pow(f, 1.1), th = f * 2.25 * h;
    const lat = R * (1 - Math.cos(th)), z = -.32 + (R + .32) * Math.sin(Math.min(th, Math.PI / 2)) - R * .35 * Math.max(0, th - Math.PI / 2);
    const sway = Math.sin(f * 6.5 - TAU * u * 3 + seed + k) * (.025 + .13 * F) + Math.sin(f * 15 - TAU * u * 4 + seed) * .05 * F * F;
    return { x: d.x * lat + px * sway, y: d.y * lat + py * sway + .1 * F, z: z };
  }
  function flow(r, u, seed, k, d){
    const TAU = Math.PI * 2, px = -d.y, py = d.x;
    for (let s = 0; s <= SEG; s++){
      const f = s / SEG, F = Math.pow(f, 1.1), c = pathAt(r.h, u, seed, k, d, f), x = c.x, y = c.y, z = c.z;
      const tw = f * 5 + Math.sin(TAU * u + seed + k) * 1.2, w = (r.w0 + r.w1 * F * 6) * .5;
      const ax = px * Math.cos(tw) * w, ay = py * Math.cos(tw) * w, az = Math.sin(tw) * w, o = s * 6;
      r.pos[o] = x - ax; r.pos[o + 1] = y - ay; r.pos[o + 2] = z - az;
      r.pos[o + 3] = x + ax; r.pos[o + 4] = y + ay; r.pos[o + 5] = z + az;
    }
    r.mesh.geometry.attributes.position.needsUpdate = true;
  }

  /* Tiny holes, already there: a dark rim, a bright core, and a faint beam of light leaking out. */
  const holes = [[.4, .6, .036, 1, -.45], [-.26, -.66, .034, -.35, -1], [.32, -.58, .036, 1, -.85]].map(function(h, i){
    const grp = new THREE.Group(); grp.position.set(h[0], h[1], FACE); shield.add(grp);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(h[2] * 2.3, 24), HALO.clone()); halo.position.z = -.001; grp.add(halo);
    const rim = new THREE.Mesh(new THREE.CircleGeometry(h[2] * 1.5, 20), EDGE); grp.add(rim);
    const core = new THREE.Mesh(new THREE.CircleGeometry(h[2], 20), GLOW); core.position.z = .002; grp.add(core);
    /* smoke: two silky ribbons and one fine strand rising from the hole (see ribbon() below) */
    const strands = [ribbon(h[2] * 1.2, .05, 1.0, .55), ribbon(h[2], .04, .88, .45), ribbon(h[2] * .6, .018, 1.12, .32)];
    strands.forEach(function(r){ grp.add(r.mesh); });
    const dl = Math.hypot(h[3], h[4]);
    return { grp: grp, core: core, halo: halo, strands: strands, ph: i * 1.1, seed: i * 2.3, d: { x: h[3] / dl, y: h[4] / dl } };
  });

  /* The virus: a sphere with knobbed spikes (like the virus emoji), in the theme's accent color.
     It slips in through the top hole from behind and rides that hole's smoke arc out. */
  const virus = new THREE.Group(); holes[0].grp.add(virus);
  virus.add(new THREE.Mesh(new THREE.SphereGeometry(.1, 24, 18), P.MAT.accent));
  const GOLD = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < 16; i++){
    const yv = 1 - (i + .5) / 16 * 2, rr = Math.sqrt(1 - yv * yv), a = i * GOLD, dir = new THREE.Vector3(Math.cos(a) * rr, yv, Math.sin(a) * rr);
    const spike = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, .07, 6), P.MAT.satin);
    spike.position.copy(dir).multiplyScalar(.13); spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); virus.add(spike);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(.024, 10, 8), P.MAT.ice); knob.position.copy(dir).multiplyScalar(.17); virus.add(knob);
  }
  /* The code it carries: an SQL injection, decoding from random symbols into the real characters,
     like the Decode title effect. Drawn on a small canvas, redrawn only when the text changes. */
  const CODE = "' OR 1=1; --", CODE_GLYPHS = '!<>-_\/[]{}=+*^?#$01';
  const lc = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  let label = null, lastText = '';
  if (lc){
    lc.width = 512; lc.height = 112;
    const ltex = new THREE.CanvasTexture(lc);
    label = new THREE.Sprite(new THREE.SpriteMaterial({ map: ltex, transparent: true, depthWrite: false }));
    label.scale.set(1.5, .33, 1); holes[0].grp.add(label);
  }
  function drawCode(text, done){
    if (!lc || text === lastText) return; lastText = text;
    const x = lc.getContext('2d'); x.clearRect(0, 0, lc.width, lc.height);
    x.fillStyle = 'rgba(10,18,34,.82)'; x.strokeStyle = 'rgba(174,221,232,.45)'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(36, 8); x.arcTo(504, 8, 504, 104, 28); x.arcTo(504, 104, 8, 104, 28); x.arcTo(8, 104, 8, 8, 28); x.arcTo(8, 8, 504, 8, 28); x.closePath(); x.fill(); x.stroke();
    x.font = "500 52px 'IBM Plex Mono', ui-monospace, monospace"; x.textBaseline = 'middle'; x.textAlign = 'center';
    const cw = x.measureText('M').width, start = 256 - cw * text.length / 2;
    for (let i = 0; i < text.length; i++){ x.fillStyle = i < done ? '#F2FAFD' : '#88AAFF'; x.fillText(text[i], start + cw * (i + .5), 58); }
    label.material.map.needsUpdate = true;
  }

  /* The crack: five branches from the impact point, each a chain of thin glowing bars. */
  const HIT = new THREE.Vector3(-.36, .22, FACE + .004);
  let seed = 7319; const rnd = function(a, c){ seed = (seed * 16807) % 2147483647; return a + (c - a) * (seed / 2147483647); };
  const bars = [];
  [.3, 1.5, 2.6, 3.7, 5.0].forEach(function(a0, bi){
    let x = HIT.x, y = HIT.y, a = a0, d0 = 0;
    const n = 3 + (bi % 2), w = .046;
    for (let k = 0; k < n; k++){
      const len = rnd(.1, .2) * (1 - k * .14); a += rnd(-.55, .55);
      const pivot = new THREE.Group(); pivot.position.set(x, y, HIT.z); pivot.rotation.z = a; shield.add(pivot);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, w * 4.2 * (1 - k * .18)), CHALO); glow.geometry.translate(.5, 0, 0); glow.position.z = -.001; pivot.add(glow);
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(1, w * 2 * (1 - k * .18)), CEDGE); edge.geometry.translate(.5, 0, 0); pivot.add(edge);
      const core = new THREE.Mesh(new THREE.PlaneGeometry(1, w * (1 - k * .18)), CRACK); core.geometry.translate(.5, 0, 0); core.position.z = .002; pivot.add(core);
      bars.push({ pivot: pivot, len: len, from: d0, to: d0 + len, total: 0, edge: edge, core: core, bi: bi });
      d0 += len; x += Math.cos(a) * len; y += Math.sin(a) * len;
    }
    bars.filter(function(q){ return q.bi === bi; }).forEach(function(q){ q.total = d0; });
  });

  /* The arrow: tip at the group's origin, pointing along +Z; it flies in from the front right. */
  const arrow = new THREE.Group(); shield.add(arrow);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, 1.4, 12), P.MAT.satin); shaft.geometry.rotateX(Math.PI / 2); shaft.position.z = -.84; arrow.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(.075, .24, 16), P.MAT.ice); head.geometry.rotateX(Math.PI / 2); head.position.z = -.12; arrow.add(head);
  for (let i = 0; i < 3; i++){
    const f = new THREE.Mesh(new THREE.BoxGeometry(.012, .13, .3), P.MAT.accent); f.position.z = -1.42;
    const fg = new THREE.Group(); fg.rotation.z = i * Math.PI * 2 / 3; f.position.y = .07; fg.add(f); arrow.add(fg);
  }
  const DIR = new THREE.Vector3(-.72, -.16, -.68).normalize();
  const START = HIT.clone().addScaledVector(DIR, -3.2), END = HIT.clone().addScaledVector(DIR, .07);
  arrow.lookAt(arrow.position.clone().add(DIR));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.2, .012, 8, 48), CRACK); ring.position.copy(HIT); shield.add(ring);

  g.rotation.set(.1, -.4, 0); g.scale.setScalar(1.15);
  b.update = function(t){
    const u = (t % 7) / 7, TAU = Math.PI * 2;
    /* holes: always there, the light breathing slowly */
    holes.forEach(function(h){
      const p = .5 + .5 * Math.sin(TAU * (u * 2) + h.ph); h.halo.material.opacity = .22 + .22 * p; h.core.scale.setScalar(.92 + .16 * p);
      h.strands.forEach(function(r, k){ r.mesh.visible = op.smoke; if (op.smoke) flow(r, u, h.seed, k * 2.1, h.d); });
    });
    /* arrow: in flight .12 to .3, stuck until .88, then pulled out and falling, hidden after .97 */
    const fly = wave(u, .12, .3), out = wave(u, .88, .97);
    arrow.visible = op.arrow && u >= .12 && u < .97;
    arrow.position.lerpVectors(START, END, fly * fly);
    if (out > 0){ arrow.position.copy(END).addScaledVector(DIR, -.5 * out); arrow.position.y -= 1.4 * out * out; }
    const wob = u > .3 && u < .88 ? Math.sin((u - .3) * 7 * 40) * .05 * Math.exp(-(u - .3) * 7 * 3) : 0;
    arrow.rotation.z = wob;
    /* impact: the shield jolts, a ring flashes */
    const hitK = op.arrow ? wave(u, .3, .4) : 0;
    shield.rotation.y = op.arrow && u > .3 ? -Math.sin(hitK * Math.PI * 3) * .07 * (1 - hitK) : 0;
    ring.visible = hitK > 0 && hitK < 1; ring.scale.setScalar(1 + hitK * 2.2);
    /* crack grows .3 to .52, fades .88 to .98 */
    const grow = op.arrow ? easeOut(wave(u, .3, .52)) : 0, fade = 1 - wave(u, .88, .98);
    CRACK.opacity = fade; CEDGE.opacity = .85 * fade; CHALO.opacity = .55 * fade;
    bars.forEach(function(q){
      const d = grow * q.total, l = clamp(d - q.from, 0, q.len);
      q.pivot.visible = l > .002; q.pivot.scale.set(Math.max(l, .001), 1, 1);
    });
    /* the virus: through the top hole and out along its arc, spinning; the code decodes beside it */
    const vk = wave(u, .54, .86), H0 = holes[0];
    virus.visible = op.virus && vk > 0 && vk < 1;
    if (virus.visible){
      const c = pathAt(H0.strands[0].h, u, H0.seed, 0, H0.d, .05 + vk * 1.05);
      virus.position.set(c.x, c.y, c.z); virus.rotation.set(u * 9, u * 13, 0);
      virus.scale.setScalar(Math.min(1, vk / .08) * Math.min(1, (1 - vk) / .08));
    }
    if (label){
      const show = op.virus ? clamp((vk - .12) / .1, 0, 1) * clamp((1 - vk) / .1, 0, 1) : 0;
      label.visible = show > 0; label.material.opacity = show;
      if (label.visible){
        label.position.set(virus.position.x + .32, virus.position.y + .36, virus.position.z + .05);
        const p = wave(u, .58, .76), n = CODE.length, done = Math.floor(p * (n + .99));
        const tick = Math.floor(t * 14);
        let text = '';
        for (let i = 0; i < n; i++) text += i < done || CODE[i] === ' ' ? CODE[i] : CODE_GLYPHS[(tick * 7 + i * 13) % CODE_GLYPHS.length];
        drawCode(text, done);
      }
    }
    g.rotation.y = -.4 + Math.sin(TAU * u) * .18;
  };
  return b;
}

/* ---- Terminal: a screen types its lines with a blinking cursor. Rests with the lines written.
   Loop 6 s. ---- */
export function buildTerminal(P, parts){
  P = P || palette();
  /* Parts (Phase 4b): how many lines, and whether they type out (off: written; cursor blinks). */
  const o = partsOf('terminal', parts);
  const b = base(P), g = b.g;
  const mon = new THREE.Group(); mon.position.y = .22; g.add(mon);
  mon.add(new THREE.Mesh(slab(2.9, 1.95, .16, .16), P.MAT.glossy));
  const screen = new THREE.Mesh(slab(2.62, 1.66, .03, .08), P.MAT.dim); screen.position.z = .085; mon.add(screen);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(.18, .5, .1), P.MAT.satin); neck.position.set(0, -1.18, -.05); g.add(neck);
  const foot = new THREE.Mesh(slab(1.1, .12, .5, .05), P.MAT.satin); foot.rotation.x = Math.PI / 2; foot.position.set(0, -1.44, 0); g.add(foot);
  const rows = [[0, .9, P.MAT.ice], [.2, 1.3, P.MAT.satin], [.2, .75, P.MAT.accent], [.4, 1.05, P.MAT.satin], [.2, .55, P.MAT.ice], [0, 1.15, P.MAT.satin]].slice(0, o.count);
  const L = rows.map(function(r, i){
    const y = .58 - i * .22, chev = new THREE.Mesh(new THREE.BoxGeometry(.1, .05, .03), P.MAT.accent);
    chev.position.set(-1.12, y, .12); chev.rotation.z = -.6; mon.add(chev);
    const m = new THREE.Mesh(barGeo(r[1], .085, .03), r[2]); m.position.set(-.98 + r[0], y, .12); mon.add(m);
    return { m: m, x: -.98 + r[0], w: r[1], y: y, chev: chev };
  });
  const cursor = new THREE.Mesh(new THREE.BoxGeometry(.09, .15, .03), P.MAT.accent); mon.add(cursor);
  g.rotation.set(.1, -.3, 0); g.scale.setScalar(.88);
  b.update = function(t){
    const u = o.move ? (t % 6) / 6 : .85, clear = 1 - easeIO(wave(u, .92, 1));
    let at = L[0];
    L.forEach(function(o, i){
      const k = wave(u, .04 + i * .12, .14 + i * .12);
      o.m.scale.x = Math.max(.001, k * clear); o.chev.visible = u > .04 + i * .12 - .02 && clear > .5;
      if (k > 0) at = o;
    });
    cursor.position.set(at.x + at.w * at.m.scale.x + .08, at.y, .12);
    cursor.visible = clear > .5 && (b.live < .5 || Math.sin(t * 9) > -.2);
    g.rotation.y = -.3 + Math.sin(t * .3) * .12;
  };
  return b;
}

/* ---- Gears: three gears mesh and turn; they slow to a stop as the object comes to rest.
   Loop 6 s. ---- */
function gearGeo(teeth, rO, rI, hole){
  const s = new THREE.Shape(), step = Math.PI * 2 / teeth;
  for (let i = 0; i < teeth; i++){
    const a = i * step, p = [[a, rI], [a + step * .18, rO], [a + step * .5, rO], [a + step * .68, rI]];
    p.forEach(function(q, j){ const x = Math.cos(q[0]) * q[1], y = Math.sin(q[0]) * q[1]; if (i === 0 && j === 0) s.moveTo(x, y); else s.lineTo(x, y); });
  }
  s.closePath();
  const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h);
  const geo = new THREE.ExtrudeGeometry(s, { depth: .2, bevelEnabled: true, bevelThickness: .03, bevelSize: .025, bevelSegments: 2, curveSegments: 16 });
  geo.translate(0, 0, -.1);
  return geo;
}
export function buildGears(P, parts){
  P = P || palette();
  /* Parts (Phase 4b): two or three gears, and whether they turn (off: still; the sway goes on). */
  const o = partsOf('gears', parts);
  const b = base(P), g = b.g;
  const spec = [[14, 1.0, .86, .22, P.MAT.glossy], [9, .66, .52, .14, P.MAT.accent], [11, .78, .64, .17, P.MAT.satin]];
  const pitch = spec.map(function(s){ return (s[1] + s[2]) / 2; });
  const A = new THREE.Vector3(-.55, .1, 0);
  const place = [A, A.clone().add(new THREE.Vector3(Math.cos(-.45), Math.sin(-.45), 0).multiplyScalar(pitch[0] + pitch[1] + .03)),
    A.clone().add(new THREE.Vector3(Math.cos(1.9), Math.sin(1.9), 0).multiplyScalar(pitch[0] + pitch[2] + .03))];
  const gears = spec.slice(0, o.count).map(function(s, i){
    const m = new THREE.Mesh(gearGeo(s[0], s[1], s[2], s[3]), s[4]); m.position.copy(place[i]); g.add(m);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(s[3] * .7, s[3] * .7, .3, 20), P.MAT.dim); axle.rotation.x = Math.PI / 2; axle.position.copy(place[i]); g.add(axle);
    return { m: m, teeth: s[0] };
  });
  g.rotation.set(.38, -.35, 0); g.scale.setScalar(.95);
  /* Meshing: each small gear sits at angle phi around the big one. When a big-gear tooth points at
     phi, the small gear must show a gap toward the big one (phi + pi). Tooth centers are at 0.34 of a
     tooth step and gap centers at 0.84 (see gearGeo), which gives the start angle C below. */
  const N0 = spec[0][0], phis = [0, -.45, 1.9];
  const C = phis.map(function(phi, i){ const Nj = spec[i][0], sj = Math.PI * 2 / Nj; return i ? phi * (1 + N0 / Nj) + Math.PI - 1.18 * sj : 0; });
  /* Seamless loop: in one loop (6 s) the big gear turns exactly 9 teeth, so every gear ends on a
     whole tooth and the restart is invisible; the sway also completes one full cycle. */
  const LOOP = 6, SPEED = 9 * (Math.PI * 2 / N0) / LOOP;
  b.update = function(t){
    const th = (o.move ? t : LOOP) * SPEED;
    gears[0].m.rotation.z = th;
    gears[1].m.rotation.z = C[1] - th * N0 / gears[1].teeth;
    if (gears[2]) gears[2].m.rotation.z = C[2] - th * N0 / gears[2].teeth;
    g.rotation.y = -.35 + Math.sin(t * Math.PI * 2 / LOOP) * .15;
  };
  return b;
}

/* ---- Vibe tower: the same blocks as the engineered tower, but piled up with no plan. Each block
   lands off-center and at an odd angle, and the pile leans. Then one block is pulled out, as with
   the engineered tower, and here the whole tower shakes and collapses into rubble on the ground.
   Rests as the rubble. Loop 8 s. A seeded random, so the pile is messy but the same every time. ---- */
export function buildVibeTower(P, parts){
  P = P || palette();
  /* Parts (Phase 4b): how many blocks, and whether the tower collapses (off: it stays standing,
     leaning). The random pile is the same for the first blocks whatever the count; at 11 blocks
     every number is as before. */
  const op = partsOf('vibe-tower', parts), st = .04 * Math.min(1, 11 / op.count);
  const b = base(P), g = b.g;
  let seed = 20251102; const rnd = function(a, c){ seed = (seed * 16807) % 2147483647; return a + (c - a) * (seed / 2147483647); };
  const geo = new THREE.BoxGeometry(.4, .24, 1.28), edge = new THREE.EdgesGeometry(geo), N = op.count, blocks = [];
  const tower = new THREE.Group(); tower.position.set(-.25, -1.2, 0); g.add(tower);
  let y = 0, dx = 0, dz = 0;
  for (let i = 0; i < N; i++){
    const sx = rnd(.8, 1.35), sz = rnd(.7, 1.12), mats = [P.MAT.satin, P.MAT.glossy, P.MAT.dim, P.MAT.satin];
    const m = new THREE.Mesh(geo, i === 3 || i === 7 || i === N - 1 ? P.MAT.accent : mats[Math.floor(rnd(0, 4))]);
    m.add(new THREE.LineSegments(edge, P.line(.22)));
    m.scale.set(sx, 1, sz); tower.add(m);
    dx += rnd(-.1, .17); dz += rnd(-.09, .09);
    y += .2 + rnd(0, .05);
    const o = { m: m, sx: sx, home: new THREE.Vector3(dx + rnd(-.22, .22), y, dz + rnd(-.18, .18)), ry: rnd(0, Math.PI), rz: rnd(-.15, .15), rx: rnd(-.1, .1) };
    /* Where it ends up when the tower falls: scattered on the ground, most lying on their side,
       a few on top of others. Higher blocks fall further. */
    const lie = rnd(0, 1) > .3, spread = .7 + i * .17;
    o.to = new THREE.Vector3(o.home.x * .3 + rnd(-1, 1) * spread, (lie ? .2 * sx : .12) + (i % 4 === 3 ? .24 : 0), o.home.z + rnd(-1.1, 1.1));
    o.toR = new THREE.Vector3(rnd(-.08, .08), o.ry + rnd(-1.6, 1.6), lie ? Math.PI / 2 * (rnd(0, 1) > .5 ? 1 : -1) : rnd(-.1, .1));
    blocks.push(o);
  }
  const pulled = blocks[4];
  g.rotation.set(.22, -.5, 0); g.scale.setScalar(N > 11 ? .92 * 11 / N : .92);
  b.update = function(t){
    const u = (t % 8) / 8, leave = easeIO(wave(u, .9, 1));
    /* One block is pulled out (.48 to .58); the pile shakes (.55 to .64); then it collapses. */
    const pull = op.move ? easeIO(wave(u, .48, .58)) : 0, shake = op.move ? Math.sin(t * 22) * .03 * Math.sin(Math.PI * wave(u, .55, .65)) : 0;
    tower.rotation.z = shake; tower.rotation.x = shake * .5;
    blocks.forEach(function(o, i){
      const k = easeOut(wave(u, i * st, i * st + .13));
      /* Lower blocks give way first; each falls with growing speed and bounces a little. */
      const c = op.move ? wave(u, .62 + i * .007, .62 + i * .007 + .13) : 0, f = c * c, hop = Math.sin(Math.PI * Math.min(1, c * 1.25)) * .12 * c;
      o.m.position.copy(o.home);
      if (o === pulled){ o.m.position.x += Math.sin(o.ry) * .7 * pull; o.m.position.z += Math.cos(o.ry) * .7 * pull; }
      const start = o.m.position.clone();
      o.m.position.lerpVectors(start, o.to, f); o.m.position.y += hop;
      o.m.position.y += (1 - k) * 1.7 + leave * (1.4 + i * .1);
      o.m.rotation.set(o.rx + (o.toR.x - o.rx) * f, o.ry + (1 - k) * 1.4 + (o.toR.y - o.ry) * f, o.rz + (o.toR.z - o.rz) * f);
      o.m.scale.y = Math.max(.001, k * (1 - leave));
      o.m.visible = k > .001;
    });
    g.rotation.y = -.5 + Math.sin(t * .22) * .12;
  };
  return b;
}
/* Objects waiting for the author's yes (shown on the preview page only). None right now. */
export const VIBE_PREVIEW = [];

/* In the app's 3D library (objects.js adds them). */
export const VIBE_OBJECTS = [
  { id: 'scale', name: 'Balance scale', desc: 'YES on one side, NO on the other; it weighs, then settles level. For debates and comparisons.', build: buildScale, loop: 8, rest: 1 },
  { id: 'prompt', name: 'Prompt to code', desc: 'A chat bubble sends a stream into a code window, where the lines write themselves.', build: buildPrompt, loop: 7, rest: .9 },
  { id: 'tower', name: 'Engineered tower', desc: 'Blocks stack into a neat, planned tower; one is tested by sliding it out, and the tower holds. How an engineer builds a system.', build: buildTower, loop: 8, rest: .72 },
  { id: 'shield', name: 'Security shield', desc: 'An arrow cracks the shield; smoke and a virus carrying code pass through tiny holes. Vulnerability, security risk.', build: buildShieldCrack, loop: 7, rest: .8 },
  { id: 'terminal', name: 'Terminal', desc: 'A screen types its lines with a blinking cursor. Code, programming, commands.', build: buildTerminal, loop: 6, rest: .85 },
  { id: 'vibe-tower', name: 'Vibe tower', desc: 'The same blocks, piled up with no plan: they land crooked and the pile leans. When one block is pulled out, the whole tower collapses. How a system can look when it is built without a background.', build: buildVibeTower, loop: 8, rest: .84 },
  { id: 'gears', name: 'Gears', desc: 'Three gears mesh and turn, then slow to a stop. Engineering, how parts work together.', build: buildGears, loop: 6, rest: 1 }
];
