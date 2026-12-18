/* Icons (0.7.0): simple two-tone pictures in a theme color, so every field gets a quick picture
   without photos (the coverage test of 29 Nov 2026: medicine, history and art had almost nothing).
   The drawings are a chosen part of Phosphor Icons (icons-data.js, MIT license, notice in
   ICON_NOTICE). An icon item: { type: 'icon', props: { name, color } }, color a theme role.
   Search: by the icon's name, the set's own tags (English) and French words (FR below). */
import { ICONS as PHOSPHOR, ICON_GROUPS, ICON_NOTICE } from './icons-data.js';
import { CUSTOM_ICONS } from './icons-custom.js';
const ICONS = Object.assign({}, PHOSPHOR, CUSTOM_ICONS);
export { ICON_GROUPS, ICON_NOTICE };

export const ICON_NAMES = Object.keys(ICONS);
export function hasIcon(name){ return Object.prototype.hasOwnProperty.call(ICONS, name); }
/* The SVG of an icon, filling its box; '' for an unknown name. */
export function iconSVG(name){
  return hasIcon(name) ? '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false">' + ICONS[name][2] + '</svg>' : '';
}
/* "chart-line-up" -> "Chart line up", for titles and screen readers. */
export function iconLabel(name){ const t = String(name).replace(/-/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); }

/* French words -> the English words the icons are filed under. Plain letters only: the search
   removes accents first, so "cœur", "coeur" and "COEUR" all find the heart. */
