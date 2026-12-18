/* The playback rule for every 3D object: play the loop PLAYS times, then slow down smoothly and
   stop on a calm rest pose. live goes from 1 (moving) to 0 (still), for small effects such as
   pulses that should fade out as the object comes to rest. */
export const PLAYS = 3, SETTLE = 1.5;

/* End time (object seconds) for a loop length and rest point (fraction of the loop).
   plays 0 means "still": the object just shows its rest pose. */
export function restTime(loop, rest, plays){
  const n = plays == null ? PLAYS : plays;
  return (Math.max(1, n) - 1 + rest) * loop;
}
/* sceneTime(b, lt): the time to show at elapsed time lt, easing into b.end. Sets b.live. */
export function sceneTime(b, lt, still){
  if (!b.end){ b.live = 1; return lt; }
  if (still){ b.live = 0; return b.end; }
  const start = b.end - SETTLE;
  if (lt <= start){ b.live = 1; return lt; }
  const s = Math.min(lt - start, 2 * SETTLE);
  b.live = 1 - s / (2 * SETTLE);
  return start + s - s * s / (4 * SETTLE);
}
export function settled(b, lt){ return !!b.end && lt >= b.end + SETTLE; }
