/* Every 3D scene, by key, and how long each one loops (seconds) and where it comes to rest
   (a fraction of the loop). The deck plays each scene PLAYS times, then settles. */
import { buildHub } from './hub.js';
import { buildCover } from './cover.js';
import { buildStages } from './stages.js';
import { buildException } from './exception.js';
import { buildProduct } from './product.js';
import { buildAdapt } from './adapt.js';
import { buildFin } from './fin.js';

export const BUILDERS = { hub: buildHub, cover: buildCover, stages: buildStages, exception: buildException, product: buildProduct, adapt: buildAdapt, fin: buildFin };
export const PLAYBACK = { cover: [6, 1], stages: [7, .8], exception: [5, 1], product: [8, .74], adapt: [10.8, 1], fin: [8, 1] };
