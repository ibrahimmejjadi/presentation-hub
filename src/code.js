/* Code blocks on slides (feature 4 after Phase 4): a small syntax highlighter, no library.
   Each language is a list of token rules tried in order (comments, strings, numbers, keywords,
   function names, HTML tags and attributes). The colors are the deck theme's own roles (accent,
   fg, muted and mixes of them, styles.css), so a code block follows the theme like everything else.
   codeHTML(props) returns escaped HTML, one line per row, with line numbers and the highlighted line. */
import { esc } from './store.js';

export const LANGS = [['plain', 'Plain text'], ['html', 'HTML'], ['css', 'CSS'], ['javascript', 'JavaScript'], ['python', 'Python'], ['sql', 'SQL'],
  ['json', 'JSON'], ['bash', 'Terminal'], ['java', 'Java'], ['csharp', 'C#'], ['php', 'PHP'], ['c', 'C / C++']];
export const LANG_IDS = LANGS.map(function(l){ return l[0]; });
export const LANG_NAME = {}; LANGS.forEach(function(l){ LANG_NAME[l[0]] = l[1]; });

const words = function(s){ return new Set(s.split(' ')); };
const KW = {
  javascript: words('break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new return super switch this throw try typeof var void while with yield async await of from null true false undefined NaN'),
  python: words('and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield self'),
  sql: words('select from where and or not insert into values update set delete create table drop alter add join left right inner outer full on as group by order having limit offset distinct primary key foreign references null is like in between union all exists case when then else end count sum avg min max index view default check unique asc desc int integer varchar text date datetime boolean float decimal char auto_increment'),
  java: words('abstract boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long new null package private protected public return short static super switch synchronized this throw throws try void volatile while true false var record String'),
  csharp: words('abstract as async await base bool break byte case catch char class const continue decimal default do double else enum event false finally float for foreach if in int interface internal is long namespace new null object out override private protected public readonly ref return sealed short static string struct switch this throw true try using var virtual void while'),
  php: words('abstract and array as break case catch class clone const continue declare default do echo else elseif empty endif endforeach endwhile extends false final finally for foreach function global if implements include instanceof interface isset list new null or print private protected public require require_once return static switch this throw true try unset use var while'),
  c: words('auto break case char const continue default do double else enum extern float for goto if inline int long register return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false nullptr class public private protected namespace using template typename new delete include define std cout cin endl'),
  bash: words('if then else elif fi for while do done case esac in function return exit echo cd ls mkdir rm cp mv cat grep sudo export source npm npx node git python pip curl'),
  css: words('important')
};
/* Rules: [token class, regex source]. Tried in order at each position. */
const STR = ["s", "'(?:[^'\\\\\\n]|\\\\.)*'"], DSTR = ["s", '"(?:[^"\\\\\\n]|\\\\.)*"'], NUM = ['n', '\\b\\d+(?:\\.\\d+)?\\b'];
const ID = ['w', '[A-Za-z_$][\\w$]*'];
const RULES = {
  javascript: [['c', '//[^\\n]*'], ['c', '/\\*[\\s\\S]*?\\*/'], STR, DSTR, ['s', '`(?:[^`\\\\]|\\\\.)*`'], NUM, ID],
  java: [['c', '//[^\\n]*'], ['c', '/\\*[\\s\\S]*?\\*/'], STR, DSTR, NUM, ['a', '@\\w+'], ID],
  csharp: [['c', '//[^\\n]*'], ['c', '/\\*[\\s\\S]*?\\*/'], ['s', '\\$?"(?:[^"\\\\\\n]|\\\\.)*"'], STR, NUM, ID],
  c: [['c', '//[^\\n]*'], ['c', '/\\*[\\s\\S]*?\\*/'], ['a', '#\\s*\\w+'], STR, DSTR, NUM, ID],
  php: [['c', '//[^\\n]*'], ['c', '#[^\\n]*'], ['c', '/\\*[\\s\\S]*?\\*/'], ['t', '<\\?php|\\?>'], STR, DSTR, ['a', '\\$\\w+'], NUM, ID],
  python: [['c', '#[^\\n]*'], ['s', '"""[\\s\\S]*?"""'], ['s', "'''[\\s\\S]*?'''"], STR, DSTR, NUM, ['a', '@\\w+'], ID],
  sql: [['c', '--[^\\n]*'], ['c', '/\\*[\\s\\S]*?\\*/'], STR, DSTR, NUM, ID],
  bash: [['c', '#[^\\n]*'], STR, DSTR, ['a', '\\$\\{?\\w+\\}?'], ['k', '(?:^|(?<=\\s))--?[\\w-]+'], NUM, ID],
  json: [['a', '"(?:[^"\\\\\\n]|\\\\.)*"(?=\\s*:)'], DSTR, ['n', '-?\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b'], ['k', '\\b(?:true|false|null)\\b']],
  css: [['c', '/\\*[\\s\\S]*?\\*/'], STR, DSTR, ['t', '@[\\w-]+'], ['a', '[\\w-]+(?=\\s*:[^;{}]*[;}])'], ['n', '#[0-9a-fA-F]{3,8}\\b|-?\\b\\d+(?:\\.\\d+)?(?:px|em|rem|%|vh|vw|s|ms|deg|fr)?\\b'], ['f', '[.#][\\w-]+'], ID],
  html: [['c', '<!--[\\s\\S]*?-->'], ['t', '</?[A-Za-z][\\w-]*|/?>'], ['a', '[A-Za-z_:][\\w:.-]*(?==)'], DSTR, STR, ['p', '&\\w+;']]
};
const compiled = {};
function lexer(lang){
  if (compiled[lang]) return compiled[lang];
  const rules = RULES[lang]; if (!rules) return null;
  return (compiled[lang] = { types: rules.map(function(r){ return r[0]; }), re: new RegExp(rules.map(function(r){ return '(' + r[1] + ')'; }).join('|'), 'gm') });
}
/* [ [class, text], ... ] covering the whole code. */
export function tokens(code, lang){
  const L = lexer(lang), out = [];
  if (!L) return [['', code]];
  const kw = KW[lang], ci = lang === 'sql';
  let at = 0, m;
  L.re.lastIndex = 0;
  while ((m = L.re.exec(code))){
    if (m[0] === ''){ L.re.lastIndex++; continue; }
    if (m.index > at) out.push(['', code.slice(at, m.index)]);
    let g = 1; while (m[g] === undefined) g++;
    let type = L.types[g - 1];
    if (type === 'w'){
      const w = m[0];
      if (kw && kw.has(ci ? w.toLowerCase() : w)) type = 'k';
      else if (/^\s*\(/.test(code.slice(m.index + w.length, m.index + w.length + 3))) type = 'f';
      else if (lang !== 'python' && lang !== 'sql' && lang !== 'bash' && /^[A-Z]/.test(w) && w.length > 1) type = 'y';
      else type = '';
    }
    out.push([type, m[0]]);
    at = m.index + m[0].length;
  }
  if (at < code.length) out.push(['', code.slice(at)]);
  return out;
}
/* The code block's inside: rows of (line number, highlighted code). */
export function codeHTML(p){
  const rows = [[]];
  tokens(String(p.code || ''), p.lang).forEach(function(t){
    String(t[1]).split('\n').forEach(function(piece, i){
      if (i > 0) rows.push([]);
      if (piece) rows[rows.length - 1].push(t[0] ? '<span class="tk-' + t[0] + '">' + esc(piece) + '</span>' : esc(piece));
    });
  });
  return rows.map(function(r, i){
    return '<span class="u-cl' + (p.hl === i + 1 ? ' hl' : '') + '">' + (p.lines ? '<span class="ln">' + (i + 1) + '</span>' : '') + '<span class="cx">' + (r.join('') || ' ') + '</span></span>';
  }).join('');
}
