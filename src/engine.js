/* The 3D engine: one shared WebGL canvas behind the page. It builds every scene up front, then
   draws the current one, placed with camera.setViewOffset toward a target point (the hero box
   in the hub, the right side of the stage in a deck). In a deck, each slide plays its scene
   PLAYS times, eases to a rest pose, and stops drawing until something changes. */
import * as THREE from 'three';

import { $, RM, SPEED, easeOut } from './util.js';
import { view } from './view.js';
import { makeMaterials, buildEnv, palette, C } from './scenes/materials.js';
import { lookBuild } from './scenes/looks.js';
import { BUILDERS, PLAYBACK } from './scenes/index.js';
import { DECKS } from './content/decks.js';
import { OBJECT_BY_ID } from './objects.js';
import { restTime, sceneTime as objectTime } from './playback.js';
import { clearFloats } from './tags.js';

const canvas = $('gl'), stage = $('stage');
export let W = innerWidth, H = innerHeight;
let stageRect = {l:0,t:0,w:1,h:1};
let renderer = null, camera = null, built = {}, curKey = 'hub', introT = 0, swapTimer = 0;
let mxS = 0, myS = 0;
/* Each slide's 3D animation plays PLAYS times, then eases to a still pose and rendering stops.
   Opening a slide again (going back, or forward again) restarts it from the beginning. R replays it. */
export const PLAYS = 3, SETTLE = 1.5;
const EXPOSURE = 1.05;
let dirty = true;
/* 3D covers for the hub cards, made once during loading (deck id -> PNG data URL). */
export const thumbs = {};

export function layout(){
  W = innerWidth; H = innerHeight;
  /* Presenter view (presenter.js): the stage fits the "Now" frame instead of the whole window. */
  const box = document.body.classList.contains('presenter') && document.getElementById('pv-cur-box');
  const r = box ? box.getBoundingClientRect() : null;
  if (r && r.width > 2){
    const s = Math.min(r.width / 1920, r.height / 1080), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    $('deck').style.setProperty('--s', s); stage.style.setProperty('--s', s); stage.style.setProperty('--cx', cx + 'px'); stage.style.setProperty('--cy', cy + 'px');
    stageRect = { l: cx - 960 * s, t: cy - 540 * s, w: 1920 * s, h: 1080 * s };
    if (renderer){ renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); }
    dirty = true;
    return;
  }
  const s = Math.min(W / 1920, H / 1080);
  $('deck').style.setProperty('--s', s); stage.style.setProperty('--s', s);
  stageRect = { l: (W - 1920 * s) / 2, t: (H - 1080 * s) / 2, w: 1920 * s, h: 1080 * s };
  if (renderer){ renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); }
  dirty = true;
}
function target(){
  /* The slide can be missing for a moment (the open deck was replaced by a shorter one). */
  if (view.mode === 'deck' && view.cur && view.cur.slides[view.idx]){
    const sl = view.cur.slides[view.idx];
    return { x: stageRect.l + stageRect.w * sl.tx, y: stageRect.t + stageRect.h * sl.ty, k: stageRect.h / H * .95 };
  }
  if (!view.heroVis) return { x: W / 2, y: H / 2, k: 1 };
  const r = view.heroVis.getBoundingClientRect(), m = Math.min(r.width, r.height);
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, k: 1.22 * m / H };
}
/* Pause (P while presenting): the 3D clock stops. clockNow() is the time every animation reads;
   it does not advance while paused, so Play goes on from exactly where it stopped. */
