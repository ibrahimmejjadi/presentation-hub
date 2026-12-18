/* Motion effects (Phase 2): entrance animations, looping motion, text effects and slide
   transitions, all made with the Web Animations API, so they need no extra library and stay
   offline. Colors come from the theme's CSS variables (--accent, --ice, --fg, --surface), so every
   effect follows the deck theme.

   Each list entry has an id (what a slide would store), a name and a one-line description.
     playEntrance(el, id, opt)       an element appears
     startLoop(el, id, opt)          an element keeps moving; returns { stop() }
     playText(el, id, opt)           a text appears letter by letter, word by word...; resetText(el)
     playTransition(a, b, id, opt)   slide a changes into slide b (both stacked in one box)
   opt: { delay (ms), dur (ms), rate (speed, 1 = normal) }.
   Fine-tuning (Phase 4c): playEntrance also takes ease (an EASES id), dist (1 = as made) and dir
   (left / right / up / down: where it comes from); startLoop takes size (1 = as made). An item's
   whole motion plays with playItem(el, anim, base). */

const EASE = 'cubic-bezier(.2,.8,.2,1)', BACK = 'cubic-bezier(.34,1.56,.64,1)', SOFT = 'cubic-bezier(.45,0,.55,1)';
export const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- entrance animations ---------- */
export const ENTRANCES = [
  { id: 'fade', name: 'Fade', about: 'Simply fades in.', dur: 700, kf: [{ opacity: 0 }, { opacity: 1 }] },
  { id: 'rise', name: 'Rise', about: 'Moves up into place while fading in.', kf: [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }] },
  { id: 'drop', name: 'Drop', about: 'Comes down from above.', kf: [{ opacity: 0, transform: 'translateY(-48px)' }, { opacity: 1, transform: 'none' }] },
  { id: 'slide', name: 'Slide in', about: 'Slides in from the left.', kf: [{ opacity: 0, transform: 'translateX(-64px)' }, { opacity: 1, transform: 'none' }] },
  { id: 'pop', name: 'Pop', about: 'Grows with a small bounce.', dur: 650, ease: BACK, kf: [{ opacity: 0, transform: 'scale(.55)' }, { opacity: 1, transform: 'scale(1)' }] },
  { id: 'zoom', name: 'Zoom out', about: 'Starts big and settles into place.', kf: [{ opacity: 0, transform: 'scale(1.35)' }, { opacity: 1, transform: 'scale(1)' }] },
  { id: 'blur', name: 'Blur in', about: 'Comes into focus from a soft blur.', dur: 900, kf: [{ opacity: 0, filter: 'blur(18px)', transform: 'scale(1.04)' }, { opacity: 1, filter: 'blur(0px)', transform: 'scale(1)' }] },
  { id: 'focus', name: 'Focus rise', about: 'Rises and comes into focus together.', dur: 900, kf: [{ opacity: 0, filter: 'blur(10px)', transform: 'translateY(28px)' }, { opacity: 1, filter: 'blur(0px)', transform: 'none' }] },
  { id: 'stretch', name: 'Stretch', about: 'Stretches open from the left edge.', dur: 700, ease: BACK, origin: 'left center', kf: [{ opacity: 0, transform: 'scaleX(.15)' }, { opacity: 1, transform: 'scaleX(1)' }] },
  { id: 'wipe', name: 'Wipe', about: 'Revealed from left to right.', dur: 800, kf: [{ clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }] },
  { id: 'wipe-up', name: 'Wipe up', about: 'Revealed from the bottom up.', dur: 800, kf: [{ clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }] },
  { id: 'iris', name: 'Iris', about: 'Opens as a growing circle.', dur: 900, kf: [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }] },
  { id: 'flip', name: 'Flip up', about: 'Flips up from lying flat.', dur: 800, origin: 'center bottom', kf: [{ opacity: 0, transform: 'perspective(900px) rotateX(-75deg)' }, { opacity: 1, transform: 'perspective(900px) rotateX(0deg)' }] },
  { id: 'swing', name: 'Swing in', about: 'Swings in like a door.', dur: 850, origin: 'left center', kf: [{ opacity: 0, transform: 'perspective(900px) rotateY(65deg)' }, { opacity: 1, transform: 'perspective(900px) rotateY(0deg)' }] },
  { id: 'spin', name: 'Spin in', about: 'Turns while it grows.', dur: 900, ease: BACK, kf: [{ opacity: 0, transform: 'rotate(-120deg) scale(.4)' }, { opacity: 1, transform: 'rotate(0deg) scale(1)' }] },
  /* second batch */
  { id: 'slide-right', name: 'Slide from right', about: 'Slides in from the right.', kf: [{ opacity: 0, transform: 'translateX(64px)' }, { opacity: 1, transform: 'none' }] },
  { id: 'bloom', name: 'Bloom', about: 'Opens out of a bright, soft glow.', dur: 1000, kf: [{ opacity: 0, transform: 'scale(.82)', filter: 'blur(10px) brightness(1.6)' }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0px) brightness(1)' }] },
  { id: 'elastic', name: 'Elastic', about: 'Springs in and wobbles to a stop.', dur: 1100, ease: 'ease-out', kf: [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.15)', offset: .45 }, { transform: 'scale(.94)', offset: .65 }, { transform: 'scale(1.03)', offset: .82 }, { opacity: 1, transform: 'scale(1)' }] },
  { id: 'skew', name: 'Skew in', about: 'Leans in with speed, then straightens.', kf: [{ opacity: 0, transform: 'translateX(-60px) skewX(20deg)' }, { opacity: 1, transform: 'translateX(0px) skewX(0deg)' }] },
  { id: 'roll', name: 'Roll in', about: 'Rolls in from the left.', dur: 900, kf: [{ opacity: 0, transform: 'translateX(-120px) rotate(-120deg)' }, { opacity: 1, transform: 'translateX(0px) rotate(0deg)' }] },
  { id: 'fold', name: 'Fold down', about: 'Unfolds downward from its top edge.', dur: 850, origin: 'center top', kf: [{ opacity: 0, transform: 'perspective(900px) rotateX(90deg)' }, { opacity: 1, transform: 'perspective(900px) rotateX(0deg)' }] },
  { id: 'curtain', name: 'Curtain', about: 'Opens from the middle to both sides.', dur: 850, kf: [{ clipPath: 'inset(0% 50% 0% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }] },
  { id: 'shutter', name: 'Shutter', about: 'Opens from the middle, up and down.', dur: 850, kf: [{ clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }] },
  { id: 'corner', name: 'Corner reveal', about: 'Grows out of the top-left corner.', dur: 950, kf: [{ clipPath: 'circle(0% at 0% 0%)' }, { clipPath: 'circle(150% at 0% 0%)' }] },
  { id: 'tilt-in', name: 'Tilt in', about: 'Rises while tilting up to face you.', dur: 900, kf: [{ opacity: 0, transform: 'perspective(900px) rotateX(35deg) translateY(40px) scale(.95)' }, { opacity: 1, transform: 'perspective(900px) rotateX(0deg) translateY(0px) scale(1)' }] },
  { id: 'glitch', name: 'Glitch', about: 'Jumps in with a short digital glitch.', dur: 700, ease: 'linear', kf: [{ opacity: 0, transform: 'translate(0px,0px)' }, { opacity: 1, transform: 'translate(-6px,2px)', offset: .1 }, { opacity: .3, transform: 'translate(5px,-2px)', offset: .2 },
    { opacity: 1, transform: 'translate(-3px,0px)', offset: .3 }, { opacity: .6, transform: 'translate(2px,1px)', offset: .45 }, { opacity: 1, transform: 'translate(0px,0px)', offset: .6 }, { opacity: 1, transform: 'translate(0px,0px)' }] },
  { id: 'flicker', name: 'Flicker on', about: 'Flickers on like a light.', dur: 900, ease: 'linear', kf: [{ opacity: 0 }, { opacity: .7, offset: .1 }, { opacity: .1, offset: .2 }, { opacity: .9, offset: .3 }, { opacity: .2, offset: .42 }, { opacity: 1, offset: .6 }, { opacity: 1 }] },
  { id: 'twist', name: 'Twist', about: 'Turns all the way around to face you.', dur: 1000, kf: [{ opacity: 0, transform: 'perspective(900px) rotateY(-180deg)' }, { opacity: 1, transform: 'perspective(900px) rotateY(0deg)' }] },
  { id: 'swoop', name: 'Swoop', about: 'Swoops up in a soft curve.', dur: 900, kf: [{ opacity: 0, transform: 'translate(-70px,50px) rotate(-10deg)' }, { opacity: 1, transform: 'translate(0px,0px) rotate(0deg)' }] },
  { id: 'grow-up', name: 'Grow up', about: 'Grows upward from the bottom, like a bar in a chart.', dur: 800, ease: BACK, origin: 'center bottom', kf: [{ opacity: 0, transform: 'scaleY(0)' }, { opacity: 1, transform: 'scaleY(1)' }] }
];
function find(list, id){ for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
/* Every animation is tagged with its kind (m-in, m-text, m-loop, m-tr), so one kind never cancels
   another: a text box can have an entrance and a text effect at once, and a transition ending
   leaves the new slide's own motion running. */
function cancelTag(el, tag, subtree){ el.getAnimations(subtree ? { subtree: true } : undefined).forEach(function(a){ if (a.id === tag) a.cancel(); }); }
function tag(list, t){ (list || []).forEach(function(a){ if (a) a.id = t; }); return list; }
function rateOf(o){ return o && o.rate ? o.rate : 1; }

/* base: a transform the element already has (a rotated item keeps its rotation while it moves).
   The transform origin goes into the keyframes, not the element's style, so nothing stays behind. */
/* base: the item's own turn, before the motion (a string), or { after } for an item of a moving
   group (groupPivot): its own turn goes after the motion, so the motion turns it around the group. */
function withBase(kf, base, origin){
  if (!base && !origin) return kf;
  return kf.map(function(k){
    const c = Object.assign({}, k);
    if (base && typeof base === 'object'){ if (c.transform != null) c.transform = (c.transform === 'none' ? '' : c.transform + ' ') + base.after; }
    else if (base && c.transform != null) c.transform = base + (c.transform === 'none' ? '' : ' ' + c.transform);
    if (origin) c.transformOrigin = origin;
    return c;
  });
}
/* ---------- fine-tuning (Phase 4c) ----------
   Easing choices for entrances. '' keeps the effect's own. */
export const EASES = [
  { id: '', name: 'Its own', about: 'The easing the effect was made with.' },
  { id: 'smooth', name: 'Smooth', about: 'Starts fast, settles softly.', v: EASE },
  { id: 'gentle', name: 'Gentle', about: 'Slow start, slow end.', v: SOFT },
  { id: 'bouncy', name: 'Bouncy', about: 'Goes a little too far, then comes back.', v: BACK },
  { id: 'snappy', name: 'Snappy', about: 'A quick, firm move.', v: 'cubic-bezier(.8,0,.2,1)' },
  { id: 'steady', name: 'Steady', about: 'The same speed all the way.', v: 'linear' }
];
export const DIRS = [
  { id: '', name: 'Its own' }, { id: 'left', name: 'From left' }, { id: 'right', name: 'From right' }, { id: 'up', name: 'From above' }, { id: 'down', name: 'From below' }
];
const TR_RE = /translate([XY]?)\(\s*(-?[\d.]+)px\s*(?:,\s*(-?[\d.]+)px\s*)?\)/g;
function moves(kf){ return kf.some(function(k){ return typeof k.transform === 'string' && /translate[XY]?\(\s*-?[\d.]+px/.test(k.transform); }); }
/* Entrances that travel (a distance to change), and those with a clear direction. */
export function entranceMoves(id){ const e = find(ENTRANCES, id); return !!(e && moves(e.kf)); }
export function entranceTurns(id){ return entranceMoves(id) && id !== 'glitch'; }
/* Loops whose movement can be made bigger or smaller. */
const SIZE_LOOPS = ['pulse', 'breathe', 'float', 'sway', 'bounce', 'orbit', 'glow', 'jelly', 'heartbeat', 'tilt', 'wiggle', 'shake', 'nod', 'drift', 'pendulum'];
export function loopSizes(id){ return SIZE_LOOPS.indexOf(id) >= 0; }
const r2 = function(n){ return Math.round(n * 100) / 100; };
/* Distance and direction: every translate in px is scaled by dist, and with a direction its
   length is turned to come from that side. */
function tuneMove(kf, dist, dir){
  if ((!dist || dist === 1) && !dir) return kf;
  return kf.map(function(k){
    if (typeof k.transform !== 'string' || k.transform === 'none') return k;
    let first = true;
    const t = k.transform.replace(TR_RE, function(m, ax, a, b){
      let x = ax === 'Y' ? 0 : +a, y = ax === 'Y' ? +a : (ax === 'X' ? 0 : +(b || 0));
      x *= dist || 1; y *= dist || 1;
      if (dir){ const len = Math.hypot(x, y); x = dir === 'left' ? -len : (dir === 'right' ? len : 0); y = dir === 'up' ? -len : (dir === 'down' ? len : 0); }
      if (!first) return '';
      first = false;
      return 'translate(' + r2(x) + 'px,' + r2(y) + 'px)';
    });
    return Object.assign({}, k, { transform: t.replace(/\s+/g, ' ').trim() || 'none' });
  });
}
/* Loop size: moves (px), growth (scale), small turns (under 180 degrees) and fading are scaled. */
function tuneSize(kf, k){
  if (!k || k === 1) return kf;
  return kf.map(function(f){
    const o = Object.assign({}, f);
    if (typeof o.transform === 'string'){
      /* perspective(...) is a depth, not a move, so it is kept as it is. */
      o.transform = o.transform.replace(/(perspective\([^)]*\))|(-?[\d.]+)px/g, function(m, persp, n){ return persp ? persp : r2(+n * k) + 'px'; })
        .replace(/scale([XY]?)\(([^)]*)\)/g, function(m, ax, args){ return 'scale' + ax + '(' + args.split(',').map(function(v){ return r2(1 + (parseFloat(v) - 1) * k); }).join(',') + ')'; })
        .replace(/(rotate[XYZ]?)\((-?[\d.]+)deg\)/g, function(m, fn, n){ return Math.abs(+n) >= 180 ? m : fn + '(' + r2(+n * k) + 'deg)'; });
    }
    if (typeof o.filter === 'string') o.filter = o.filter.replace(/(-?[\d.]+)px/g, function(m, n){ return r2(+n * k) + 'px'; });
    if (typeof o.opacity === 'number') o.opacity = Math.max(0, Math.min(1, r2(1 - (1 - o.opacity) * k)));
    return o;
  });
}
const easeOf = function(id){ const e = find(EASES, id || ''); return e && e.v; };
export function playEntrance(el, id, o){
  const e = find(ENTRANCES, id); if (!e) return null;
  o = o || {}; cancelTag(el, 'm-in', false);
  const kf = tuneMove(e.kf, o.dist, entranceTurns(id) ? o.dir : '');
  const a = el.animate(withBase(kf, o.base, e.origin), { duration: o.dur || e.dur || 750, delay: o.delay || 0, easing: easeOf(o.ease) || e.ease || EASE, fill: 'both' });
  a.id = 'm-in'; a.playbackRate = rateOf(o);
  /* At its end the element looks exactly as it did before, so the animation is removed. */
  a.finished.then(function(){ a.cancel(); }, function(){});
  return a;
}

/* ---------- looping motion ---------- */
const accentOf = function(el){ return (getComputedStyle(el).getPropertyValue('--accent') || '').trim() || '#88AAFF'; };
export const LOOPS = [
  { id: 'spin', name: 'Spin', about: 'Turns slowly and forever.', dur: 8000, ease: 'linear', kf: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }] },
  { id: 'pulse', name: 'Pulse', about: 'Grows and shrinks a little.', dur: 2200, ease: SOFT, kf: [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }] },
  { id: 'breathe', name: 'Breathe', about: 'Fades softly in and out.', dur: 3000, ease: SOFT, kf: [{ opacity: 1 }, { opacity: .45 }, { opacity: 1 }] },
  { id: 'float', name: 'Float', about: 'Floats gently up and down.', dur: 3600, ease: SOFT, kf: [{ transform: 'translateY(0px)' }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0px)' }] },
  { id: 'sway', name: 'Sway', about: 'Tilts left and right.', dur: 3200, ease: SOFT, kf: [{ transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(-5deg)' }] },
  { id: 'bounce', name: 'Bounce', about: 'Jumps and lands.', dur: 1400, ease: 'linear', kf: [
    { transform: 'translateY(0px)', easing: 'cubic-bezier(.2,.6,.4,1)' }, { transform: 'translateY(-22px)', offset: .4, easing: 'cubic-bezier(.6,0,.8,.4)' },
    { transform: 'translateY(0px)', offset: .8 }, { transform: 'translateY(0px)' }] },
  { id: 'orbit', name: 'Orbit', about: 'Circles around its place.', dur: 6000, ease: 'linear', kf: [{ transform: 'rotate(0deg) translateX(14px) rotate(0deg)' }, { transform: 'rotate(360deg) translateX(14px) rotate(-360deg)' }] },
  { id: 'glow', name: 'Glow', about: 'A soft light in the accent color comes and goes.', dur: 2400, ease: SOFT, kf: function(el){ const c = accentOf(el);
    return [{ filter: 'drop-shadow(0 0 0px ' + c + ')' }, { filter: 'drop-shadow(0 0 22px ' + c + ')' }, { filter: 'drop-shadow(0 0 0px ' + c + ')' }]; } },
  { id: 'jelly', name: 'Jelly', about: 'Squashes and stretches like jelly.', dur: 1600, ease: SOFT, kf: [{ transform: 'scale(1,1)' }, { transform: 'scale(1.1,.9)', offset: .3 }, { transform: 'scale(.95,1.05)', offset: .5 }, { transform: 'scale(1.03,.97)', offset: .7 }, { transform: 'scale(1,1)' }] },
  { id: 'heartbeat', name: 'Heartbeat', about: 'Two quick beats, then a pause.', dur: 1800, ease: 'ease-in-out', kf: [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: .14 }, { transform: 'scale(1)', offset: .28 }, { transform: 'scale(1.12)', offset: .42 }, { transform: 'scale(1)', offset: .7 }, { transform: 'scale(1)' }] },
  { id: 'tilt', name: '3D tilt', about: 'Turns slowly in depth.', dur: 4400, ease: SOFT, kf: [{ transform: 'perspective(800px) rotateY(-14deg) rotateX(4deg)' }, { transform: 'perspective(800px) rotateY(14deg) rotateX(-4deg)' }, { transform: 'perspective(800px) rotateY(-14deg) rotateX(4deg)' }] },
  { id: 'arcs', name: 'Looping arcs', about: 'Two rings of arcs that chase each other around.', special: true },
  { id: 'ripple', name: 'Ripple', about: 'Rings spread out like water.', special: true },
  { id: 'shimmer', name: 'Shimmer', about: 'A band of light passes across.', special: true },
  { id: 'flow', name: 'Color flow', about: 'The theme colors flow slowly across the shape.', special: true },
  /* second batch */
  { id: 'wiggle', name: 'Wiggle', about: 'A quick little wiggle, then a pause.', dur: 2400, ease: 'ease-in-out', kf: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-8deg)', offset: .05 }, { transform: 'rotate(8deg)', offset: .1 }, { transform: 'rotate(-6deg)', offset: .15 }, { transform: 'rotate(6deg)', offset: .2 }, { transform: 'rotate(0deg)', offset: .25 }, { transform: 'rotate(0deg)' }] },
  { id: 'shake', name: 'Shake', about: 'Shakes left and right to catch the eye, then rests.', dur: 2600, ease: 'ease-in-out', kf: [{ transform: 'translateX(0px)' }, { transform: 'translateX(-7px)', offset: .04 }, { transform: 'translateX(7px)', offset: .08 }, { transform: 'translateX(-5px)', offset: .12 }, { transform: 'translateX(5px)', offset: .16 }, { transform: 'translateX(0px)', offset: .2 }, { transform: 'translateX(0px)' }] },
  { id: 'blink', name: 'Blink', about: 'Switches on and off, like a cursor.', dur: 1100, ease: 'linear', kf: [{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0, offset: .51 }, { opacity: 0, offset: .99 }, { opacity: 1 }] },
  { id: 'nod', name: 'Nod', about: 'Tips forward and back, like a nod.', dur: 2600, ease: SOFT, kf: [{ transform: 'perspective(800px) rotateX(0deg)' }, { transform: 'perspective(800px) rotateX(22deg)' }, { transform: 'perspective(800px) rotateX(0deg)' }] },
  { id: 'drift', name: 'Drift', about: 'Wanders slowly around its place.', dur: 9000, ease: SOFT, kf: [{ transform: 'translate(0px,0px)' }, { transform: 'translate(10px,-8px)' }, { transform: 'translate(-6px,-13px)' }, { transform: 'translate(-11px,4px)' }, { transform: 'translate(0px,0px)' }] },
  { id: 'pendulum', name: 'Pendulum', about: 'Swings from its top edge like a pendulum.', dur: 2600, ease: SOFT, origin: 'center top', kf: [{ transform: 'rotate(-14deg)' }, { transform: 'rotate(14deg)' }, { transform: 'rotate(-14deg)' }] },
  { id: 'flip-loop', name: 'Flip around', about: 'Rests, then flips all the way around.', dur: 4200, ease: 'linear', kf: [{ transform: 'perspective(800px) rotateY(0deg)' }, { transform: 'perspective(800px) rotateY(0deg)', offset: .6, easing: 'cubic-bezier(.6,0,.3,1)' }, { transform: 'perspective(800px) rotateY(360deg)' }] },
  { id: 'tick', name: 'Tick', about: 'Turns in small steps, like a clock.', dur: 12000, ease: 'steps(12, end)', kf: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }] },
  { id: 'blob', name: 'Blob', about: 'The shape slowly melts and changes outline.', dur: 8000, ease: SOFT, kf: [{ borderRadius: '42% 58% 70% 30% / 45% 45% 55% 55%' }, { borderRadius: '70% 30% 46% 54% / 30% 39% 61% 70%' }, { borderRadius: '30% 70% 58% 42% / 55% 62% 38% 45%' }, { borderRadius: '42% 58% 70% 30% / 45% 45% 55% 55%' }] },
  { id: 'hover', name: 'Hover', about: 'Floats above its own shadow.', special: true },
  { id: 'dots', name: 'Typing dots', about: 'Three dots bounce, like an AI that is still typing.', special: true },
  { id: 'equalizer', name: 'Equalizer', about: 'Bars rise and fall like sound.', special: true },
  { id: 'radar', name: 'Radar', about: 'A beam sweeps around, like a scanner.', special: true },
  { id: 'scan', name: 'Scanline', about: 'A band of light scans down, like a screen reading code.', special: true },
  { id: 'ants', name: 'Marching ants', about: 'A dashed outline keeps moving around the item.', special: true }
];
const SVGNS = 'http://www.w3.org/2000/svg';
function specialLoop(el, id, rate, base){
  const anims = [], added = [], saved = el.getAttribute('style') || '';
  const go = function(target, kf, opt){ const a = target.animate(target === el ? withBase(kf, base) : kf, Object.assign({ iterations: Infinity }, opt)); a.id = 'm-loop'; a.playbackRate = rate; anims.push(a); return a; };
  if (id === 'arcs'){
    const svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('class', 'm-arcs');
    [[42, 'var(--t-accent, var(--accent))', 263.9, 1], [33, 'color-mix(in srgb, var(--t-accent, var(--accent)) 50%, var(--t-surface, var(--surface)))', 207.3, -1]].forEach(function(r){
      const c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('cx', 50); c.setAttribute('cy', 50); c.setAttribute('r', r[0]);
      c.setAttribute('fill', 'none'); c.setAttribute('stroke-width', 6); c.setAttribute('stroke-linecap', 'round');
      c.style.stroke = r[1]; c.style.transformOrigin = '50% 50%'; c.style.transformBox = 'fill-box';
      svg.appendChild(c);
      /* Two arcs on each ring, opposite each other, that grow and shrink but always stay visible. */
      const H = r[2] / 2, dash = function(k){ const seg = H * k; return seg + ' ' + (H - seg) + ' ' + seg + ' ' + (H - seg); };
      go(c, [{ strokeDasharray: dash(.22) }, { strokeDasharray: dash(.62) }, { strokeDasharray: dash(.22) }], { duration: 2600, easing: SOFT });
      go(c, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(' + (360 * r[3]) + 'deg)' }], { duration: r[3] > 0 ? 3200 : 4200, easing: 'linear' });
    });
    el.appendChild(svg); added.push(svg);
  } else if (id === 'ripple'){
    for (let i = 0; i < 3; i++){
      const r = document.createElement('span'); r.className = 'm-ring'; el.appendChild(r); added.push(r);
      go(r, [{ transform: 'scale(.35)', opacity: .75 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 2700, delay: i * 900, easing: 'cubic-bezier(.2,.6,.3,1)' });
    }
  } else if (id === 'shimmer'){
    const s = document.createElement('span'); s.className = 'm-shine'; el.appendChild(s); added.push(s);
    el.style.overflow = 'hidden';
    go(s, [{ transform: 'translateX(-130%) skewX(-18deg)' }, { transform: 'translateX(230%) skewX(-18deg)', offset: .55 }, { transform: 'translateX(230%) skewX(-18deg)' }], { duration: 2800, easing: SOFT });
  } else if (id === 'flow'){
    /* Theme colors only, and no plain surface color in the gradient: on a thin line it made one end vanish
       (coverage test, 8 Dec 2026). */
    el.style.backgroundImage = 'linear-gradient(120deg, var(--t-accent, var(--accent)), color-mix(in srgb, var(--t-accent, var(--accent)) 55%, var(--t-fg, var(--fg))), color-mix(in srgb, var(--t-accent, var(--accent)) 65%, var(--t-surface, var(--surface))), var(--t-accent, var(--accent)))';
    el.style.backgroundSize = '300% 300%';
    go(el, [{ backgroundPosition: '0% 50%' }, { backgroundPosition: '100% 50%' }, { backgroundPosition: '0% 50%' }], { duration: 7000, easing: SOFT });
  }
  else if (id === 'hover'){
    const sh = document.createElement('span'); sh.className = 'm-shadow'; el.appendChild(sh); added.push(sh);
    go(el, [{ transform: 'translateY(0px)' }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0px)' }], { duration: 3000, easing: SOFT });
    go(sh, [{ transform: 'translateY(0px) scale(1)', opacity: .55 }, { transform: 'translateY(14px) scale(.7)', opacity: .25 }, { transform: 'translateY(0px) scale(1)', opacity: .55 }], { duration: 3000, easing: SOFT });
  } else if (id === 'dots' || id === 'equalizer'){
    const box = document.createElement('span'); box.className = id === 'dots' ? 'm-dots' : 'm-eq'; el.appendChild(box); added.push(box);
    const n = id === 'dots' ? 3 : 5;
    for (let i = 0; i < n; i++){
      const d = document.createElement('span'); d.className = id === 'dots' ? 'm-dot' : 'm-bar'; box.appendChild(d);
      if (id === 'dots') go(d, [{ transform: 'translateY(0px)', opacity: .45 }, { transform: 'translateY(-10px)', opacity: 1, offset: .3 }, { transform: 'translateY(0px)', opacity: .45, offset: .6 }, { transform: 'translateY(0px)', opacity: .45 }], { duration: 1300, delay: i * 160, easing: SOFT });
      else go(d, [{ transform: 'scaleY(.25)' }, { transform: 'scaleY(1)' }, { transform: 'scaleY(.45)' }, { transform: 'scaleY(.8)' }, { transform: 'scaleY(.25)' }], { duration: 1100 + i * 230, delay: -i * 170, easing: SOFT });
    }
  } else if (id === 'radar'){
    const r = document.createElement('span'); r.className = 'm-radar'; el.appendChild(r); added.push(r);
    go(r, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 2600, easing: 'linear' });
  } else if (id === 'scan'){
    const s = document.createElement('span'); s.className = 'm-scan'; el.appendChild(s); added.push(s);
    el.style.overflow = 'hidden';
    go(s, [{ top: '-35%' }, { top: '100%' }], { duration: 2200, easing: 'cubic-bezier(.4,0,.6,1)' });
  } else if (id === 'ants'){
    const svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('class', 'm-ants');
    const r = document.createElementNS(SVGNS, 'rect');
    ['x', 'y'].forEach(function(k){ r.setAttribute(k, 1); }); r.setAttribute('width', '100%'); r.setAttribute('height', '100%'); r.setAttribute('transform', 'translate(-1 -1)');
    r.setAttribute('rx', 16); r.setAttribute('fill', 'none'); r.setAttribute('stroke-width', 2); r.style.stroke = 'var(--t-accent, var(--accent))'; r.style.strokeDasharray = '9 7';
    svg.appendChild(r); el.appendChild(svg); added.push(svg);
    go(r, [{ strokeDashoffset: '0' }, { strokeDashoffset: '-32' }], { duration: 900, easing: 'linear' });
  }
  return { anims: anims, stop: function(){ anims.forEach(function(a){ a.cancel(); }); added.forEach(function(n){ n.remove(); }); el.setAttribute('style', saved); } };
}
export function startLoop(el, id, o){
  const e = find(LOOPS, id); if (!e) return { anims: [], stop: function(){} };
  o = o || {};
  const rate = rateOf(o);
  if (e.special){
    /* Special loops add parts to the element, so a delay waits before adding them. */
    if (!o.delay) return specialLoop(el, id, rate, o.base);
    let h = null; const t = setTimeout(function(){ h = specialLoop(el, id, rate, o.base); }, o.delay / rate);
    return { anims: [], stop: function(){ clearTimeout(t); if (h) h.stop(); } };
  }
  const kf = typeof e.kf === 'function' ? e.kf(el) : e.kf;
  const a = el.animate(withBase(loopSizes(id) ? tuneSize(kf, o.size) : kf, o.base, e.origin), { duration: e.dur, easing: e.ease || SOFT, iterations: Infinity, delay: o.delay || 0 });
  a.id = 'm-loop'; a.playbackRate = rate;
  return { anims: [a], stop: function(){ a.cancel(); } };
}

/* An item's whole motion (presenting and the editor's Play), from its stored anim: the entrance,
   then the text effect (overlapping its end a little), then the loop. Returns { end, stop }: end is
   when the entrance is done (ms from now). */
/* Group motion (night of 9 to 10 Dec 2026; coverage test: a tiling of stars broke apart when it
   turned, each star around its own middle). Items grouped together turn, grow and swing around the
   middle of the whole group: each item's transform origin is moved there while its motion plays.
   Skipped for loops with an origin of their own
   (pendulum, swing...). Returns { base, back }: base for playItem, back() puts the item as it was. */
export function groupPivot(el, it, items){
  const none = { base: null, loopAt: null, back: function(){} };
  if (!it.group || !it.anim) return none;
  const e = it.anim.loop ? find(LOOPS, it.anim.loop) : null; if (e && e.origin) return none;
  const g = items.filter(function(x){ return x.group === it.group; });
  const x0 = Math.min.apply(null, g.map(function(x){ return x.x; })), y0 = Math.min.apply(null, g.map(function(x){ return x.y; }));
  const x1 = Math.max.apply(null, g.map(function(x){ return x.x + x.w; })), y1 = Math.max.apply(null, g.map(function(x){ return x.y + x.h; }));
  const ox = Math.round((x0 + x1) / 2 - it.x), oy = Math.round((y0 + y1) / 2 - it.y);
  const before = { o: el.style.transformOrigin, t: el.style.transform };
  el.style.transformOrigin = ox + 'px ' + oy + 'px';
  let base = null;
  /* A turned item: its own turn, around its own middle, is written relative to the group's middle
     (move to its middle, turn, move back) and kept after the motion. */
  if (it.rot){
    const cx = Math.round(it.w / 2 - ox), cy = Math.round(it.h / 2 - oy);
    base = { after: 'translate(' + cx + 'px,' + cy + 'px) rotate(' + it.rot + 'deg) translate(' + (-cx) + 'px,' + (-cy) + 'px)' };
    el.style.transform = base.after;
  }
  /* The whole group starts its loop together, when the last of its entrances is done (each item
     waiting for its own entrance made the pattern break apart while turning). */
  const loopAt = Math.max.apply(null, g.map(function(x){ const an = x.anim || {}, en = an.in ? find(ENTRANCES, an.in) : null; return (an.delay || 0) + (en ? (an.dur || en.dur || 750) : 0); }));
  return { base: base, loopAt: loopAt, back: function(){ el.style.transformOrigin = before.o; el.style.transform = before.t; } };
}
export function playItem(el, a, base, loopAt){
  const stops = [], d = a.delay || 0;
  let end = d;
  if (a.in){ const an = playEntrance(el, a.in, { delay: d, dur: a.dur || 0, base: base, ease: a.ease, dist: (a.dist || 100) / 100, dir: a.dir }); if (an){ end = d + an.effect.getTiming().duration; stops.push(function(){ an.cancel(); }); } }
  if (a.text){ playText(el, a.text, { delay: a.in ? Math.max(0, end - 300) : d }); stops.push(function(){ resetText(el); }); }
  if (a.loop){ const h = startLoop(el, a.loop, { delay: loopAt != null ? loopAt : end, base: base, rate: (a.lspeed || 100) / 100, size: (a.lsize || 100) / 100 }); stops.push(function(){ h.stop(); }); }
  return { end: end, stop: function(){ stops.forEach(function(f){ try { f(); } catch(e) {} }); } };
}

/* ---------- text effects ----------
   The text is split into words and letters while it animates; resetText() puts it back. Words
   never break in the middle, so the text wraps exactly as before. */
export const TEXT_FX = [
  { id: 'letters', name: 'Letter by letter', about: 'Each letter fades up in turn.' },
  { id: 'words', name: 'Word by word', about: 'Each word rises out of a soft blur.' },
  { id: 'mask', name: 'Mask reveal', about: 'Words slide up from behind an invisible edge.' },
  { id: 'blurspin', name: 'Blurry spin', about: 'Letters spin into focus.' },
  { id: 'drop', name: 'Letter drop', about: 'Letters fall into place with a small bounce.' },
  { id: 'stretch', name: 'Snappy stretch', about: 'Letters stretch up fast, then settle.' },
  { id: 'typewriter', name: 'Typewriter', about: 'Typed one character at a time, with a cursor.' },
  { id: 'scramble', name: 'Decode', about: 'Random symbols turn into the real text, like code.' },
  { id: 'countup', name: 'Count up', about: 'A number counts up to its value (for 55%, 19%...).' },
  { id: 'marker', name: 'Marker', about: 'A highlighter sweeps under the text.' },
  { id: 'underline', name: 'Underline draw', about: 'A line draws itself under the text.' },
  { id: 'wave', name: 'Wave', about: 'Letters bob in a wave, forever.', loop: true },
  { id: 'shine', name: 'Color shift', about: 'The theme colors flow through the letters, forever.', loop: true },
  /* second batch */
  { id: 'tracking', name: 'Tracking in', about: 'Wide-spaced letters pull together into the word.' },
  { id: 'flipletters', name: 'Letter flip', about: 'Each letter flips up into place.' },
  { id: 'lettermask', name: 'Letter slide', about: 'Each letter slides up from behind an edge.' },
  { id: 'random', name: 'Random letters', about: 'Letters appear in a random order.' },
  { id: 'centerout', name: 'From the middle', about: 'Letters appear from the middle outward.' },
  { id: 'popletters', name: 'Letter pop', about: 'Letters pop up one after another.' },
  { id: 'glitchtext', name: 'Glitch text', about: 'The text glitches in, with color edges, then settles.' },
  { id: 'block', name: 'Block reveal', about: 'A color block sweeps across and leaves the text behind.' },
  { id: 'neon', name: 'Neon', about: 'The text flickers on with a soft glow.' },
  { id: 'fill', name: 'Fill sweep', about: 'The text fills with color from left to right.' },
  { id: 'breathe', name: 'Breathing', about: 'The letter spacing slowly opens and closes, forever.', loop: true },
  { id: 'spotlight', name: 'Spotlight', about: 'A light travels across the letters, forever.', loop: true }
];
const GLYPHS = '!<>-_\\/[]{}=+*^?#$01';
function split(el, unit){
  const text = el.dataset.mtext != null ? el.dataset.mtext : el.textContent;
  el.dataset.mtext = text; el.textContent = '';
  const units = [];
  text.split(/(\s+)/).forEach(function(part){
    if (!part) return;
    if (/^\s+$/.test(part)){ el.appendChild(document.createTextNode(part)); return; }
    const w = document.createElement('span'); w.className = 'm-w'; el.appendChild(w);
    if (unit === 'word'){ w.textContent = part; units.push(w); return; }
    Array.from(part).forEach(function(ch){ const s = document.createElement('span'); s.className = 'm-ch'; s.textContent = ch; w.appendChild(s); units.push(s); });
  });
  return units;
}
export function resetText(el){
  if (el._mtimer){ cancelAnimationFrame(el._mtimer); el._mtimer = 0; }
  cancelTag(el, 'm-text', true);
  if (el.dataset.mtext != null){ el.textContent = el.dataset.mtext; delete el.dataset.mtext; }
  if (el.dataset.mstyle != null){ el.setAttribute('style', el.dataset.mstyle); delete el.dataset.mstyle; }
}
function stagger(units, kf, opt, step){
  return units.map(function(u, i){ const a = u.animate(kf, Object.assign({ fill: 'both', easing: EASE }, opt, { delay: (opt.delay || 0) + i * step })); a.playbackRate = opt.rate; return a; });
}
/* JS-timed effects (decode, count up) also follow the speed. */
function timed(el, dur, rate, frame){
  const t0 = performance.now(), D = dur / rate;
  const tick = function(now){ const k = Math.min(1, (now - t0) / D); frame(k); el._mtimer = k < 1 ? requestAnimationFrame(tick) : 0; };
  el._mtimer = requestAnimationFrame(tick);
}
export function playText(el, id, o){ return tag(textFx(el, id, o), 'm-text'); }
function textFx(el, id, o){
  o = o || {}; resetText(el);
  const rate = rateOf(o), base = { rate: rate, delay: o.delay || 0 };
  if (id === 'letters') return stagger(split(el), [{ opacity: 0, transform: 'translateY(.35em)' }, { opacity: 1, transform: 'none' }], Object.assign({ duration: 450 }, base), 26);
  if (id === 'words') return stagger(split(el, 'word'), [{ opacity: 0, transform: 'translateY(.6em)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }], Object.assign({ duration: 650 }, base), 95);
  if (id === 'mask'){
    const words = split(el, 'word');
    words.forEach(function(w){ const inner = document.createElement('span'); inner.className = 'm-in'; inner.textContent = w.textContent; w.textContent = ''; w.classList.add('m-mask'); w.appendChild(inner); });
    return stagger(words.map(function(w){ return w.firstChild; }), [{ transform: 'translateY(110%)' }, { transform: 'translateY(0%)' }], Object.assign({ duration: 700 }, base), 80);
  }
  if (id === 'blurspin'){ el.classList.add('m-3d'); return stagger(split(el), [{ opacity: 0, filter: 'blur(12px)', transform: 'rotateY(90deg) scale(.6)' }, { opacity: 1, filter: 'blur(0px)', transform: 'rotateY(0deg) scale(1)' }], Object.assign({ duration: 800 }, base), 38); }
  if (id === 'drop') return stagger(split(el), [{ opacity: 0, transform: 'translateY(-.9em)' }, { opacity: 1, transform: 'none' }], Object.assign({ duration: 600, easing: BACK }, base), 40);
  if (id === 'stretch'){
    const u = split(el); u.forEach(function(s){ s.style.transformOrigin = '50% 100%'; });
    return stagger(u, [{ opacity: 0, transform: 'scaleY(0)' }, { opacity: 1, transform: 'scaleY(1.35)', offset: .6 }, { opacity: 1, transform: 'scaleY(1)' }], Object.assign({ duration: 600 }, base), 30);
  }
  if (id === 'typewriter'){
    const u = split(el), caret = document.createElement('span'); caret.className = 'm-caret'; el.appendChild(caret);
    return stagger(u, [{ opacity: 0 }, { opacity: 1 }], Object.assign({ duration: 1, easing: 'linear' }, base), 55);
  }
  if (id === 'scramble'){
    const u = split(el), n = u.length, real = u.map(function(s){ return s.textContent; });
    timed(el, 1500, rate, function(k){
      u.forEach(function(s, i){ const at = .15 + .75 * i / Math.max(1, n); s.textContent = k >= at ? real[i] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]; s.classList.toggle('m-code', k < at); });
    });
    return [];
  }
  if (id === 'countup'){
    const text = el.dataset.mtext = el.textContent, m = /(-?\d+(?:[.,]\d+)?)/.exec(text);
    if (!m) return [];
    const target = parseFloat(m[1].replace(',', '.')), dec = (m[1].split(/[.,]/)[1] || '').length, sep = m[1].indexOf(',') >= 0 ? ',' : '.';
    timed(el, 1400, rate, function(k){ const v = target * (1 - Math.pow(1 - k, 3)); el.textContent = text.slice(0, m.index) + v.toFixed(dec).replace('.', sep) + text.slice(m.index + m[1].length); });
    return [];
  }
  if (id === 'marker' || id === 'underline'){
    el.dataset.mstyle = el.getAttribute('style') || '';
    const c = id === 'marker' ? 'color-mix(in srgb, var(--t-accent, var(--accent)) 38%, transparent)' : 'var(--t-accent, var(--accent))', h = id === 'marker' ? '.38em' : '.07em';
    const bar = 'linear-gradient(' + c + ',' + c + ')', pos = id === 'marker' ? '0 88%' : '0 100%';
    /* A title painted with a gradient (clipped to its letters) keeps it as the top layer, and the bar
       goes under it as a second layer that is not clipped. */
    const cs = getComputedStyle(el), grad = cs.backgroundClip === 'text' && cs.backgroundImage !== 'none' ? cs.backgroundImage : '';
    el.style.backgroundImage = grad ? grad + ', ' + bar : bar; el.style.backgroundRepeat = 'no-repeat';
    if (grad){ el.style.webkitBackgroundClip = el.style.backgroundClip = 'text, border-box'; }
    el.style.backgroundPosition = grad ? '0 0, ' + pos : pos; el.style.boxDecorationBreak = 'clone'; el.style.webkitBoxDecorationBreak = 'clone';
    const pre = grad ? '100% 100%, ' : '';
    const a = el.animate([{ backgroundSize: pre + '0% ' + h }, { backgroundSize: pre + '100% ' + h }], { duration: 900, delay: base.delay, easing: EASE, fill: 'both' }); a.playbackRate = rate;
    return [a];
  }
  if (id === 'wave') return split(el).map(function(s, i){ const a = s.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-.22em)' }, { transform: 'translateY(0)' }], { duration: 1300, delay: i * 70, iterations: Infinity, easing: SOFT }); a.playbackRate = rate; return a; });
  if (id === 'shine'){
    el.dataset.mstyle = el.getAttribute('style') || '';
    el.style.backgroundImage = 'linear-gradient(90deg, var(--t-fg, var(--fg)), var(--t-accent, var(--accent)), color-mix(in srgb, var(--t-accent, var(--accent)) 50%, var(--t-surface, var(--surface))), var(--t-fg, var(--fg)))'; el.style.backgroundSize = '300% 100%';
    el.style.webkitBackgroundClip = 'text'; el.style.backgroundClip = 'text'; el.style.color = 'transparent';
    const a = el.animate([{ backgroundPosition: '0% 50%' }, { backgroundPosition: '100% 50%' }], { duration: 4000, iterations: Infinity, direction: 'alternate', easing: SOFT }); a.playbackRate = rate;
    return [a];
  }
  const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize) || 16, ls = parseFloat(cs.letterSpacing) || 0;
  if (id === 'tracking'){ const a = el.animate([{ letterSpacing: (ls + fs * .6) + 'px', opacity: 0, filter: 'blur(4px)' }, { letterSpacing: ls + 'px', opacity: 1, filter: 'blur(0px)' }], { duration: 1100, delay: base.delay, easing: EASE, fill: 'both' }); a.playbackRate = rate; return [a]; }
  if (id === 'flipletters'){ el.classList.add('m-3d'); const u = split(el); u.forEach(function(s){ s.style.transformOrigin = '50% 100%'; }); return stagger(u, [{ opacity: 0, transform: 'rotateX(-90deg)' }, { opacity: 1, transform: 'rotateX(0deg)' }], Object.assign({ duration: 600 }, base), 35); }
  if (id === 'lettermask'){
    const u = split(el);
    u.forEach(function(s){ const i = document.createElement('span'); i.className = 'm-in'; i.textContent = s.textContent; s.textContent = ''; s.classList.add('m-mask'); s.appendChild(i); });
    return stagger(u.map(function(s){ return s.firstChild; }), [{ transform: 'translateY(105%)' }, { transform: 'translateY(0%)' }], Object.assign({ duration: 550 }, base), 24);
  }
  if (id === 'random' || id === 'centerout'){
    const u = split(el), n = u.length, mid = (n - 1) / 2, order = u.map(function(_, i){ return i; });
    if (id === 'random') for (let i = n - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    return u.map(function(s, i){
      const d = id === 'random' ? order.indexOf(i) * 32 : Math.abs(i - mid) * 45;
      const a = s.animate([{ opacity: 0, transform: 'scale(.6)', filter: 'blur(4px)' }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' }], { duration: 550, delay: base.delay + d, easing: EASE, fill: 'both' }); a.playbackRate = rate; return a;
    });
  }
  if (id === 'popletters') return stagger(split(el), [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1)' }], Object.assign({ duration: 500, easing: BACK }, base), 32);
  if (id === 'glitchtext'){
    const c1 = accentOf(el), c2 = (cs.getPropertyValue('--ice') || '').trim() || cs.color;
    const g = function(x){ return (x) + 'px 0 ' + c1 + ', ' + (-x) + 'px 0 ' + c2; };
    const a = el.animate([{ opacity: 0, textShadow: g(0), transform: 'translateX(0px)' }, { opacity: 1, textShadow: g(4), transform: 'translateX(-3px)', offset: .12 }, { opacity: .4, textShadow: g(-5), transform: 'translateX(4px)', offset: .24 },
      { opacity: 1, textShadow: g(3), transform: 'translateX(-2px)', offset: .38 }, { opacity: .7, textShadow: g(-2), transform: 'translateX(1px)', offset: .52 }, { opacity: 1, textShadow: g(0), transform: 'translateX(0px)', offset: .7 }, { opacity: 1, textShadow: g(0), transform: 'translateX(0px)' }],
      { duration: 900, delay: base.delay, easing: 'linear', fill: 'both' });
    a.playbackRate = rate; return [a];
  }
  if (id === 'block'){
    const text = el.dataset.mtext = el.textContent; el.textContent = '';
    const w = document.createElement('span'); w.className = 'm-bw'; const t = document.createElement('span'); t.textContent = text; const b = document.createElement('span'); b.className = 'm-block';
    w.appendChild(t); w.appendChild(b); el.appendChild(w);
    const o1 = { duration: 1100, delay: base.delay, fill: 'both', easing: 'cubic-bezier(.7,0,.3,1)' };
    const a1 = b.animate([{ transform: 'scaleX(0)', transformOrigin: '0% 50%' }, { transform: 'scaleX(1)', transformOrigin: '0% 50%', offset: .5 }, { transform: 'scaleX(1)', transformOrigin: '100% 50%', offset: .5001 }, { transform: 'scaleX(0)', transformOrigin: '100% 50%' }], o1);
    const a2 = t.animate([{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1, offset: .5001 }, { opacity: 1 }], Object.assign({}, o1, { easing: 'linear' }));
    a1.playbackRate = a2.playbackRate = rate; return [a1, a2];
  }
  if (id === 'neon'){
    const c = accentOf(el), gl = function(r){ return '0 0 ' + r + 'px ' + c; };
    const a = el.animate([{ opacity: 0, textShadow: gl(0) }, { opacity: 1, textShadow: gl(14), offset: .1 }, { opacity: .25, textShadow: gl(4), offset: .2 }, { opacity: 1, textShadow: gl(16), offset: .3 },
      { opacity: .5, textShadow: gl(6), offset: .42 }, { opacity: 1, textShadow: gl(20), offset: .62 }, { opacity: 1, textShadow: gl(8) }], { duration: 1500, delay: base.delay, easing: 'linear', fill: 'both' });
    a.playbackRate = rate; return [a];
  }
  if (id === 'fill'){
    el.dataset.mstyle = el.getAttribute('style') || '';
    el.style.backgroundImage = 'linear-gradient(90deg, var(--t-fg, var(--fg)) 50%, color-mix(in srgb, var(--t-muted, var(--muted)) 45%, transparent) 50%)'; el.style.backgroundSize = '200% 100%';
    el.style.webkitBackgroundClip = 'text'; el.style.backgroundClip = 'text'; el.style.color = 'transparent';
    const a = el.animate([{ backgroundPosition: '100% 0%' }, { backgroundPosition: '0% 0%' }], { duration: 1300, delay: base.delay, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'both' }); a.playbackRate = rate;
    return [a];
  }
  if (id === 'breathe'){ const a = el.animate([{ letterSpacing: ls + 'px' }, { letterSpacing: (ls + fs * .09) + 'px' }, { letterSpacing: ls + 'px' }], { duration: 3200, iterations: Infinity, easing: SOFT }); a.playbackRate = rate; return [a]; }
  if (id === 'spotlight') return split(el).map(function(s, i){ const a = s.animate([{ opacity: .35 }, { opacity: 1 }, { opacity: .35 }], { duration: 1500, delay: i * 65, iterations: Infinity, easing: SOFT }); a.playbackRate = rate; return a; });
  return [];
}

/* ---------- slide transitions ----------
   a and b are two slides stacked in the same box (position absolute, inset 0). When it ends, a is
   hidden and b shows normally. */
export const TRANSITIONS = [
  { id: 'fade', name: 'Fade', about: 'One slide fades into the next.' },
  { id: 'push', name: 'Push', about: 'The new slide pushes the old one out to the left.' },
  { id: 'cover', name: 'Cover', about: 'The new slide slides over; the old one steps back.' },
  { id: 'rise', name: 'Rise', about: 'The new slide rises from below.' },
  { id: 'zoom', name: 'Zoom', about: 'The old slide zooms away, the new one zooms in.' },
  { id: 'blur', name: 'Blur', about: 'Melts through a blur.' },
  { id: 'wipe', name: 'Wipe', about: 'The new slide is revealed from left to right.' },
  { id: 'iris', name: 'Iris', about: 'The new slide opens as a circle from the middle.' },
  { id: 'flip', name: 'Flip', about: 'The slide turns like a card.' },
  { id: 'split', name: 'Split', about: 'The old slide opens in two halves.' },
  /* second batch */
  { id: 'push-up', name: 'Push up', about: 'The new slide pushes the old one up and out.' },
  { id: 'cube', name: 'Cube', about: 'The slides turn like the sides of a cube.' },
  { id: 'door', name: 'Doors', about: 'The old slide opens like two doors.' },
  { id: 'curtain', name: 'Curtain', about: 'The new slide opens from the middle to both sides.' },
  { id: 'shutter', name: 'Shutter', about: 'The new slide opens from the middle, up and down.' },
  { id: 'diagonal', name: 'Diagonal', about: 'The new slide sweeps in from a corner.' },
  { id: 'swap', name: 'Card swap', about: 'The slides trade places like cards.' },
  { id: 'drop', name: 'Drop', about: 'The new slide falls in from the top and lands.' },
  { id: 'glitch', name: 'Glitch', about: 'A short digital glitch between the two slides.' },
  { id: 'blinds', name: 'Blinds', about: 'The old slide closes in strips, like window blinds.' }
];
export function playTransition(a, b, id, o){
  o = o || {};
  const d = o.dur || 850, rate = rateOf(o), extra = [];
  [a, b].forEach(function(x){ cancelTag(x, 'm-tr', false); x.style.visibility = 'visible'; });
  a.style.zIndex = 1; b.style.zIndex = 2;
  /* o.base: a transform the slides already have (the editor canvas scales them). */
  const run = function(el, kf, opt){ const an = el.animate(withBase(kf, o.base), Object.assign({ duration: d, fill: 'both', easing: EASE }, opt)); an.id = 'm-tr'; an.playbackRate = rate; return an; };
  const P = 'perspective(1400px) ';
  const T = {
    fade: function(){ return [run(a, [{ opacity: 1 }, { opacity: 0 }]), run(b, [{ opacity: 0 }, { opacity: 1 }])]; },
    push: function(){ return [run(a, [{ transform: 'translateX(0%)' }, { transform: 'translateX(-100%)' }]), run(b, [{ transform: 'translateX(100%)' }, { transform: 'translateX(0%)' }])]; },
    cover: function(){ return [run(a, [{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(.9)', filter: 'brightness(.45)' }]), run(b, [{ transform: 'translateX(100%)' }, { transform: 'translateX(0%)' }])]; },
    rise: function(){ return [run(a, [{ transform: 'translateY(0%)', opacity: 1 }, { transform: 'translateY(-14%)', opacity: .3 }]), run(b, [{ transform: 'translateY(100%)' }, { transform: 'translateY(0%)' }])]; },
    zoom: function(){ return [run(a, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.25)', opacity: 0 }]), run(b, [{ transform: 'scale(.8)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }])]; },
    blur: function(){ return [run(a, [{ filter: 'blur(0px)', opacity: 1 }, { filter: 'blur(24px)', opacity: 0 }]), run(b, [{ filter: 'blur(24px)', opacity: 0 }, { filter: 'blur(0px)', opacity: 1 }])]; },
    wipe: function(){ return [run(b, [{ clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }])]; },
    iris: function(){ return [run(b, [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }])]; },
    flip: function(){
      return [run(a, [{ transform: P + 'rotateY(0deg)' }, { transform: P + 'rotateY(-90deg)' }], { duration: d / 2, easing: 'cubic-bezier(.5,0,.9,.6)' }),
        run(b, [{ transform: P + 'rotateY(90deg)', visibility: 'hidden' }, { transform: P + 'rotateY(90deg)', visibility: 'visible', offset: .001 }, { transform: P + 'rotateY(0deg)', visibility: 'visible' }], { duration: d / 2, delay: d / 2, easing: 'cubic-bezier(.1,.4,.5,1)' })];
    },
    split: function(){
      const top = a.cloneNode(true), bot = a.cloneNode(true);
      [top, bot].forEach(function(c){ c.classList.add('m-clone'); c.style.zIndex = 3; a.parentNode.appendChild(c); extra.push(c); });
      top.style.clipPath = 'inset(0% 0% 50% 0%)'; bot.style.clipPath = 'inset(50% 0% 0% 0%)'; a.style.visibility = 'hidden';
      return [run(top, [{ transform: 'translateY(0%)' }, { transform: 'translateY(-52%)' }]), run(bot, [{ transform: 'translateY(0%)' }, { transform: 'translateY(52%)' }]),
        run(b, [{ transform: 'scale(.94)', opacity: .5 }, { transform: 'scale(1)', opacity: 1 }])];
    },
    'push-up': function(){ return [run(a, [{ transform: 'translateY(0%)' }, { transform: 'translateY(-100%)' }]), run(b, [{ transform: 'translateY(100%)' }, { transform: 'translateY(0%)' }])]; },
    cube: function(){
      return [run(a, [{ transform: P + 'translateX(0%) rotateY(0deg)', transformOrigin: '100% 50%', filter: 'brightness(1)' }, { transform: P + 'translateX(-100%) rotateY(-90deg)', transformOrigin: '100% 50%', filter: 'brightness(.5)' }], { easing: 'cubic-bezier(.6,0,.4,1)' }),
        run(b, [{ transform: P + 'translateX(100%) rotateY(90deg)', transformOrigin: '0% 50%', filter: 'brightness(.5)' }, { transform: P + 'translateX(0%) rotateY(0deg)', transformOrigin: '0% 50%', filter: 'brightness(1)' }], { easing: 'cubic-bezier(.6,0,.4,1)' })];
    },
    door: function(){
      const l = a.cloneNode(true), r = a.cloneNode(true);
      [l, r].forEach(function(c){ c.classList.add('m-clone'); c.style.zIndex = 3; a.parentNode.appendChild(c); extra.push(c); });
      l.style.clipPath = 'inset(0% 50% 0% 0%)'; r.style.clipPath = 'inset(0% 0% 0% 50%)'; a.style.visibility = 'hidden';
      return [run(l, [{ transform: P + 'rotateY(0deg)', transformOrigin: '0% 50%', opacity: 1 }, { transform: P + 'rotateY(-100deg)', transformOrigin: '0% 50%', opacity: 0 }], { easing: 'cubic-bezier(.5,0,.5,1)' }),
        run(r, [{ transform: P + 'rotateY(0deg)', transformOrigin: '100% 50%', opacity: 1 }, { transform: P + 'rotateY(100deg)', transformOrigin: '100% 50%', opacity: 0 }], { easing: 'cubic-bezier(.5,0,.5,1)' }),
        run(b, [{ transform: 'scale(.94)' }, { transform: 'scale(1)' }])];
    },
    curtain: function(){ return [run(b, [{ clipPath: 'inset(0% 50% 0% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }])]; },
    shutter: function(){ return [run(b, [{ clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }])]; },
    diagonal: function(){ return [run(b, [{ clipPath: 'polygon(0% 0%, 0% 0%, 0% 0%)' }, { clipPath: 'polygon(0% 0%, 200% 0%, 0% 200%)' }], { easing: 'cubic-bezier(.6,0,.3,1)' })]; },
    swap: function(){
      return [run(a, [{ transform: 'translateX(0%) scale(1)', opacity: 1 }, { transform: 'translateX(-35%) scale(.8)', opacity: 0 }]),
        run(b, [{ transform: 'translateX(35%) scale(.8)', opacity: 0 }, { transform: 'translateX(0%) scale(1)', opacity: 1 }])];
    },
    drop: function(){
      return [run(a, [{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(.95)', filter: 'brightness(.55)' }]),
        run(b, [{ transform: 'translateY(-100%)' }, { transform: 'translateY(3%)', offset: .7 }, { transform: 'translateY(-1%)', offset: .85 }, { transform: 'translateY(0%)' }], { easing: 'cubic-bezier(.4,0,.6,1)' })];
    },
    glitch: function(){
      return [run(a, [{ opacity: 1, transform: 'translateX(0px)' }, { opacity: .35, transform: 'translateX(-10px)', offset: .12 }, { opacity: 1, transform: 'translateX(8px)', offset: .24 }, { opacity: .2, transform: 'translateX(-5px)', offset: .38 }, { opacity: 0, transform: 'translateX(0px)', offset: .5 }, { opacity: 0, transform: 'translateX(0px)' }], { easing: 'linear' }),
        run(b, [{ opacity: 0, transform: 'translateX(0px)' }, { opacity: 0, offset: .45 }, { opacity: 1, transform: 'translateX(9px)', offset: .55 }, { opacity: .4, transform: 'translateX(-7px)', offset: .66 }, { opacity: 1, transform: 'translateX(3px)', offset: .78 }, { opacity: 1, transform: 'translateX(0px)' }], { easing: 'linear' })];
    },
    blinds: function(){
      const n = 6, out = [];
      a.style.visibility = 'hidden';
      for (let i = 0; i < n; i++){
        const c = a.cloneNode(true), x1 = i * 100 / n, x2 = 100 - (i + 1) * 100 / n;
        c.classList.add('m-clone'); c.style.zIndex = 3; c.style.visibility = 'visible'; c.style.clipPath = 'inset(0% ' + x2 + '% 0% ' + x1 + '%)'; a.parentNode.appendChild(c); extra.push(c);
        const origin = (x1 + 50 / n) + '% 50%';
        out.push(run(c, [{ transform: 'scaleX(1)', transformOrigin: origin }, { transform: 'scaleX(0)', transformOrigin: origin }], { duration: d * .6, delay: i * d * .07, easing: 'cubic-bezier(.6,0,.4,1)' }));
      }
      return out;
    }
  };
  /* A newer transition can start before this one ends (a fast double click on Next). Each run
     carries a token, so an interrupted run only removes its own copies and never hides a slide that
     the newer run now owns. Resolves true when this run finished, false when it was replaced. */
  const token = {}; a._mtTok = token; b._mtTok = token;
  const anims = (T[id] || T.fade)();
  return Promise.all(anims.map(function(x){ return x.finished.catch(function(){}); })).then(function(){
    extra.forEach(function(n){ n.remove(); });
    if (a._mtTok !== token || b._mtTok !== token) return false;
    a.style.visibility = 'hidden'; cancelTag(a, 'm-tr', false); cancelTag(b, 'm-tr', false);
    return true;
  });
}

/* The small styles the effects need, added once. */
let cssDone = false;
export function motionCSS(){
  if (cssDone || typeof document === 'undefined') return; cssDone = true;
  const s = document.createElement('style');
  s.textContent = '.m-w{display:inline-block;white-space:nowrap}.m-ch{display:inline-block;white-space:pre}' +
    '.m-3d .m-w{perspective:600px}.m-mask{overflow:hidden;vertical-align:bottom;padding-bottom:.08em;margin-bottom:-.08em}.m-in{display:inline-block}' +
    '.m-code{color:var(--t-accent, var(--accent));font-family:\'IBM Plex Mono\',monospace}' +
    '.m-caret{display:inline-block;width:.07em;height:1em;margin-left:.05em;vertical-align:-.12em;background:var(--t-accent, var(--accent));animation:m-blink 1s steps(1) infinite}' +
    '@keyframes m-blink{50%{opacity:0}}' +
    '.m-arcs{position:absolute;inset:0;width:100%;height:100%;overflow:visible}' +
    '.m-ring{position:absolute;inset:0;border-radius:50%;border:2px solid var(--t-accent, var(--accent));pointer-events:none}' +
    '.m-shine{position:absolute;top:0;bottom:0;left:0;width:45%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.38),transparent);pointer-events:none}' +
    '.m-shadow{position:absolute;left:14%;right:14%;bottom:-24px;height:10px;border-radius:50%;background:rgba(0,0,0,.4);filter:blur(4px);pointer-events:none}' +
    '.m-dots{display:flex;gap:9px;align-items:center}.m-dot{width:14px;height:14px;border-radius:50%;background:var(--t-accent, var(--accent))}' +
    '.m-eq{display:flex;align-items:flex-end;gap:6px;height:62px}.m-bar{width:10px;height:100%;border-radius:3px;background:var(--t-accent, var(--accent));transform-origin:50% 100%}' +
    '.m-radar{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,color-mix(in srgb,var(--t-accent, var(--accent)) 60%,transparent),transparent 75deg,transparent);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--t-accent, var(--accent)) 45%,transparent);pointer-events:none}' +
    '.m-scan{position:absolute;left:0;right:0;height:35%;background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--t-accent, var(--accent)) 40%,transparent),transparent);pointer-events:none}' +
    '.m-ants{position:absolute;left:-7px;top:-7px;width:calc(100% + 14px);height:calc(100% + 14px);overflow:visible;pointer-events:none}' +
    '.m-bw{position:relative;display:inline-block}.m-block{position:absolute;inset:-.06em -.12em;background:var(--t-accent, var(--accent));border-radius:.08em;pointer-events:none}';
  document.head.appendChild(s);
}
