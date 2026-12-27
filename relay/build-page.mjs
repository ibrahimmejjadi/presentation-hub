/* The phone page: puts the powers of src/quiz-powers.js in electron/quiz-phone.html (served by the
   laptop) and makes the online room's copy of it. Run after a change to either: node relay/build-page.mjs */
import { readFileSync, writeFileSync } from 'node:fs';
import { POWERS } from '../src/quiz-powers.js';
const PAGE = new URL('../electron/quiz-phone.html', import.meta.url), HTML = '<html lang="fr">';
export function near(){ const h = readFileSync(PAGE, 'utf8').replace(/\r\n/g, '\n'); if (!h.includes(HTML) || !/\/\*POWERS\*\/.*\/\*END\*\//.test(h)) throw new Error('the phone page changed'); return h.replace(/\/\*POWERS\*\/.*\/\*END\*\//, function(){ return '/*POWERS*/' + JSON.stringify(POWERS).replace(/</g, '\\u003c') + '/*END*/'; }); }
export function page(){ return near().replace(HTML, '<html lang="fr" data-net="ws">'); }
if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('relay/build-page.mjs')){ writeFileSync(PAGE, near()); writeFileSync(new URL('./src/phone.html', import.meta.url), page()); console.log('phone pages written'); }