let paused = false, pauseAt = 0, pausedMs = 0;
function clockNow(t){ return paused ? pauseAt - pausedMs : (t == null ? performance.now() : t) - pausedMs; }
export function isPaused(){ return paused; }
export function setPaused(p){
  p = !!p; if (p === paused) return;
  const now = performance.now();
  if (p){ pauseAt = now; } else { pausedMs += now - pauseAt; }
  paused = p; dirty = true;
}
function frame(real){
  requestAnimationFrame(frame);
  if (!renderer || document.hidden) return;
  const now = clockNow(real);
  /* The editor covers the page, so the 3D canvas behind it is paused (no GPU work while editing),
     unless the editor is previewing objects (C3). */
  const editor = view.mode === 'editor';
  if (editor && !objs.length) return;
  /* Your own decks (view.user) have no built-in scene: only their slide objects are drawn. */
  const b = (editor || (view.mode === 'deck' && view.user)) ? null : built[curKey];
  if (!b && !objs.length) return;
  let mainMoving = false, lt = 0, inDeck = false;
  if (b){
    lt = (now - introT) / 1000 * SPEED + 0.0001; inDeck = view.mode === 'deck';
    /* Endless: only reduced motion settles on the rest pose. Paused: nothing moves. */
    mainMoving = !paused && !(inDeck && RM && (now - introT) > 1000);
  }
  const objMoving = !paused && objs.some(function(o){ return now < o.restAt; });
  if (!mainMoving && !objMoving && !dirty) return;
  dirty = false;
  if (b){
    b.update(sceneTime(b, lt, inDeck));
    const tg = target(), e = easeOut((now - introT) / 900), par = inDeck ? 0 : 1;
    mxS += (view.mx * par - mxS) * .05; myS += (view.my * par - myS) * .05;
    b.outer.scale.setScalar(tg.k * (.86 + .14 * e));
    b.outer.rotation.set(myS * .12, mxS * .18 - (1 - e) * .6, 0);
    camera.setViewOffset(W, H, W / 2 - tg.x, H / 2 - tg.y, W, H);
    /* Presenter view: a built-in deck's scene is drawn only inside the "Now" frame. */
    if (inDeck && document.body.classList.contains('presenter')){
      renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.clear();
      renderer.setScissorTest(true); renderer.setScissor(stageRect.l, H - stageRect.t - stageRect.h, stageRect.w, stageRect.h);
      renderer.render(b.scene, camera);
      renderer.setScissorTest(false);
    }
    else renderer.render(b.scene, camera);
  } else {
    renderer.setViewport(0, 0, W, H); renderer.clear();
  }
  if (objs.length) drawObjects(now);
}

/* ================= Library objects on a slide (Phase C) =================
   showObjects([{ key, kind, color, plays, speed, getRect }]) draws each object inside its own box
   (getRect returns its screen rectangle) on the shared canvas, using a scissor, so any number of
   objects share one renderer. Each one starts fresh when shown, plays `plays` times at `speed`,
   eases into its rest pose and stops; when everything is at rest, drawing stops. Instances are
   kept per key, and rebuilt only when the object kind or its color changes. */
const objCam = new THREE.PerspectiveCamera(35, 1, .1, 100); objCam.position.set(0, 0, 9);
let objs = [];
const objCache = {}, stills = {};
/* look: a full theme's 3D look (themes.js), or null for the original look. dark: false on a light
   classic theme (the look already knows for full themes). */
/* A soft floor under every object (design pass, 9 Dec 2026): the objects floated in empty space.
   On a dark theme it is a faint pool of the theme's color, on a light theme a soft shadow. It sits
   just under the object's lowest point as built, and turns with the view settings like a real floor.
   A builder can set b.noFloor to go without. */
let floorTexture = null;
function addFloor(b, dark, color){
  if (b.noFloor) return;
  b.outer.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(b.g); if (box.isEmpty()) return;
  /* Kept small enough to fade out inside the object's own box: wider, it was cut in a straight line. */
  const size = box.getSize(new THREE.Vector3()), r = Math.min(1.75, Math.max(size.x, size.z) * .5 + .25);
  if (!floorTexture){
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.4)'); gr.addColorStop(.75, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    floorTexture = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r), new THREE.MeshBasicMaterial({ map: floorTexture, color: dark ? C(color || '#88AAFF') : C('#0A1020'), transparent: true, opacity: dark ? .2 : .16, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = box.min.y - .05; m.renderOrder = -1;
  b.outer.add(m);
}
function instance(key, kind, color, look, dark, parts){
  const def = OBJECT_BY_ID[kind]; if (!def || !renderer) return null;
  const light = !look && dark === false;
  /* parts (Phase 4b): settings for the object's parts, passed to its builder; part of the key. */
  const sig = kind + '|' + (color || '') + '|' + (look ? look.id : '') + (light ? '|light' : '') + (parts ? '|' + JSON.stringify(parts) : '');
  let it = objCache[key];
  if (it && it.sig === sig) return it;
  const b = look ? lookBuild(def, look, color, renderer, parts) : def.build(light ? Object.assign({}, palette(color), { dark: false }) : palette(color), parts);
  addFloor(b, look ? look.dark !== false : dark !== false, color);
  renderer.compile(b.scene, objCam);
  /* The object's own first angle, kept for "spin off" (view settings). */
  b.rot0 = b.g.rotation.clone();
  it = objCache[key] = { key: key, sig: sig, def: def, b: b, t0: 0, restAt: 0, plays: 3, speed: 1, view: null, getRect: null };
  return it;
}
/* View settings (Phase 4a, objects.js objectView): where the object stops (rest, a fraction of
   its loop), turn and tilt, zoom, and spin off. Applied on top of the object as it was built, so
   no builder changes; with no settings (view null) everything is exactly as before. */
