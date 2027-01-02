/** Where each name comes from: the lines still listed in `data/name-origins.json`, and those in an entry's own page. */
import LISTED_HERE from '$lib/data/name-origins.json';
import WORLD_ORIGINS from '$world/wiki/etymology';
import type { NameEtymology } from '$lib/personNames';

export const NAME_ORIGINS: Record<string, NameEtymology> = { ...(LISTED_HERE as Record<string, NameEtymology>), ...WORLD_ORIGINS };
