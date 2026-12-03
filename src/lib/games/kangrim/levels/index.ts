import type { LevelFile } from '../level';
import samhan from './samhan';
import huaxia from './huaxia';
import bukjeok from './bukjeok';
import tobun from './tobun';
import chunchuk from './chunchuk';
import pasa from './pasa';
import bulim from './bulim';
import passes from './passes';
import rivers from './rivers';
import threefold from './threefold';
import mujang from './mujang';
import ocean from './ocean';
import seventy from './seventy';
import flowers from './flowers';
import pond from './pond';
import tree from './tree';
import gate from './gate';

/** The levels in the order of the road west (`KANGRIM_ROAD` in `src/lib/kangrimRoad.ts`), one to a stop. */
export const ROAD_ORDER = ['samhan', 'huaxia', 'bukjeok', 'tobun', 'chunchuk', 'pasa', 'bulim', 'passes', 'rivers', 'threefold', 'mujang', 'ocean', 'seventy', 'flowers', 'pond', 'tree', 'gate'];

export const LEVELS: Record<string, LevelFile> = { samhan, huaxia, bukjeok, tobun, chunchuk, pasa, bulim, passes, rivers, threefold, mujang, ocean, seventy, flowers, pond, tree, gate };
