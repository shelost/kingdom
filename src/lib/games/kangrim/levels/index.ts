import type { LevelFile } from '../level';
import { CHAPTERS } from '../road';
import samhan from './samhan';
import huaxia from './huaxia';
import bukjeok from './bukjeok';
import tobun from './tobun';
import chunchuk from './chunchuk';
import pasa from './pasa';
import bulim from './bulim';
import pond1 from './pond1';
import passes from './passes';
import rivers from './rivers';
import threefold from './threefold';
import mujang from './mujang';
import flowers from './flowers';
import pond from './pond';
import seventy from './seventy';
import tree from './tree';
import gate from './gate';

/** One level to a stop of the road (`road.ts`), by id. */
export const LEVELS: Record<string, LevelFile> = { samhan, huaxia, bukjeok, tobun, chunchuk, pasa, bulim, pond1, passes, rivers, threefold, mujang, flowers, pond, seventy, tree, gate };

/** The stops in the order they are played. */
export const ROAD_ORDER = CHAPTERS.map((ch) => ch.id);