/* A stop pose of 0 would give an end time of 0, which the playback rule reads as "no end", so it
   is kept just above 0. */
function restOf(def, view){ return view && view.rest != null ? Math.max(.002, view.rest) : def.rest; }
function applyView(b, view, a){
  if (view && !view.spin && b.rot0) b.g.rotation.copy(b.rot0);
  b.outer.scale.setScalar(.95 * Math.min(1, a) * (view ? view.zoom : 1));
  if (view) b.outer.rotation.set(view.pitch * Math.PI / 180, view.yaw * Math.PI / 180, 0);
  else b.outer.rotation.set(0, 0, 0);
}
function viewSig(view){ return view ? [view.yaw, view.pitch, view.zoom, view.rest, view.spin ? 1 : 0].join(',') : ''; }
function arm(it, now){
  it.t0 = now;
  const still = it.plays === 0 || RM;
  if (it.forever && !still){
    /* Endless (presenting): no end, never rests. Armed while paused, it shows its rest pose. */
    it.b.end = 0; it.restAt = Infinity;
    if (paused) it.t0 = now - (restOf(it.def, it.view) * it.def.loop / (it.speed * SPEED)) * 1000;
    return;
  }
  it.b.end = restTime(it.def.loop, restOf(it.def, it.view), still ? 1 : it.plays);
  /* An early stop pose (set in the view settings) plays one more loop, so it still eases in. */
  if (!still && it.b.end < 2 * SETTLE) it.b.end += it.def.loop;
  it.restAt = still ? now : now + ((it.b.end + SETTLE) / (it.speed * SPEED)) * 1000 + 120;
}
/* Label anchors (0.7.0): where each of an object's anchors is, as fractions of its box (x right,
   y down), with the side its label sits on. Called right after the object is drawn, so the
   matrices are fresh. null for an anchor that is hidden just now (a bar still down). */
