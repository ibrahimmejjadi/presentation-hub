/* Every deck theme. A theme sets the deck's colors and fonts (stored in the deck, so you can still
   change them), and the full themes also carry:
     look  the slide's background, card, frame, footer and title style (CSS variables)
     d3    the 3D look: materials, lights, reflections and exposure (see scenes/looks.js)
   The three Classic themes have neither, so older decks look exactly as they always did. All
   colors stay calm: no red, yellow, orange or other loud colors. No imports: store.js uses this. */
function rgb(h){ return [1, 3, 5].map(function(i){ return parseInt(h.slice(i, i + 2), 16); }); }
export function mix(a, b, k){ const x = rgb(a), y = rgb(b); return '#' + x.map(function(v, i){ return Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0'); }).join('').toUpperCase(); }
function rgba(h, o){ return 'rgba(' + rgb(h).join(',') + ',' + o + ')'; }

/* [metalness, roughness] for the main body, the lighter parts and the dim parts. */
const KINDS = {
  polished: { name: 'Polished metal', g: [.96, .16], s: [.55, .24], d: [.75, .36] },
  chrome: { name: 'Chrome', g: [1, .09], s: [1, .18], d: [.95, .3] },
  anodized: { name: 'Anodized metal', g: [.85, .34], s: [.7, .3], d: [.8, .42] },
  brushed: { name: 'Brushed metal', g: [.95, .62], s: [.9, .55], d: [.85, .68], tex: 'brushed' },
  ceramic: { name: 'Matte ceramic', g: [0, .6], s: [0, .62], d: [0, .74] },
  clay: { name: 'Soft clay', g: [0, .92], s: [0, .9], d: [0, .95] },
  graphite: { name: 'Graphite', g: [.35, .58], s: [.3, .5], d: [.3, .66] },
  pearl: { name: 'Pearl', g: [.08, .36], s: [.1, .34], d: [.1, .46], pearl: true },
  glow: { name: 'Soft glow', g: [.2, .42], s: [.2, .3], d: [.2, .5], glow: true },
  marble: { name: 'Marble', g: [0, .24], s: [0, .28], d: [0, .34], tex: 'marble', pearl: true },
  wood: { name: 'Wood', g: [0, .56], s: [0, .6], d: [0, .66], tex: 'wood' },
  felt: { name: 'Felt', g: [0, 1], s: [0, 1], d: [0, 1], tex: 'felt' },
  leather: { name: 'Leather', g: [0, .5], s: [0, .54], d: [0, .6], tex: 'leather' }
};

function t(o){
  const dark = o.dark, K = KINDS[o.kind], accent = o.accent, deep = mix(accent, '#000000', .55), ice = o.ice || mix(accent, dark ? '#FFFFFF' : '#000000', .25);
  const cards = {
    none: ['0', 'none', '0', '0', 'none', 'none'],
    frost: ['2.6cqw', rgba(dark ? mix(o.bg, '#FFFFFF', .08) : '#FFFFFF', dark ? .55 : .6), '1px solid ' + rgba(dark ? accent : '#FFFFFF', dark ? .22 : .8), '1.3cqw', '0 1.3cqw 3.6cqw ' + rgba(dark ? '#000000' : o.fg, dark ? .35 : .12), 'blur(14px) saturate(1.3)'],
    solid: ['2.6cqw', dark ? mix(o.bg, '#FFFFFF', .07) : '#FFFFFF', '0', '.8cqw', '0 .8cqw 2.4cqw ' + rgba(dark ? '#000000' : o.fg, dark ? .3 : .1), 'none'],
    line: ['2.4cqw', 'none', '1px solid ' + rgba(o.fg, .3), '0', 'none', 'none']
  }[o.card || 'none'];
  const fr = { none: ['0', '0', '0'], inset: ['1.6cqw', '1px solid ' + rgba(accent, .36), '.4cqw'], double: ['1.6cqw', '3px double ' + rgba(o.fg, .3), '0'] }[o.frame || 'none'];
  const env = dark
    ? { bg: mix(o.bg, '#000000', .3), top: [mix(o.fg, '#FFFFFF', .6), 2.5], left: [accent, 1.8], right: [ice, 1.2], front: ['#FFFFFF', 1.1], floor: [mix(o.low, '#000000', .4), 1] }
    : { bg: mix(o.low, '#888888', .3), top: ['#FFFFFF', 1.9], left: [mix(accent, '#FFFFFF', .7), 1.1], right: [mix(ice, '#FFFFFF', .6), .9], front: ['#FFFFFF', .9], floor: [o.low, 1] };
  const part = function(color, mr){ return { color: color, metalness: mr[0], roughness: mr[1] }; };
  const glossy = part(o.body, K.g);
  if (K.glow){ glossy.emissive = deep; glossy.emissiveIntensity = .55; }
  return { label: o.name, group: dark ? 'dark' : 'light', material: K.name, about: o.about,
    fontDisplay: o.fd, fontBody: o.fb, bg: o.bg, surface: o.surface || (dark ? mix(o.bg, '#FFFFFF', .09) : mix(o.bg, '#FFFFFF', .7)), fg: o.fg, muted: o.muted, accent: accent,
    look: { grad: !!o.title, card: !!o.card && o.card !== 'none', frame: !!o.frame && o.frame !== 'none', foot: !!o.foot,
      vars: { '--t-mesh': o.mesh || 'none', '--t-title': o.title || 'none', '--t-fw': String(o.fw), '--t-ls': o.ls || '-.02em',
        '--t-pad': cards[0], '--t-card': cards[1], '--t-card-line': cards[2], '--t-card-r': cards[3], '--t-card-sh': cards[4], '--t-card-blur': cards[5],
        '--t-inset': fr[0], '--t-frame': fr[1], '--t-frame-r': fr[2], '--t-foot-b': o.frame && o.frame !== 'none' ? '3.2cqw' : '3cqw' } },
    d3: Object.assign({ id: o.id, dark: dark, exposure: dark ? 1.08 : 1.02, tex: K.tex, pearl: K.pearl, env: env,
      hemi: dark ? [mix(o.fg, accent, .2), '#05070C', .5] : ['#FFFFFF', o.low, .42],
      key: ['#FFFFFF', dark ? 1.3 : 1.9], rim: dark ? [accent, 1.3] : [mix(accent, '#FFFFFF', .6), .4],
      glossy: glossy, satin: part(o.mid, K.s), dim: part(o.low, K.d),
      accent: { color: accent, metalness: dark ? .45 : .05, roughness: dark ? .22 : .4, emissive: deep, emissiveIntensity: dark ? .5 : .12 },
      ice: { color: ice, metalness: .15, roughness: .3 },
      accentHex: accent, iceHex: ice, deep: deep, pulse: dark ? o.fg : accent, ringOp: dark ? .32 : .42 }, o.d3 || {}) };
}
const glowAt = function(c, o, x, y){ return 'radial-gradient(60% 75% at ' + (x || 78) + '% ' + (y || 45) + '%,' + rgba(c, o) + ',transparent 72%)'; };
const SG = 'Space Grotesk', OF = 'Outfit', PF = 'Playfair Display', AR = 'Archivo', SO = 'Sora', CG = 'Cormorant Garamond', LO = 'Lora', LB = 'Libre Baskerville';
const PJ = 'Plus Jakarta Sans', BG = 'Bricolage Grotesque', FR = 'Fraunces', SS = 'Source Serif 4', MA = 'Manrope', PX = 'IBM Plex Sans', DM = 'DM Sans';
const GRID = function(c){ return 'linear-gradient(' + c + ' 1px,transparent 1px) 0 0/4cqw 4cqw,linear-gradient(90deg,' + c + ' 1px,transparent 1px) 0 0/4cqw 4cqw'; };

const LIST = [
  /* ---- dark ---- */
  t({ id: 'nocturne', name: 'Nocturne', dark: true, kind: 'polished', bg: '#070B16', surface: '#121B30', fg: '#EEF2FA', muted: '#A3AFC6', accent: '#8FB0FF', ice: '#BFEAF2', body: '#141D36', mid: '#C6D3EC', low: '#2E3A5A',
    fd: SO, fb: PX, fw: 600, ls: '-.03em', card: 'frost', title: 'linear-gradient(115deg,#F2FAFC 15%,#8FB0FF 95%)', mesh: glowAt('#4668D2', .42, 80, 45) + ',' + 'radial-gradient(45% 60% at 8% 95%,rgba(62,150,170,.22),transparent 70%)',
    about: 'Deep night with a soft glow, a frosted card and a gradient title. Dark mirror metal with cold reflections.',
    d3: { exposure: 1.1, env: { bg: '#050814', top: ['#DCE6FF', 2.6], left: ['#7E9FFF', 2], right: ['#8FE0EE', 1.3], front: ['#FFFFFF', 1.2], floor: ['#121B38', 1] }, hemi: ['#BCCBEF', '#04060C', .5], key: ['#FFFFFF', 1.3], rim: ['#7E9FFF', 1.5],
      accent: { color: '#8FB0FF', metalness: .45, roughness: .22, emissive: '#3556B8', emissiveIntensity: .6 }, ice: { color: '#BFEAF2', metalness: .2, roughness: .25, emissive: '#2E6A78', emissiveIntensity: .4 }, deep: '#3556B8', pulse: '#F2F7FF', ringOp: .34 } }),
  t({ id: 'pine', name: 'Pine', dark: true, kind: 'brushed', bg: '#0B1613', surface: '#16261F', fg: '#EEF4EF', muted: '#9DB0A7', accent: '#A4CDB0', ice: '#D3E8D8', body: '#68746D', mid: '#C2CCC3', low: '#34443D',
    fd: FR, fb: DM, fw: 500, ls: '-.015em', frame: 'inset', foot: true, mesh: glowAt('#447864', .36) + ',linear-gradient(160deg,rgba(255,255,255,.02),transparent 45%)',
    about: 'Forest dark with a thin inset frame and a warm serif. Brushed pewter with fine grain and sage highlights.',
    d3: { env: { bg: '#07100D', top: ['#F0F5EC', 2.4], left: ['#A4CDB0', 1.6], right: ['#D8D2BE', 1.1], front: ['#FFFFFF', 1], floor: ['#16261F', 1] }, hemi: ['#D5E2D6', '#050A08', .5], key: ['#FFF9EE', 1.35], rim: ['#A4CDB0', 1.2],
      accent: { color: '#A4CDB0', metalness: .55, roughness: .34, emissive: '#2C5A46', emissiveIntensity: .45 }, ice: { color: '#D3E8D8', metalness: .3, roughness: .35, emissive: '#2C5A46', emissiveIntensity: .25 }, deep: '#2C5A46', pulse: '#F1F7F2' } }),
  /* Accent steel blue since 10 Dec 2026 (was #C9D3E3, grey like its secondary color, so two colors
     could not be told apart: coverage test round 2, the author's pick B on card 8e). */
  t({ id: 'obsidian', name: 'Obsidian', dark: true, kind: 'chrome', bg: '#0A0B0D', fg: '#F1F3F5', muted: '#A2A8B1', accent: '#8FB0E8', body: '#8C939E', mid: '#D9DEE6', low: '#3A3F47',
    fd: SG, fb: PX, fw: 600, foot: true, mesh: GRID('rgba(255,255,255,.035)'),
    about: 'Near black with a faint technical grid and sharp grotesque type. Mirror chrome.' }),
  t({ id: 'deep-ocean', name: 'Deep Ocean', dark: true, kind: 'anodized', bg: '#06141C', fg: '#EAF5F7', muted: '#9DB7BF', accent: '#7FC4C9', ice: '#BFE6EA', body: '#2C5B66', mid: '#8FBFC6', low: '#173640',
    fd: OF, fb: DM, fw: 600, card: 'frost', mesh: glowAt('#1F7A80', .42) + ',' + glowAt('#2F5BD3', .2, 8, 95),
    about: 'Dark teal water behind a frosted card. Anodized teal metal.' }),
  t({ id: 'indigo-velvet', name: 'Indigo Velvet', dark: true, kind: 'felt', bg: '#12102A', fg: '#F0EEFB', muted: '#ABA8CC', accent: '#A9A2E8', body: '#3A3478', mid: '#6F67BE', low: '#25214F',
    fd: PF, fb: DM, fw: 600, frame: 'inset', foot: true, mesh: glowAt('#5D50CE', .3),
    about: 'Evening indigo with an elegant serif and a thin frame. Soft felt surfaces.' }),
  t({ id: 'graphite-line', name: 'Graphite Line', dark: true, kind: 'graphite', bg: '#101214', fg: '#ECEEF0', muted: '#9AA1A9', accent: '#7FC4C9', body: '#3A3F45', mid: '#8A9199', low: '#24282C',
    fd: AR, fb: PX, fw: 700, card: 'line', foot: true,
    about: 'Plain and technical, with an outlined text block. Dark graphite with no shine.' }),
  t({ id: 'aurora', name: 'Aurora', dark: true, kind: 'glow', bg: '#07131A', fg: '#EEF6F8', muted: '#A2B8C2', accent: '#8FD6DC', ice: '#C4B9FF', body: '#1C3440', mid: '#7FB9C6', low: '#12252E',
    fd: SO, fb: PX, fw: 600, card: 'frost', title: 'linear-gradient(115deg,#BFEFF2 10%,#C4B9FF 95%)', mesh: glowAt('#1F7A80', .4, 85, 20) + ',' + glowAt('#5D50CE', .34, 70, 85),
    about: 'Teal and violet light in a night sky, with a gradient title. Dark shapes that glow softly.' }),
  t({ id: 'slate-marble', name: 'Slate Marble', dark: true, kind: 'marble', bg: '#171B22', fg: '#EEF0F4', muted: '#A9AFBC', accent: '#AEDDE8', body: '#4A505C', mid: '#A7AEBB', low: '#2B2F38',
    fd: CG, fb: DM, fw: 600, ls: '-.01em', frame: 'double', foot: true,
    about: 'Formal and quiet, with a classic serif and a double rule. Polished dark marble.' }),
  t({ id: 'walnut', name: 'Walnut', dark: true, kind: 'wood', bg: '#15110D', fg: '#F2EDE4', muted: '#B3A898', accent: '#D8C9A8', body: '#6B5240', mid: '#A58A6F', low: '#3B2D23',
    fd: LO, fb: DM, fw: 600, foot: true, mesh: glowAt('#6B5240', .3),
    about: 'Warm dark study with a bookish serif. Oiled walnut wood with sand highlights.' }),
  t({ id: 'ink-leather', name: 'Ink Leather', dark: true, kind: 'leather', bg: '#0F1626', fg: '#EDF0F6', muted: '#A6B0C3', accent: '#9AB1DD', body: '#26365C', mid: '#6C7FA8', low: '#182340',
    fd: LB, fb: PX, fw: 700, card: 'solid',
    about: 'Navy with a solid card and a strong serif. Grained navy leather.' }),
  t({ id: 'moonlit', name: 'Moonlit', dark: true, kind: 'polished', bg: '#1A2130', fg: '#F0F3F8', muted: '#AEB8CA', accent: '#AEC3F0', body: '#2C3650', mid: '#C7D2E6', low: '#3A4560',
    fd: PJ, fb: PX, fw: 700, title: 'linear-gradient(115deg,#FFFFFF 15%,#AEC3F0 95%)', mesh: glowAt('#88AAFF', .2, 80, 25),
    about: 'A lighter blue-grey night and a silvery gradient title. Polished steel.' }),
  t({ id: 'deep-teal', name: 'Deep Teal', dark: true, kind: 'clay', bg: '#0A2226', fg: '#EAF5F4', muted: '#A0BEBD', accent: '#8FD6C9', body: '#2B7A7C', mid: '#6DB7B5', low: '#1A4A4E',
    fd: BG, fb: DM, fw: 800, ls: '-.035em', card: 'solid',
    about: 'Friendly and bold, with heavy rounded type. Soft teal clay, like a modelled toy.' }),
  /* ---- light ---- */
  t({ id: 'porcelain', name: 'Porcelain', dark: false, kind: 'ceramic', bg: '#F2F3EE', surface: '#FFFFFF', fg: '#16202E', muted: '#566171', accent: '#2F5BD3', ice: '#3F6AD6', body: '#D3D7D9', mid: '#8795AA', low: '#566376',
    fd: SS, fb: PX, fw: 600, ls: '-.015em', foot: true, mesh: 'radial-gradient(55% 70% at 78% 50%,rgba(255,255,255,.9),transparent 72%)',
    about: 'Quiet paper white, a serif title, thin rules and a page number. Soft white ceramic in bright, even light.',
    d3: { env: { bg: '#8F96A1', top: ['#FFFFFF', 1.9], left: ['#DDE6FF', 1.1], right: ['#EEF0EC', .9], front: ['#FFFFFF', .9], floor: ['#6F7782', 1] }, hemi: ['#FFFFFF', '#8590A0', .42], key: ['#FFFFFF', 1.9], rim: ['#BFD0F7', .35],
      accent: { color: '#2F5BD3', metalness: 0, roughness: .48, emissive: '#16307A', emissiveIntensity: .12 }, ice: { color: '#6E91E4', metalness: 0, roughness: .5 }, deep: '#16307A' } }),
  t({ id: 'lilac', name: 'Lilac Mist', dark: false, kind: 'pearl', bg: '#E4E1F6', surface: '#FFFFFF', fg: '#221E3F', muted: '#5A5679', accent: '#5D50CE', ice: '#4FA8BC', body: '#D8D2F0', mid: '#9A90DC', low: '#6C64AC',
    fd: MA, fb: PX, fw: 800, ls: '-.035em', card: 'frost', title: 'linear-gradient(115deg,#221E3F 30%,#5D50CE 100%)', mesh: 'radial-gradient(70% 90% at 90% 15%,#D2EEF3,transparent 70%),radial-gradient(70% 90% at 10% 95%,#EFE3F7,transparent 70%)',
    about: 'A pale lavender and ice wash behind a frosted white card. Pearl with a soft clear coat and violet highlights.',
    d3: { env: { bg: '#8D86C0', top: ['#FFFFFF', 2], left: ['#C4B9FF', 1.3], right: ['#A9E4EE', 1.2], front: ['#FFFFFF', .9], floor: ['#6F68A8', 1] }, hemi: ['#FFFFFF', '#7F78B8', .4], key: ['#FFFFFF', 1.7], rim: ['#BFEBF2', .7],
      accent: { color: '#5D50CE', metalness: .12, roughness: .28, emissive: '#2E2680', emissiveIntensity: .18 }, ice: { color: '#7CC6D6', metalness: .1, roughness: .3 }, deep: '#2E2680', ringOp: .4 } }),
  t({ id: 'cloud', name: 'Cloud', dark: false, kind: 'ceramic', bg: '#EEF2F7', fg: '#172033', muted: '#55617A', accent: '#2F5BD3', body: '#CDD6E2', mid: '#8FA2BF', low: '#5E7090',
    fd: PJ, fb: PX, fw: 700, card: 'frost', mesh: glowAt('#BFD7F5', .9, 85, 20) + ',' + glowAt('#FFFFFF', .9, 15, 85),
    about: 'Clean business blue and white with a frosted card. Blue-grey ceramic.' }),
  t({ id: 'linen', name: 'Linen', dark: false, kind: 'felt', bg: '#F1EDE4', fg: '#25231E', muted: '#625D52', accent: '#1F7A80', body: '#CFC6B3', mid: '#A69B85', low: '#786E5B',
    fd: CG, fb: DM, fw: 600, ls: '-.01em', foot: true,
    about: 'Warm natural cloth with a fine classic serif. Sand felt with a deep teal accent.' }),
  t({ id: 'alabaster', name: 'Alabaster', dark: false, kind: 'marble', bg: '#F6F6F3', fg: '#1F2A44', muted: '#5A6278', accent: '#1F2A44', ice: '#5A6C96', body: '#E4E4E0', mid: '#BDBFC4', low: '#8E929C',
    fd: LO, fb: PX, fw: 600, frame: 'inset', foot: true,
    about: 'Gallery white and navy ink with a thin frame. Polished white marble.' }),
  t({ id: 'sage-paper', name: 'Sage Paper', dark: false, kind: 'clay', bg: '#E7EEE4', fg: '#1E2C25', muted: '#55665C', accent: '#2F6B57', body: '#B7CDB9', mid: '#8CAB93', low: '#5F7F69',
    fd: FR, fb: DM, fw: 500, card: 'solid',
    about: 'Soft garden green with a white card. Matte sage clay.' }),
  t({ id: 'sky-clay', name: 'Sky Clay', dark: false, kind: 'clay', bg: '#DCEAF4', fg: '#14263A', muted: '#4B6076', accent: '#2F5BD3', body: '#A9CBE6', mid: '#7FA8CF', low: '#5680AC',
    fd: OF, fb: DM, fw: 700,
    about: 'Bright and friendly with round type and no card. Sky blue clay.' }),
  t({ id: 'silver-studio', name: 'Silver Studio', dark: false, kind: 'chrome', bg: '#E8EAED', fg: '#15191F', muted: '#535A65', accent: '#2F5BD3', body: '#9CA3AD', mid: '#C7CCD3', low: '#6A717B',
    fd: SG, fb: PX, fw: 600, foot: true, mesh: GRID('rgba(21,25,31,.05)'),
    about: 'Precise engineering look on a light grid. Bright chrome.' }),
  t({ id: 'birch', name: 'Birch', dark: false, kind: 'wood', bg: '#F3EFE6', fg: '#2A251D', muted: '#675F50', accent: '#1F7A80', body: '#D9C7A6', mid: '#BFA982', low: '#8F7B5C',
    fd: SS, fb: PX, fw: 600, foot: true,
    about: 'Light Scandinavian calm with a readable serif. Pale birch wood.' }),
  t({ id: 'mist-teal', name: 'Mist Teal', dark: false, kind: 'pearl', bg: '#E2F0F1', fg: '#12302F', muted: '#4A6564', accent: '#1F7A80', ice: '#4FA8BC', body: '#CFE5E6', mid: '#86BFC2', low: '#5A9599',
    fd: MA, fb: PX, fw: 800, ls: '-.035em', card: 'frost', title: 'linear-gradient(115deg,#12302F 30%,#1F7A80 100%)', mesh: glowAt('#BFE3F0', .95, 88, 18) + ',' + glowAt('#F1F8F2', .95, 12, 90),
    about: 'A pale sea wash behind frosted white, with a gradient title. Teal pearl.' }),
  t({ id: 'stone', name: 'Stone', dark: false, kind: 'leather', bg: '#DEDDD8', fg: '#1E2126', muted: '#54575E', accent: '#33415C', ice: '#5F6F90', body: '#B7B5AE', mid: '#92918B', low: '#67675F',
    fd: AR, fb: PX, fw: 700, card: 'line', foot: true,
    about: 'Serious and grounded, with an outlined block. Stone grey grained leather.' }),
  t({ id: 'editorial', name: 'Editorial', dark: false, kind: 'ceramic', bg: '#F4F5F2', fg: '#15202E', muted: '#566171', accent: '#15202E', ice: '#566171', body: '#DADCD9', mid: '#8B939E', low: '#4C5664',
    fd: PF, fb: PX, fw: 600, ls: '-.015em', frame: 'double', foot: true,
    about: 'Black and white like a printed magazine, with a double rule. Ink and white ceramic.' })
];

/* id -> theme. The Classic themes come first and stay exactly as they were. */
export const THEMES = {
  studio:   { label: 'Studio',   group: 'classic', fontDisplay: 'Manrope',        fontBody: 'IBM Plex Sans', bg: '#080C15', surface: '#111A2A', fg: '#E9EEF6', muted: '#8E9AB1', accent: '#88AAFF' },
  graphite: { label: 'Graphite', group: 'classic', fontDisplay: 'Sora',           fontBody: 'IBM Plex Sans', bg: '#101214', surface: '#1A1D21', fg: '#ECEEF0', muted: '#9AA1A9', accent: '#7FC4C9' },
  paper:    { label: 'Paper',    group: 'classic', fontDisplay: 'Source Serif 4', fontBody: 'IBM Plex Sans', bg: '#F4F5F2', surface: '#FFFFFF', fg: '#15202E', muted: '#5A6676', accent: '#2F5BD3' }
};
LIST.forEach(function(T){ THEMES[T.d3.id] = T; });

/* All stored inside the app (src/fonts.js), so every theme works offline. */
export const FONTS = ['Manrope', 'IBM Plex Sans', 'IBM Plex Mono', 'Sora', 'Source Serif 4', 'DM Sans', 'Fraunces', 'Archivo', 'Bricolage Grotesque', 'Cormorant Garamond', 'Libre Baskerville', 'Lora', 'Outfit', 'Playfair Display', 'Plus Jakarta Sans', 'Space Grotesk'];

/* The look and 3D look of a deck's theme (null for the Classic themes). */
export function themeLook(theme){ const p = THEMES[theme.preset]; return p && p.look ? p.look : null; }
export function themeD3(theme){ const p = THEMES[theme.preset]; return p && p.d3 ? p.d3 : null; }
/* Is this deck theme dark? Full themes say so (d3.dark); classic themes (Studio, Graphite, Paper)
   and custom colors are judged by the brightness of the background. Some 3D objects pick a light or
   a dark tone from this (the shield's smoke). */
export function themeIsDark(theme){
  const d3 = themeD3(theme); if (d3) return d3.dark !== false;
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec((theme && theme.bg) || '');
  if (!m) return true;
  const L = (.2126 * parseInt(m[1], 16) + .7152 * parseInt(m[2], 16) + .0722 * parseInt(m[3], 16)) / 255;
  return L < .5;
}
