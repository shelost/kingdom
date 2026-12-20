// Types for the server code that imports scripts/visual-canon.mjs (the Kling packets), so the
// type check reads this instead of the untyped script.
export const CANON: Record<string, any>;
export function hexFor(id: string): string | undefined;
export function buildCanon(
	ids: string[],
	opts?: { year?: number; battle?: boolean; sword?: boolean; mounted?: boolean; flags?: boolean; hat?: boolean }
): { refs: string[]; text: string };
