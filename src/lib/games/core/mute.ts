/**
 * Whether sound starts off, and where the speaker's setting is kept. The games' sound (`audio.ts`)
 * and the walk both ask here, so neither has to load the other.
 *
 * A player's choice stays on the device. On the dev server many sessions test games at once, each in
 * a pane of its own, and none of them should be heard: there sound starts off, and turning it on with
 * the speaker lasts only as long as the tab. `?sound=1` in the address turns it on, `?sound=0` off.
 */

export const MUTE_KEY = 'kfa.games.muted';

/** Where the speaker's setting is kept: the device for players, the tab on the dev server. */
export function muteStore(): Storage | null {
	try {
		return import.meta.env.DEV ? sessionStorage : localStorage;
	} catch {
		return null; // private mode, or no page
	}
}

/** The address first, then the kept setting, then on for players and off on the dev server. */
export function startsMuted(): boolean {
	try {
		const asked = new URLSearchParams(location.search).get('sound');
		if (asked === '1' || asked === '0') return asked === '0';
		const kept = muteStore()?.getItem(MUTE_KEY);
		if (kept === '1' || kept === '0') return kept === '1';
	} catch {
		/* private mode, or no page */
	}
	return !!import.meta.env.DEV;
}