const FR = {
  personne: 'person user', personnes: 'users people', gens: 'users people', utilisateur: 'user', equipe: 'users team', groupe: 'users group', bebe: 'baby', enfant: 'baby student', etudiant: 'student', eleve: 'student', professeur: 'chalkboard teacher', enseignant: 'chalkboard teacher',
  main: 'hand', mains: 'hands', accord: 'handshake', poignee: 'handshake', priere: 'praying', pouce: 'thumbs', poing: 'fist', identite: 'identification', femme: 'female', homme: 'male', yeux: 'eyes eye', oeil: 'eye', sourire: 'smiley', triste: 'sad', coeur: 'heart', amour: 'heart love',
  sante: 'health heartbeat first', medecine: 'stethoscope pill first', medecin: 'stethoscope', docteur: 'stethoscope', pouls: 'pulse heartbeat', secours: 'first', medicament: 'pill', pilule: 'pill', seringue: 'syringe', vaccin: 'syringe', adn: 'dna', cerveau: 'brain', dent: 'tooth', pansement: 'bandaids', hopital: 'hospital', fauteuil: 'wheelchair', masque: 'mask', thermometre: 'thermometer', temperature: 'thermometer', ordonnance: 'prescription', sport: 'barbell soccer', lit: 'bed', oreille: 'ear',
  science: 'atom flask microscope', atome: 'atom', chimie: 'flask test', fiole: 'flask', tube: 'test', aimant: 'magnet', planete: 'planet', espace: 'planet rocket', fusee: 'rocket', jumelles: 'binoculars', calculatrice: 'calculator', calcul: 'calculator math', maths: 'math', mathematiques: 'math', fonction: 'function', pourcentage: 'percent', infini: 'infinity', somme: 'sigma', idee: 'lightbulb', ampoule: 'lightbulb', circuit: 'circuitry', intelligence: 'head robot brain', ia: 'head robot',
  arbre: 'tree', sapin: 'evergreen', palmier: 'palm', feuille: 'leaf', plante: 'plant potted', fleur: 'flower', montagne: 'mountains', montagnes: 'mountains', vague: 'waves', vagues: 'waves', mer: 'waves', eau: 'drop waves', goutte: 'drop', feu: 'fire', soleil: 'sun', lune: 'moon', nuit: 'moon', oiseau: 'bird', poisson: 'fish', chat: 'cat', chien: 'dog', papillon: 'butterfly', animal: 'paw', patte: 'paw', os: 'bone', plume: 'feather', recyclage: 'recycle', ecologie: 'recycle leaf', environnement: 'leaf tree globe', terre: 'globe', monde: 'globe', ile: 'island',
  nuage: 'cloud', pluie: 'rain', orage: 'lightning', neige: 'snow snowflake', flocon: 'snowflake', vent: 'wind', eclair: 'lightning', tornade: 'tornado', ouragan: 'hurricane', meteo: 'cloud sun', chaud: 'hot', froid: 'cold', climat: 'thermometer cloud sun',
  argent: 'money coins', piece: 'coin', pieces: 'coins', banque: 'bank', tirelire: 'piggy', epargne: 'piggy', portefeuille: 'wallet', carte: 'credit map identification', euro: 'eur', recu: 'receipt', facture: 'invoice', graphique: 'chart', courbe: 'chart line', hausse: 'trend up', baisse: 'trend down', croissance: 'trend chart up', presentation: 'presentation', mallette: 'briefcase', travail: 'briefcase', emploi: 'briefcase', magasin: 'storefront', boutique: 'storefront', panier: 'cart', achat: 'shopping', achats: 'shopping', prix: 'tag', balance: 'scales', justice: 'scales gavel', droit: 'scales gavel', loi: 'gavel scales', tribunal: 'gavel', usine: 'factory', industrie: 'factory', entrepot: 'warehouse', camion: 'truck', livraison: 'truck package', colis: 'package', strategie: 'strategy', cible: 'target', objectif: 'target', trophee: 'trophy', medaille: 'medal', couronne: 'crown', roi: 'crown', certificat: 'certificate', diplome: 'certificate graduation', economie: 'chart money bank', entreprise: 'building briefcase',
  lieu: 'map', plan: 'map', boussole: 'compass', panneau: 'signpost', maison: 'house', batiment: 'building', immeuble: 'building', bureau: 'office desktop', ville: 'city', eglise: 'church', mosquee: 'mosque', synagogue: 'synagogue', chateau: 'castle', phare: 'lighthouse', pont: 'bridge', route: 'road', avion: 'airplane', voiture: 'car', train: 'train', bateau: 'boat', voilier: 'sailboat', velo: 'bicycle bike', tente: 'tent', valise: 'suitcase', voyage: 'airplane suitcase', drapeau: 'flag', parc: 'park', ferme: 'farm barn', histoire: 'castle scroll book hourglass',
  ecole: 'graduation chalkboard backpack', universite: 'graduation', livre: 'book', livres: 'books', cahier: 'notebook', examen: 'exam', crayon: 'pencil', stylo: 'pen', regle: 'ruler', tableau: 'chalkboard', sac: 'backpack bag', calendrier: 'calendar', date: 'calendar', horloge: 'clock', heure: 'clock', temps: 'clock hourglass', sablier: 'hourglass', minuteur: 'timer', reveil: 'alarm', fichier: 'file', dossier: 'folder', archive: 'archive', liste: 'list', journal: 'newspaper', imprimante: 'printer', loupe: 'magnifying', recherche: 'magnifying', question: 'question', information: 'info',
  routeur: 'router', commutateur: 'switch', ordinateur: 'laptop desktop', portable: 'laptop', telephone: 'phone mobile', mobile: 'mobile', processeur: 'cpu', base: 'database', donnees: 'database chart', serveur: 'hard drives', reseau: 'network wifi', code: 'code terminal', programme: 'code terminal', bogue: 'bug', navigateur: 'browser', prise: 'plug', batterie: 'battery', antenne: 'cell tower', bouclier: 'shield', securite: 'shield lock', cadenas: 'lock', verrou: 'lock', cle: 'key', empreinte: 'fingerprint', mot: 'password', parametres: 'gear', reglages: 'gear', engrenage: 'gear', outil: 'wrench hammer toolbox', outils: 'toolbox wrench',
  message: 'chat envelope', discussion: 'chats', courrier: 'envelope', email: 'envelope', megaphone: 'megaphone', annonce: 'megaphone', micro: 'microphone', traduction: 'translate', langue: 'translate', partage: 'share', lien: 'link', cloche: 'bell', citation: 'quotes',
  photo: 'image camera', appareil: 'camera', video: 'video', film: 'film', musique: 'music', casque: 'headphones hard', guitare: 'guitar', piano: 'piano', peinture: 'paint palette', pinceau: 'paint', art: 'palette paint', theatre: 'mask', television: 'television',
  marteau: 'hammer', echelle: 'ladder', lampe: 'lamp', parapluie: 'umbrella', cadeau: 'gift', ballon: 'balloon ball', gateau: 'cake', porte: 'door', ciseaux: 'scissors', gomme: 'eraser', balai: 'broom', vetement: 'shirt', lunettes: 'eyeglasses', montre: 'watch', pelle: 'shovel', hache: 'axe',
  nourriture: 'fork bowl', repas: 'fork bowl', cafe: 'coffee', pain: 'bread', carotte: 'carrot', cerises: 'cherries', orange: 'orange', oeuf: 'egg', vin: 'wine', biere: 'beer', glace: 'ice', ble: 'grains', fromage: 'cheese',
  football: 'soccer', foot: 'soccer', basket: 'basketball', tennis: 'tennis', piscine: 'swimming', natation: 'swim', jeu: 'game dice puzzle', jeux: 'game dice', puzzle: 'puzzle', de: 'dice', epee: 'sword', cheval: 'horse',
  oui: 'check', valide: 'check', non: 'x prohibit', erreur: 'x warning', attention: 'warning', danger: 'warning', interdit: 'prohibit', plus: 'plus', moins: 'minus', egal: 'equals', etoile: 'star', fleche: 'arrow', cycle: 'arrows clockwise', retour: 'arrow u', processus: 'flow', organigramme: 'tree structure', couches: 'stack', cube: 'cube', formes: 'shapes', cercle: 'circle', carre: 'square', triangle: 'triangle', hexagone: 'hexagon'
};
const plain = function(s){ return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9 ]+/g, ' ').trim(); };
/* Each icon's words, built once: its name first (counts more), then its tags. */
const INDEX = ICON_NAMES.map(function(n){ return { n: n, own: n.split('-'), all: n.split('-').concat(ICONS[n][1].split(' ')) }; });
/* The icons that match a query, best first; an empty query gives a group (or everything). */
export function searchIcons(query, group){
  const words = plain(query).split(' ').filter(Boolean);
  let list = INDEX;
  if (group != null && group >= 0) list = list.filter(function(x){ return ICONS[x.n][0] === group; });
  if (!words.length) return list.map(function(x){ return x.n; });
  const scored = [];
  list.forEach(function(x){
    let score = 0;
    const ok = words.every(function(w){
      /* A word matches as typed, or through its French meanings. */
      const alts = [w].concat(FR[w] ? FR[w].split(' ') : []);
      let best = 0;
      alts.forEach(function(a){
        if (x.own.some(function(o){ return o === a; })) best = Math.max(best, 4);
        else if (x.own.some(function(o){ return o.indexOf(a) === 0; })) best = Math.max(best, 3);
        else if (x.all.some(function(o){ return o === a; })) best = Math.max(best, 2);
        else if (a.length > 2 && x.all.some(function(o){ return o.indexOf(a) === 0; })) best = Math.max(best, 1);
      });
      score += best; return best > 0;
    });
    if (ok) scored.push([score, x.n]);
  });
  return scored.sort(function(a, b){ return b[0] - a[0] || a[1].length - b[1].length; }).map(function(s){ return s[1]; });
}