const aV = new THREE.Vector3(), aC = new THREE.Vector3(), aE = new THREE.Vector3(), aS = new THREE.Vector3();
function anchorPoints(b){
  if (!b.anchors) return null;
  return b.anchors.map(function(a){
    if (a.show && !a.show()) return null;
    let best = null;
    (a.pts || [a.p || [0, 0, 0]]).forEach(function(q){
      aV.set(q[0], q[1], q[2]); a.o.localToWorld(aV); aV.project(objCam);
      const x = (aV.x + 1) / 2, y = (1 - aV.y) / 2;
      if (!best || x > best.x) best = { x: x, y: y };
    });
    /* edge: { c, r }: the label belongs at the outline of a round part (center c, radius r), in the
       direction of the anchor, because a label over the 3D drawing would be hidden under it. */
    if (a.edge){
      const asp = objCam.aspect, s = a.edge.c.getWorldScale(aS).x;
      a.edge.c.getWorldPosition(aC); aE.copy(aC); aE.x += a.edge.r * s; aC.project(objCam); aE.project(objCam);
      const cx = (aC.x + 1) / 2, cy = (1 - aC.y) / 2, rad = Math.abs((aE.x + 1) / 2 - cx) * asp * 1.05;
      let dx = (best.x - cx) * asp, dy = best.y - cy; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      best = { x: cx + dx * rad / asp, y: cy + dy * rad };
      best.side = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'bottom' : 'top');
      return best;
    }
    let side = a.side;
    if (side === 'out'){ const dx = best.x - .5, dy = best.y - .5; side = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'bottom' : 'top'); }
    best.side = side; if (a.align) best.align = a.align;
    return best;
  });
}
/* The lines into the object (scenes/leads.js) show only for the labels that are written. */
function showLeads(b, labels){ if (b.leads) b.leads.forEach(function(g, i){ if (g) g.visible = !!(labels && labels[i]); }); }
export function showObjects(list){
  if (!renderer) return;
  const now = clockNow();
  clearFloats();
  objs = list.map(function(o){
    const it = instance(o.key, o.kind, o.color, o.look, o.dark, o.parts || null); if (!it) return null;
    it.getRect = o.getRect; it.plays = o.plays == null ? 3 : o.plays; it.speed = o.speed || 1; it.forever = !!o.forever; it.view = o.view || null; it.onAnchors = o.onAnchors || null; it.labels = o.labels || null; it.onFrame = o.onFrame || null; it.own = o.own || null;
    arm(it, now); return it;
  }).filter(Boolean);
  dirty = true;
}
export function hideObjects(){
  clearFloats();
  if (!objs.length) return;
  objs = []; dirty = true;
  if (renderer){ renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.clear(); }
}
export function replayObjects(){ const now = clockNow(); objs.forEach(function(it){ arm(it, now); }); dirty = true; }
export function objectsMoving(){ const now = clockNow(); return objs.some(function(o){ return now < o.restAt; }); }
/* Front and back (27 Dec 2026): the shared canvas lies above the whole slide, so an object with
   something in front of it (o.own, a canvas inside its box: deck.js, coveredObjects) is drawn first,
   copied there and wiped off the shared canvas. The others are drawn one over the other, in the
   slide's order: only the depth is cleared between them, never what is already drawn. */
function drawObjects(now){
  renderer.setScissorTest(true); renderer.autoClear = false;
  objs.filter(function(it){ return it.own; }).concat(objs.filter(function(it){ return !it.own; })).forEach(function(it){
    const r = it.getRect && it.getRect();
    if (!r || r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) return;
    const lt = (now - it.t0) / 1000 * it.speed * SPEED, a = r.width / r.height;
    /* Endless objects loop on their own length; the others play their count and rest. */
    if (it.forever && !(it.plays === 0 || RM)){ it.b.live = 1; it.b.update(lt % it.def.loop); }
    else it.b.update(objectTime(it.b, lt, it.plays === 0 || RM));
    applyView(it.b, it.view, a);
    showLeads(it.b, it.labels);
    const y = H - r.bottom;
    renderer.setScissor(r.left, y, r.width, r.height); renderer.setViewport(r.left, y, r.width, r.height);
    objCam.aspect = a; objCam.updateProjectionMatrix();
    renderer.toneMappingExposure = it.b.exposure || EXPOSURE;
    renderer.clear(!!it.own, true, true);
    renderer.render(it.b.scene, objCam);
    if (it.own) copyOwn(it.own, r);
    if (it.onAnchors && it.b.anchors) it.onAnchors(anchorPoints(it.b));
    if (it.onFrame) it.onFrame(function(tag){ return tag.m ? projectTag(it.b, tag) : null; });
  });
  renderer.toneMappingExposure = EXPOSURE; renderer.autoClear = true;
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
}
function copyOwn(c, r){
  const k = canvas.width / W, w = Math.max(1, Math.round(r.width * k)), h = Math.max(1, Math.round(r.height * k)), x = c.getContext('2d');
  if (c.width !== w || c.height !== h){ c.width = w; c.height = h; } else x.clearRect(0, 0, w, h);
  x.drawImage(canvas, r.left * k, r.top * k, r.width * k, r.height * k, 0, 0, w, h);
  renderer.clear();
}
/* A still picture of an object at its rest pose (PNG data URL), for the editor canvas and the
   slide strip. Cached per kind, color, size and view settings. */
