/* The Powers mode of the live quiz (27 Dec 2026): eleven powers of our own. Five are on by default, the
   presenter can switch each one on or off. A power changes the points, never whether an answer was
   right, so the counts still show what the class understood (Half is the exception: it helps to
   guess, so it is off by default). The rules are in quiz.js; the phone page gets this same list
   (node relay/build-page.mjs). The last number is how often it comes (his choice, 27 Dec 2026: the weak ones often, the strong
   ones rarely): 6 worth 100 to 300 points, 4 up to 500, 2 or 1 worth more.
   [id, on by default, French, English, French text, English text, icon, how often] */
export const POWERS = [
  ['double', true, 'Double', 'Double', 'Vos points comptent deux fois.', 'Your points count twice.', '<path d="M3.5 8l6 8M9.5 8l-6 8M14 10a3 3 0 0 1 6 0c0 2.5-6 3.5-6 6h6"/>', 2],
  ['shield', true, 'Bouclier', 'Shield', 'Une réponse fausse rapporte 300 points, et personne ne peut vous en prendre.', 'A wrong answer still earns 300 points, and nobody can take points from you.', '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>', 6],
  ['calm', true, 'Temps calme', 'Calm', 'Une bonne réponse rapporte tous les points, même lentement.', 'A right answer earns the full points, however long you take.', '<circle cx="12" cy="13" r="8"/><path d="M10 10v6M14 10v6M9 2h6"/>', 6],
  ['rise', true, 'Remontée', 'Comeback', 'Plus votre place est basse, plus le bonus est grand : jusqu’à +50 %.', 'The lower your place, the bigger the bonus: up to +50%.', '<path d="M4 18l6-6 4 3 6-8M15 7h5v5"/>', 4],
  ['gift', true, 'Cadeau', 'Gift', 'Si vous avez juste : +200 pour vous et pour un autre joueur au hasard.', 'If you are right: +200 for you and for another player, by chance.', '<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-5 0-5-4-2.5-4S12 7 12 7zM12 7c5 0 5-4 2.5-4S12 7 12 7z"/>', 6],
  ['strike', false, 'Éclair', 'Strike', 'Si vous avez juste, le joueur juste au-dessus de vous perd 150 points.', 'If you are right, the player just above you loses 150 points.', '<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>', 4],
  ['half', false, 'Moitié', 'Half', 'Cache la moitié des mauvaises réponses.', 'Hides half of the wrong answers.', '<path d="M12 3a9 9 0 1 0 0 18zM12 3v18M12 3a9 9 0 0 1 9 9M21 12a9 9 0 0 1-9 9" stroke-dasharray="none"/>', 2],
  ['streak', false, 'Série', 'Streak', 'Si vous avez juste : +100 par bonne réponse d’affilée, jusqu’à +500.', 'If you are right: +100 for each right answer in a row, up to +500.', '<path d="M12 21c-4 0-6-2.500-6-6 0-4 4-5 4-11 4 2 8 6 8 11 0 3.500-2 6-6 6z"/>', 4],
  ['bet', false, 'Pari', 'Bet', 'Juste : vos points comptent trois fois. Faux : vous perdez 300 points.', 'Right: your points count three times. Wrong: you lose 300 points.', '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.500 8.500v.1M15.500 15.500v.1M12 12v.1M15.500 8.500v.1M8.500 15.500v.1"/>', 1],
  ['tax', false, 'Taxe', 'Tax', 'Si vous avez juste, vous prenez 100 points au premier.', 'If you are right, you take 100 points from the leader.', '<circle cx="12" cy="12" r="8.500"/><path d="M14.500 9c-.6-1-4.500-1.500-4.500.8 0 2.200 4.600 1.700 4.600 4 0 2.200-4.200 2-5 .7M12 6.500v11"/>', 4],
  ['team', false, 'Ensemble', 'Together', 'Si au moins la moitié a juste, chaque bonne réponse gagne +100.', 'If at least half are right, every right answer gets +100.', '<circle cx="8.500" cy="9" r="3"/><circle cx="16" cy="9.500" r="2.500"/><path d="M3 19c0-3.500 2.500-5 5.500-5s5.500 1.500 5.500 5M15.500 14c3 0 5 1.500 5 4.500"/>', 6]
].map(function(p){ p[6] = p[6].replace(/(\.\d)00/g, '$1').replace(' stroke-dasharray="none"', ''); return p; });
export const POWER_IDS = POWERS.map(function(p){ return p[0]; });
export const POWERS_ON = POWERS.filter(function(p){ return p[1]; }).map(function(p){ return p[0]; });
export const powerIcon = function(id){ const p = POWERS.find(function(x){ return x[0] === id; }); return p ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p[6] + '</svg>' : ''; };
/* The level of a power, from how often it comes: [id, French, English]. A stronger one would be mythic. */
export const LEVELS = [[6, 'common', 'Commun', 'Common'], [4, 'rare', 'Rare', 'Rare'], [2, 'epic', 'Épique', 'Epic'], [1, 'legendary', 'Légendaire', 'Legendary']];
export const levelOf = function(id){ const p = POWERS.find(function(x){ return x[0] === id; }); return LEVELS.find(function(l){ return p && l[0] === p[7]; }) || LEVELS[0]; };
const often = {}; POWERS.forEach(function(p){ often[p[0]] = p[7]; });
/* One of these powers, by its own chance; r from 0 to 1. */
export function drawPower(ids, r){
  let all = 0; ids.forEach(function(k){ all += often[k]; });
  let x = r * all; for (let i = 0; i < ids.length; i++){ x -= often[ids[i]]; if (x < 0) return ids[i]; }
  return ids[ids.length - 1] || '';
}
/* Its chance among the powers in play, in percent. */
export function powerChance(id, ids){ let all = 0; ids.forEach(function(k){ all += often[k]; }); return ids.indexOf(id) < 0 ? 0 : Math.round(often[id] / all * 100); }
