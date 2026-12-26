/* New deck, "From an AI": copy the guide into any AI chat, paste its answer back, and ai-text.js
   designs the slides. Nothing is sent anywhere from here: the person copies and pastes. */
import guide from './ai-guide.md?raw';
import { aiTextDeck } from './ai-text.js';
import { OBJECT_BY_ID } from './objects.js';
import { THEMES, esc } from './store.js';
import { $ } from './util.js';

export const AI_BOX = '<div id="f-ai-box" hidden><div class="ai-top"><button type="button" class="btn btn-ghost sm" id="f-ai-copy">Copy the guide</button>' +
  '<span>Paste it into any AI chat, add your subject, then paste its answer here.</span></div>' +
  '<textarea id="f-ai" rows="6" maxlength="200000" spellcheck="false" aria-label="The answer of the AI" placeholder="# The title of the presentation&#10;&#10;## 2/8 The first slide..."></textarea>' +
  '<p class="hint" id="f-ai-sum" role="status"></p><ul class="ai-rep" id="f-ai-rep"></ul></div>';

const pen = document.createElement('canvas').getContext('2d');
function measure(t, size, font, bold, theme){
  pen.font = (bold ? 700 : 400) + ' ' + size + "px '" + (font === 'mono' ? 'IBM Plex Mono' : font === 'display' ? theme.fontDisplay : theme.fontBody) + "', system-ui, sans-serif";
  return pen.measureText(t).width;
}
/* The letters of every theme are loaded before anything is measured. */
let fonts = null;
function letters(){
  if (fonts) return fonts;
  const all = { 'IBM Plex Mono': 1 }; Object.keys(THEMES).forEach(function(k){ all[THEMES[k].fontDisplay] = all[THEMES[k].fontBody] = 1; });
  const list = []; Object.keys(all).forEach(function(f){ [400, 700].forEach(function(w){ list.push(document.fonts.load(w + ' 40px "' + f + '"', 'Aé').catch(function(){})); }); });
  return (fonts = Promise.all(list));
}
/* { deck, report } or null when the text has no slide. preset: the theme picked by hand, if any. */
export async function readAiAnswer(text, preset){
  await letters();
  return aiTextDeck(preset ? String(text).replace(/^\s*theme\s*:.*$/im, '').replace(/^(\s*#\s+\S.*)$/m, '$1\ntheme: ' + preset) : text, OBJECT_BY_ID, measure);
}

let timer = 0, turn = 0, themeByHand = false;
async function look(){
  const box = $('f-ai'); if (!box) return;
  const me = ++turn, th = themeByHand && document.querySelector('input[name="f-theme"]:checked');
  const r = box.value.trim() ? await readAiAnswer(box.value, th ? th.value : '') : null;
  if (me !== turn || !$('f-ai-sum')) return;
  $('f-ai-rep').innerHTML = r ? r.report.map(function(x){ return '<li>' + (x.slide ? 'Slide ' + x.slide + ': ' : '') + esc(x.text) + '</li>'; }).join('') : '';
  $('f-ai-sum').textContent = !box.value.trim() ? '' : !r ? 'No slides found: the answer needs a line that starts with # and lines that start with ##.' :
    r.deck.slides.length + ' slides. Read them before you present: an AI can be wrong about facts and spelling.';
  if (!r) return;
  /* The theme and the language the AI chose, until the person chooses a theme. */
  const own = document.getElementById('f-theme-' + r.deck.theme.preset);
  if (own && !themeByHand){ own.checked = true; own.closest('label').scrollIntoView({ block: 'nearest' }); $('f-ai-sum').scrollIntoView({ block: 'nearest' }); }
  if ($('f-lang')) $('f-lang').value = r.deck.lang;
}

async function copyGuide(){
  const t = guide.replace(/\r\n/g, '\n').replace(/\*\*For you \(human\)\.\*\*[\s\S]*?\n---\n/, '') + '\n---\n\nMy request: ';
  const b = $('f-ai-copy'), say = function(s){ if (b.isConnected) b.textContent = s; };
  try { await navigator.clipboard.writeText(t); say('Copied'); return; } catch (e) {}
  const a = document.createElement('textarea'); a.value = t; b.parentNode.appendChild(a); a.select();
  say(document.execCommand('copy') ? 'Copied' : 'The copy was refused'); a.remove();
}

document.addEventListener('click', function(e){ if (e.target.id === 'f-ai-copy') copyGuide(); });
document.addEventListener('input', function(e){ if (e.target.id === 'f-ai'){ clearTimeout(timer); timer = setTimeout(look, 350); } });
document.addEventListener('change', function(e){
  if (e.target.name === 'f-theme' && $('f-ai') && !$('f-ai-box').hidden){ themeByHand = true; look(); }
});
/* Each new window starts again with the AI's own theme. */
export function resetAiBox(){ themeByHand = false; turn++; }
export function aiThemeByHand(){ return themeByHand; }