let stillCount = 0;
const stillAnch = {};
/* The anchors of the still picture objectStill made last for these settings (its rest pose). */
export function objectStillAnchors(kind, color, w, h, look, dark, view, parts, labels){
  objectStill(kind, color, w, h, look, dark, view, parts, labels);
  return stillAnch[stillKey(kind, color, w, h, look, dark, view, parts, labels)] || null;
}
function stillKey(kind, color, w, h, look, dark, view, parts, labels){
  w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h));
  return kind + '|' + (color || '') + '|' + (look ? look.id : '') + (!look && dark === false ? '|light' : '') + '|' + w + 'x' + h + '|' + viewSig(view) + '|' + (parts ? JSON.stringify(parts) : '') + (labels ? '|L' + labels.map(function(t){ return t ? 1 : 0; }).join('') : '');
}
/* Whether that picture is already made (the 3D panel shows it at once, and draws the others one by one). */
export function hasStill(kind, color, w, h){ return !!stills[stillKey(kind, color, w, h)]; }
export function objectStill(kind, color, w, h, look, dark, view, parts, labels){
  if (!renderer || !OBJECT_BY_ID[kind]) return '';
  w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h));
  const lk = (look ? look.id : '') + (!look && dark === false ? '|light' : ''), ps = parts ? JSON.stringify(parts) : '', k = stillKey(kind, color, w, h, look, dark, view, parts, labels);
  if (stills[k]) return stills[k];
  /* Moving a view slider makes a new picture per step: keep the cache from growing without end. */
  if (++stillCount > 400){ Object.keys(stills).forEach(function(x){ delete stills[x]; }); Object.keys(stillAnch).forEach(function(x){ delete stillAnch[x]; }); stillCount = 1; }
  const it = instance('still:' + kind + '|' + (color || '') + '|' + lk + '|' + ps, kind, color, look, dark, parts || null);
  it.plays = 3; it.b.end = restTime(it.def.loop, restOf(it.def, view), 3);
  renderer.setScissorTest(false);
  renderer.setSize(w, h, false); renderer.setViewport(0, 0, w, h);
  objCam.aspect = w / h; objCam.updateProjectionMatrix();
  it.b.update(objectTime(it.b, 0, true));
  applyView(it.b, view, w / h);
  showLeads(it.b, labels);
  renderer.toneMappingExposure = it.b.exposure || EXPOSURE;
  renderer.render(it.b.scene, objCam);
  renderer.toneMappingExposure = EXPOSURE;
  let url = ''; try { url = canvas.toDataURL('image/png'); } catch(e) {}
  if (url && it.b.anchors) stillAnch[k] = anchorPoints(it.b);
  layout();
  stills[k] = url;
  return url;
}
/* ---- Your own labels (tags.js): points kept on the 3D model ---- */
/* A label's point is kept in the group that holds the part it was dropped on (n: the child numbers
   from the main group down), so it follows a part that turns on its own. null if that group is gone. */
function projectTag(b, tag){
  let o = b.g;
  (tag.n || []).forEach(function(i){ o = o && o.children[i]; });
  if (!o) return null;
  aV.set(tag.m[0], tag.m[1], tag.m[2]); o.localToWorld(aV); aV.project(objCam);
  return [(aV.x + 1) / 2, (1 - aV.y) / 2];
}
/* The object in the pose and camera of its still picture, without drawing it. q: the same
   settings as objectStill { kind, color, w, h, look, dark, view, parts }. */
