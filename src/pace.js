/* The planned time of each slide, from its speaker notes: 140 words a minute, plus 10% for pauses,
   at least 15 s; a slide without notes gets 20 s. A deck with no notes at all has no plan (null).
   Used by the presenter view, the rehearsal report and the phone remote. */
export function planOf(slides){
  const words = slides.map(function(s){ return ((s.note || '').match(/\S+/g) || []).length; });
  if (!words.some(Boolean)) return null;
  let at = 0;
  return words.map(function(w){ const d = w ? Math.max(15, w / 140 * 60 * 1.1) : 20, p = { start: at, end: at + d }; at += d; return p; });
}
