/* Small shared helpers: DOM lookup, motion preference, easing, timing. */
export const $ = function(id){ return document.getElementById(id); };
export const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const SPEED = RM ? .25 : 1;
export const clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };
export const easeIO = function(x){ x = clamp(x, 0, 1); return x < .5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3) / 2; };
export const easeOut = function(x){ x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); };
export const tick = function(){ return new Promise(function(r){ requestAnimationFrame(function(){ setTimeout(r, 0); }); }); };
export const wait = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); };