function posed(q){
  if (!renderer || !OBJECT_BY_ID[q.kind]) return null;
  const lk = (q.look ? q.look.id : '') + (!q.look && q.dark === false ? '|light' : ''), ps = q.parts ? JSON.stringify(q.parts) : '';
  const it = instance('still:' + q.kind + '|' + (q.color || '') + '|' + lk + '|' + ps, q.kind, q.color, q.look, q.dark, q.parts || null);
  it.plays = 3; it.b.end = restTime(it.def.loop, restOf(it.def, q.view), 3);
  objCam.aspect = q.w / q.h; objCam.updateProjectionMatrix(); objCam.updateMatrixWorld();
  it.b.update(objectTime(it.b, 0, true));
  applyView(it.b, q.view, q.w / q.h);
  it.b.scene.updateMatrixWorld(true);
  return it;
}
export function objectProject(q, tags){
  const it = posed(q);
  return tags.map(function(t){ return it && t.m ? projectTag(it.b, t) : null; });
}
const ray = new THREE.Raycaster();
/* The point of the model under (u, v) of its still picture, or null off the model. */
export function objectPick(q, u, v){
  const it = posed(q); if (!it) return null;
  ray.setFromCamera({ x: u * 2 - 1, y: 1 - v * 2 }, objCam);
  const hit = ray.intersectObject(it.b.g, true).find(function(h){
    if (!h.object.isMesh) return false;
    for (let o = h.object; o; o = o.parent) if (!o.visible) return false;
    return true;
  });
  if (!hit) return null;
  const group = hit.object === it.b.g ? it.b.g : hit.object.parent, n = [];
  for (let o = group; o && o !== it.b.g; o = o.parent) n.unshift(o.parent.children.indexOf(o));
  const p = group.worldToLocal(hit.point.clone());
  return { m: [p.x, p.y, p.z].map(function(v){ return Math.round(v * 1000) / 1000; }), n: n };
}
export function setScene(key, instant, atRest){
  if (!renderer || !built[key]) return;
  if (key === curKey && !instant) return;
  clearTimeout(swapTimer);
  const go = function(){
    curKey = key; const b = built[key];
    introT = clockNow() - (atRest && b.end ? ((b.end + SETTLE) / SPEED + 1) * 1000 : 0);
    dirty = true; canvas.style.opacity = 1;
  };
  if (instant){ go(); return; }
  canvas.style.opacity = 0;
  swapTimer = setTimeout(go, 300);
}
/* Deck time: plays normally, then decelerates smoothly to the rest pose at b.end */
function sceneTime(b, lt, inDeck){
  /* Endless: the scene keeps moving (as on the hub). Reduced motion shows the rest pose. */
  if (inDeck && RM && b.end){ b.live = 0; return b.end; }
  b.live = 1; return lt;
}
export function replay(){
  if (view.mode !== 'deck' || !renderer) return;
  if (objs.length) replayObjects();
  introT = clockNow(); dirty = true;
}
export function snapshot(key){
  const b = built[key];
  renderer.setSize(960, 600, false); camera.aspect = 1.6; camera.clearViewOffset(); camera.updateProjectionMatrix();
  b.update(2.4); b.outer.scale.setScalar(1.05); b.outer.rotation.set(0, 0, 0);
  renderer.render(b.scene, camera);
  let url = ''; try { url = canvas.toDataURL('image/png'); } catch(e) {}
  layout(); return url;
}

export function resetParallax(){ mxS = myS = 0; }
export function sceneKeys(){ return Object.keys(BUILDERS); }
export function startLoop(){ if (renderer) requestAnimationFrame(frame); }
/* Loading: renderer, studio lighting, every scene, shader compiles, then the hub thumbnails. */
export async function prepare3D(step, tick){
  try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = EXPOSURE;
      renderer.setClearColor(0x000000, 0);
      camera = new THREE.PerspectiveCamera(35, W / H, .1, 100); camera.position.set(0, 0, 9);
      makeMaterials();
  } catch(e) { renderer = null; }
  step('Building studio lighting'); await tick();
  if (renderer){ try { buildEnv(renderer); } catch(e) {} }
  const keys = sceneKeys();
  for (const k of keys){
    step('Building 3D scene: ' + k);
    if (renderer){ built[k] = BUILDERS[k](); const pb = PLAYBACK[k]; if (pb) built[k].end = ((PLAYS - 1) + pb[1]) * pb[0]; }
    await tick();
  }
  layout();
  for (const k of keys){
    step('Compiling shaders: ' + k);
    if (renderer){ const b = built[k]; renderer.compile(b.scene, camera); b.update(1); renderer.render(b.scene, camera); }
    await tick();
  }
  step('Preparing slides');
  if (renderer) DECKS.forEach(function(d){ thumbs[d.id] = snapshot(d.slides[0].scene); });
}
/* After loading: show the scene for wherever the app opened (the hub, or a slide from the link). */
export function initialScene(){
  if (!renderer) return;
  setScene(curKey === 'hub' && view.mode === 'hub' ? 'hub' : curKey, true);
  if (view.mode === 'deck' && view.cur) setScene(view.cur.slides[view.idx].scene, true);
}
