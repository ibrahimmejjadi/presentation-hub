import * as THREE from 'three';

import { $, clamp, easeOut, RM } from './util.js';

/* ================= LOADER CUBE =================
   A 3x3x3 cube in one color (Ink: a near-black navy from the hub palette) on its own small renderer.
   Cubelets have softly rounded edges and nearly touch, with a thin black line at each seam.
   Like a real puzzle cube, each side has its own identity: not a color but a surface layout
   (gloss, matte, dots, grain, ribs, grid), so twisting scrambles the layouts. A Resend-style
   light rig (soft spot, rim, moving key light) makes highlights slide over it as it turns.
   Idle: it spins and twists itself. Drag on empty space or with inertia to spin; swipe across a
   face to twist that layer. If you touch it, the hub waits for "Enter the hub". */
export let LC = null;
/* A box with rounded edges: a segmented box whose vertices are pulled onto rounded corners.
   Most segments sit in the rounded band so the edges stay smooth at small sizes. */
export function roundedBox(s, rad, seg){
  const g = new THREE.BoxGeometry(s, s, s, seg, seg, seg), p = g.attributes.position, nr = g.attributes.normal;
  const half = s / 2, h = half - rad, flat = 2 / seg, v = new THREE.Vector3(), c = new THREE.Vector3();
  const remap = function(x){ const a = Math.abs(x) / half; return Math.sign(x) * (a <= flat ? a / flat * h : h + (a - flat) / (1 - flat) * rad); };
  for (let i = 0; i < p.count; i++){
    v.set(remap(p.getX(i)), remap(p.getY(i)), remap(p.getZ(i)));
    c.set(clamp(v.x, -h, h), clamp(v.y, -h, h), clamp(v.z, -h, h));
    v.sub(c); if (v.lengthSq() < 1e-12) v.set(0, 0, 1); v.normalize();
    nr.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(rad).add(c); p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
export function canvasTex(draw){ const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d'), 256); return new THREE.CanvasTexture(c); }
export function startLoaderCube(){
  if (!window.THREE) return;
  const cv = $('ld-cube');
  let r; try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch(e) { cv.hidden = true; return; }
  const lin = function(h){ return new THREE.Color(h).convertSRGBToLinear(); };
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.outputEncoding = THREE.sRGBEncoding;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; r.setClearColor(0x000000, 0);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 50); cam.position.set(0, 0, 11);
  /* Lighting does most of the work here (like the Resend cube): a dark room, one strong soft key
     light, a cool rim behind, and very little ambient, so faces fall off from bright to shaded,
     seams sit in real shadow, and highlights travel over the edges as the cube and the light move. */
  const pm = new THREE.PMREMGenerator(r), es = new THREE.Scene(); es.background = lin('#06080E');
  /* Reflections: one bright softbox strip above-left (the streak that glides over glossy squares),
     a small cool panel at the side, and a faint low bounce. */
  [[10, 1.6, '#FFFFFF', 2.4, -2, 7, 4], [2, 6, '#B4C2FF', .55, -7, 0, 2], [8, 2, '#FFFFFF', .15, 0, -7, 2]].forEach(function(b){
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b[0], b[1]), new THREE.MeshBasicMaterial({ color: lin(b[2]).multiplyScalar(b[3]), side: THREE.DoubleSide }));
    m.position.set(b[4], b[5], b[6]); m.lookAt(0, 0, 0); es.add(m);
  });
  scene.environment = pm.fromScene(es, .03).texture; pm.dispose();
  scene.add(new THREE.HemisphereLight(lin('#DCE2F8'), lin('#0A0E18'), .1));
  /* A narrow, fully soft cone: the lit corner glows and the far corner falls into a cool shade. */
  const key = new THREE.SpotLight(0xffffff, 4.2, 22, .25, 1, 1.4);
  key.position.set(-4, 6, 7); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 3;
  key.shadow.camera.near = 4; key.shadow.camera.far = 18;
  scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight(lin('#B4C2FF'), 1.2); rim.position.set(3, 3, -7); scene.add(rim);
  const fill = new THREE.DirectionalLight(lin('#8E9CD6'), .18); fill.position.set(5, -3, 4); scene.add(fill);
  const KEY0 = key.position.clone(), lightAim = { x: 0, y: 0 };
  const root = new THREE.Group(); scene.add(root);
  root.quaternion.setFromEuler(new THREE.Euler(.55, -.72, 0));
  /* One color everywhere: Ink #141B2B, next to the hub surface colors. Dark surfaces let the
     light do the work (edge highlights, reflection streaks).
     Like a real puzzle cube, each SIDE has its own identity, but instead of a color (red,
     yellow...) every side has its own surface layout. Twisting mixes the layouts, so the cube
     can be scrambled and solved like the real thing:
       +x Gloss   smooth, sharp clearcoat (a crisp reflection streak)
       -x Matte   frosted, almost no reflection
       +y Dots    perforated: matte holes in a satin face
       -y Grain   fine sand texture
       +z Ribs    fine parallel grooves, like brushed metal
       -z Grid    small square tiles with recessed lines
     Patterns live in roughness and bump maps, so they read through the light: the glossy
     parts catch the streak and the matte parts break it up. */
  const COL = lin('#141B2B');
  /* draw(g, S, a, b): paints a pattern with background tone a and pattern tone b. One drawing
     gives the color map (subtle darkening), the bump map and the roughness map. */
  function pattern(draw, colorPair, roughPair){
    return { map: canvasTex(function(g, S){ draw(g, S, colorPair[0], colorPair[1]); }), rough: canvasTex(function(g, S){ draw(g, S, roughPair[0], roughPair[1]); }) };
  }
  const drawDots = function(g, S, a, b){
    g.fillStyle = a; g.fillRect(0, 0, S, S); g.fillStyle = b; const st = S / 20;
    for (let y = 0; y < 25; y++) for (let x = 0; x < 22; x++){ g.beginPath(); g.arc((x + (y % 2) * .5) * st, y * st * .87 + st * .4, st * .24, 0, Math.PI * 2); g.fill(); }
  };
  const drawRibs = function(g, S, a, b){
    g.fillStyle = a; g.fillRect(0, 0, S, S); g.fillStyle = b; const n = 24, st = S / n;
    for (let i = 0; i < n; i++) g.fillRect(0, i * st, S, st * .32);
  };
  const drawGrid = function(g, S, a, b){
    g.fillStyle = a; g.fillRect(0, 0, S, S); g.fillStyle = b; const n = 5, st = S / n, w = Math.max(3, st * .09);
    for (let i = 0; i <= n; i++){ g.fillRect(i * st - w / 2, 0, w, S); g.fillRect(0, i * st - w / 2, S, w); }
  };
  const drawGrain = function(g, S, a, b){
    const d = g.createImageData(S, S), lo = parseInt(a.slice(1, 3), 16), hi = parseInt(b.slice(1, 3), 16);
    for (let i = 0; i < d.data.length; i += 4){ const v = lo + Math.random() * (hi - lo); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
  };
  const DOTS = pattern(drawDots, ['#ffffff', '#6a6f7c'], ['#555555', '#ffffff']);
  const RIBS = pattern(drawRibs, ['#ffffff', '#7a7f8b'], ['#4a4a4a', '#ffffff']);
  const GRID = pattern(drawGrid, ['#ffffff', '#555a66'], ['#3d3d3d', '#ffffff']);
  const GRAIN = pattern(drawGrain, ['#e6e6e6', '#ffffff'], ['#b0b0b0', '#ffffff']);
  [DOTS, RIBS, GRID, GRAIN].forEach(function(p){ [p.map, p.rough].forEach(function(t){ t.anisotropy = Math.min(4, r.capabilities.getMaxAnisotropy()); }); });
  const patterned = function(p, bump, env, metal){
    return new THREE.MeshStandardMaterial({ color: COL, roughness: 1, metalness: metal, map: p.map, roughnessMap: p.rough, bumpMap: p.map, bumpScale: bump, envMapIntensity: env });
  };
  const SIDES = [
    new THREE.MeshPhysicalMaterial({ color: COL, roughness: .5, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: .9 }),
    new THREE.MeshStandardMaterial({ color: COL, roughness: .65, metalness: .02, envMapIntensity: .1 }),
    patterned(DOTS, .004, .45, .15),
    patterned(GRAIN, .002, .2, .05),
    patterned(RIBS, .003, .55, .35),
    patterned(GRID, .004, .45, .15)
  ];
  /* Cubelets nearly touch (.975 on a 1.0 grid). The faces between them are near-black,
     so each seam shows as one thin, even dark line. */
  const inner = new THREE.MeshStandardMaterial({ color: lin('#05070C'), roughness: .8 });
  const geo = roundedBox(.975, .07, 12), cubes = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++){
    /* Box face groups: +x, -x, +y, -y, +z, -z. Each outer face gets its side's layout. */
    const mats = [x === 1, x === -1, y === 1, y === -1, z === 1, z === -1].map(function(o, k){ return o ? SIDES[k] : inner; });
    const m = new THREE.Mesh(geo, mats); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; root.add(m); cubes.push(m);
  }
  const AX = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
  const st = { touched: false, alive: true, twist: null, drag: null, vx: 0, vy: 0, lastUser: 0, nextAuto: performance.now() + 900 };
  function size(){ const w = cv.clientWidth || 260, h = cv.clientHeight || 260; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  size();
  function snap(o){
    const m4 = new THREE.Matrix4().makeRotationFromQuaternion(o.quaternion), e = m4.elements;
    [0, 1, 2, 4, 5, 6, 8, 9, 10].forEach(function(i){ e[i] = Math.round(e[i]); });
    o.quaternion.setFromRotationMatrix(m4);
    o.position.set(Math.round(o.position.x), Math.round(o.position.y), Math.round(o.position.z));
  }
  function startTwist(axisIdx, layer, sign){
    if (st.twist) return;
    const pivot = new THREE.Group(); root.add(pivot);
    const k = ['x', 'y', 'z'][axisIdx];
    cubes.forEach(function(c){ if (Math.round(c.position[k]) === layer) pivot.attach(c); });
    st.twist = { pivot: pivot, axis: AX[axisIdx], target: sign * Math.PI / 2, t0: performance.now(), dur: RM ? 120 : 280 };
  }
  function endTwist(){
    const tw = st.twist; tw.pivot.quaternion.setFromAxisAngle(tw.axis, tw.target);
    tw.pivot.children.slice().forEach(function(c){ root.attach(c); snap(c); });
    root.remove(tw.pivot); st.twist = null;
  }
  function ndc(e){ const b = cv.getBoundingClientRect(); return new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height * 2 - 1)); }
  function toScreen(vLocal){ const p = root.localToWorld(vLocal.clone()).project(cam); return new THREE.Vector2(p.x, -p.y); }
  const ray = new THREE.Raycaster();
  cv.addEventListener('pointerdown', function(e){
    st.touched = true; st.lastUser = performance.now();
    try { cv.setPointerCapture(e.pointerId); } catch(err) {}
    ray.setFromCamera(ndc(e), cam);
    const hit = st.twist ? null : ray.intersectObjects(cubes, false)[0];
    let face = null;
    if (hit){
      /* Rounded edges make triangle normals diagonal near corners, so the face is taken from
         the dominant axis of the touched point relative to the cubelet centre. */
      const p = root.worldToLocal(hit.point.clone()), o = p.clone().sub(hit.object.position);
      const k = Math.abs(o.x) >= Math.abs(o.y) && Math.abs(o.x) >= Math.abs(o.z) ? 0 : (Math.abs(o.y) >= Math.abs(o.z) ? 1 : 2);
      const n = new THREE.Vector3(); n.setComponent(k, Math.sign(o.getComponent(k)) || 1);
      face = { obj: hit.object, n: n, p: p };
    }
    st.drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, face: face, used: false };
    st.vx = st.vy = 0;
  });
  cv.addEventListener('pointermove', function(e){
    const d = st.drag; if (!d) return;
    st.lastUser = performance.now();
    const dx = e.clientX - d.lx, dy = e.clientY - d.ly; d.lx = e.clientX; d.ly = e.clientY;
    if (d.face){
      if (d.used) return;
      const tx = e.clientX - d.x, ty = e.clientY - d.y;
      if (Math.hypot(tx, ty) < 12) return;
      d.used = true;
      /* For each axis the touched face can turn around, nudge the touched point by a small
         positive rotation and see where it goes on screen. The axis whose motion best matches
         the swipe wins, and the sign of that match is the twist direction. Measuring the touched
         point itself (not the face centre) keeps steep, foreshortened faces turning with the finger. */
      const n = d.face.n, p = d.face.p, c = d.face.obj.position, from = toScreen(p), cb = cv.getBoundingClientRect();
      const drag = new THREE.Vector2(tx, ty).normalize();
      let best = null;
      AX.forEach(function(ax, k){
        if (Math.abs(ax.dot(n)) > .5) return;
        const v = toScreen(p.clone().applyAxisAngle(ax, .05)).sub(from);
        v.x *= cb.width; v.y *= cb.height;
        if (v.lengthSq() < 1e-9) return;
        const dot = v.normalize().dot(drag);
        if (!best || Math.abs(dot) > Math.abs(best.dot)) best = { k: k, dot: dot };
      });
      if (!best) return;
      startTwist(best.k, Math.round(c.getComponent(best.k)), Math.sign(best.dot));
      return;
    }
    const qy = new THREE.Quaternion().setFromAxisAngle(AX[1], dx * .01), qx = new THREE.Quaternion().setFromAxisAngle(AX[0], dy * .01);
    root.quaternion.premultiply(qy).premultiply(qx);
    st.vx = dy * .01; st.vy = dx * .01;
  });
  function up(){ st.drag = null; }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  function loop(now){
    if (!st.alive) return;
    requestAnimationFrame(loop);
    /* The cube never stops: the slow spin eases back in within a second of your last touch,
       and self-twists resume 2.5 s after you stop playing. Only an active drag holds it still. */
    const since = now - st.lastUser;
    if (!st.drag){
      st.vx *= .95; st.vy *= .95;
      const auto = RM ? 0 : .0035 * clamp((since - 150) / 750, 0, 1);
      const qy = new THREE.Quaternion().setFromAxisAngle(AX[1], st.vy + auto), qx = new THREE.Quaternion().setFromAxisAngle(AX[0], st.vx);
      root.quaternion.premultiply(qy).premultiply(qx);
    }
    if (st.twist){
      const tw = st.twist, k = easeOut((now - tw.t0) / tw.dur);
      tw.pivot.quaternion.setFromAxisAngle(tw.axis, tw.target * k);
      if (k >= 1) endTwist();
    } else if (!st.drag && !RM && since > 2500 && now > st.nextAuto){
      startTwist(Math.floor(Math.random() * 3), Math.floor(Math.random() * 3) - 1, Math.random() < .5 ? 1 : -1);
      st.nextAuto = now + 1100;
    }
    /* The key light drifts slowly on its own and leans toward the pointer, so highlights keep
       moving over the edges and glossy squares. Reduced motion keeps it still. */
    const t = now / 1000, drift = RM ? 0 : 1;
    lightAim.x += (pointerAim.x - lightAim.x) * .05; lightAim.y += (pointerAim.y - lightAim.y) * .05;
    key.position.set(KEY0.x + (Math.sin(t * .35) * 2.2 + lightAim.x * 3.5) * drift, KEY0.y + (Math.cos(t * .27) * 1.2 - lightAim.y * 3) * drift, KEY0.z);
    r.render(scene, cam);
  }
  const pointerAim = { x: 0, y: 0 };
  function aim(e){ const b = cv.getBoundingClientRect(); pointerAim.x = clamp((e.clientX - (b.left + b.width / 2)) / (b.width * 1.5), -1, 1); pointerAim.y = clamp((e.clientY - (b.top + b.height / 2)) / (b.height * 1.5), -1, 1); }
  addEventListener('pointermove', aim, { passive: true });
  requestAnimationFrame(loop);
  addEventListener('resize', size);
  LC = { st: st, stop: function(){ st.alive = false; removeEventListener('resize', size); removeEventListener('pointermove', aim); setTimeout(function(){ try { r.dispose(); r.forceContextLoss(); } catch(e) {} }, 700); } };
}
export function waitForEnter(){
  return new Promise(function(res){
    const b = $('ld-enter'); b.hidden = false; $('ld-hint').textContent = 'Everything is loaded. Keep playing, or enter when ready.';
    setTimeout(function(){ b.focus(); }, 30);
    function go(){ b.removeEventListener('click', go); removeEventListener('keydown', kd); res(); }
    function kd(e){ if (e.key === 'Enter') go(); }
    b.addEventListener('click', go); addEventListener('keydown', kd);
  });
}
