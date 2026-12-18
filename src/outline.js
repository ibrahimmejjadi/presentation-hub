/* A new deck from a text outline (feature 7 after Phase 4). The format is forgiving:
     # Deck title               the cover's title (and the deck's, if the Title field is empty)
     a line under it            the cover's subtitle
     ## Slide title             a new slide (a line that is not indented also starts one)
     - a point                  a point on that slide (also "* ", "1. ", "1) " or an indented line)
     > what I will say          the slide's speaker notes
   A slide with points is "Title + points" (8 points at most per slide: more go on a next slide with
   the same title); a slide with only a title is a "Statement"; a last slide called Merci, Thank you
   or Questions is an "End" slide. Up to 60 slides. */
const BULLET = /^(?:[-*•–]|\d{1,2}[.)])\s+/;
const END = /^(merci|thank you|thanks|questions|des questions)/i;

export function parseOutline(text){
  const out = { title: '', subtitle: '', slides: [] };
  let cur = null, beforeSlides = true;
  String(text || '').replace(/\r\n?/g, '\n').split('\n').forEach(function(raw){
    const line = raw.replace(/\s+$/, ''); if (!line.trim()) return;
    const indented = /^(\t| {2,})/.test(line), t = line.trim();
    if (/^#\s+/.test(t) && !/^##/.test(t)){ out.title = t.replace(/^#\s+/, '').slice(0, 120); beforeSlides = true; cur = null; return; }
    if (/^>\s?/.test(t)){
      const note = t.replace(/^>\s?/, '');
      if (cur) cur.note = (cur.note ? cur.note + ' ' : '') + note; else out.note = (out.note ? out.note + ' ' : '') + note;
      return;
    }
    if (/^##+\s+/.test(t)){ cur = { title: t.replace(/^##+\s+/, ''), points: [], note: '' }; out.slides.push(cur); beforeSlides = false; return; }
    if (BULLET.test(t) || indented){
      const pt = t.replace(BULLET, '');
      if (!cur){ cur = { title: '', points: [], note: '' }; out.slides.push(cur); beforeSlides = false; }
      cur.points.push(pt);
      return;
    }
    /* A plain line: the cover's subtitle right after "# title", otherwise a new slide. */
    if (beforeSlides && out.title && !out.subtitle && !out.slides.length){ out.subtitle = t; return; }
    cur = { title: t, points: [], note: '' }; out.slides.push(cur); beforeSlides = false;
  });
  return out;
}

/* The deck's slides (raw; normDeck checks them): a cover, then the outline's slides. */
export function outlineSlides(o, deckTitle, module, lang){
  const fr = lang !== 'EN', slides = [];
  slides.push({ layout: 'cover', content: { eyebrow: module || '', title: o.title || deckTitle, subtitle: o.subtitle || '' }, note: o.note || '' });
  o.slides.forEach(function(s, i){
    const last = i === o.slides.length - 1;
    if (!s.points.length){
      slides.push({ layout: last && END.test(s.title) ? 'end' : 'statement', content: { title: s.title, subtitle: '' }, note: s.note });
      return;
    }
    for (let k = 0; k < s.points.length; k += 8){
      slides.push({ layout: 'title-points', content: { title: s.title || (fr ? 'Points' : 'Points'), points: s.points.slice(k, k + 8) }, note: k ? '' : s.note });
    }
  });
  return slides.slice(0, 60);
}
export const OUTLINE_EXAMPLE = '# My presentation\nOne sentence about the subject\n\n## First idea\n- A short point\n- Another short point\n> What I want to say on this slide\n\n## Second idea\n- One more point';
