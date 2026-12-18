import type { HallSpec } from './hall';

/**
 * Which Blender model stands in for a palace hall (scripts/blender/wolseong-halls.py, kit walkhall.py).
 * Halls that share a spec share one glb: the three court gates, the two side halls of Jowonjeon, every
 * office of one roof. The id is read from the hall's name and spec, and `dump-wolseong.mjs` writes the
 * spec of each id for Blender with this same function, so the two cannot drift apart.
 * Null: no model (the rampart gates have their own, see palace.ts).
 */
export function hallGlbId(name: string, spec: HallSpec): string | null {
	if (/^gate-(west|south|east)$/.test(name)) return null;
	if (name === 'jowon-gate') return 'wolseong-gate-royal';
	if (/^(inner|scribes|store)-gate$/.test(name)) return 'wolseong-gate-court';
	if (/^office-gate\d+$/.test(name)) return 'wolseong-gate-office';
	if (/^jowon-side/.test(name)) return 'wolseong-jowon-side';
	if (/^office-side\d+$/.test(name)) return 'wolseong-office-side';
	if (/^office\d+$/.test(name)) return `wolseong-office-${spec.roof ?? 'hip'}${spec.chimi ? '-chimi' : ''}`;
	return `wolseong-${name}`;
}

export const hallGlbPath = (id: string): string => `/models/scenes/${id}.glb`;
