/** Where each name comes from, by entry id, from the entry's own page (`## Where the name comes from`). */
import WORLD_ORIGINS from '$world/wiki/etymology';
import type { NameEtymology } from '$lib/personNames';

export const NAME_ORIGINS: Record<string, NameEtymology> = WORLD_ORIGINS ?? {};
