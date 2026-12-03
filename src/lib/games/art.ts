/**
 * Key art for every game: the tile on its shelf, the wide backdrop behind it when it is featured,
 * and the loading screen. All of it is the chronicle's own painting, already in `static/`, chosen
 * for what each game is about. Kept apart from each game's `meta.ts` so the art can be changed
 * without touching a game.
 *
 * Starred stills (`src/lib/data/image-stars.json`) may be shown here; they are never moved or edited.
 */

export type GameArt = {
	/** The tile on a shelf, cut to 16:9. */
	tile: string;
	/** Where the tile's cut is centred (CSS `object-position`). */
	tileAt?: string;
	/** The wide painting behind the featured game and the loading screen. */
	hero: string;
	heroAt?: string;
};

export const ART: Record<string, GameArt> = {
	// three armoured captains by a brazier: the fighters, waiting their turn
	arena: { tile: '/cpt_greatheroes.jpg', hero: '/cpt_greatheroes.jpg', heroAt: '50% 40%' },
	// Gyebek in his red general's armour; the wall fort with its lamps lit at dusk
	brawl: { tile: '/ch_gyebek_general.png', tileAt: '50% 20%', hero: '/pl_radiance_fortress.png', heroAt: '50% 45%' },
	// Yushin rides against the moon; Wolseong, the Moon Fortress, from above
	sword: { tile: '/album_yushin.png', tileAt: '50% 52%', hero: '/pl_moon_palace.png', heroAt: '50% 55%' },
	// a Silla ship under sail on open water
	ship: { tile: '/ship_silla.png', hero: '/ship_silla.png', heroAt: '50% 62%' },
	// the five dragons in harness on Heaven's white; Haemosu among the clouds
	chariot: { tile: '/obj_haemosu_chariot.png', hero: '/pantheon-cloud-chariot.jpg', heroAt: '50% 45%' },
	// the reaper on the Dead's black; the crossroads of seventy-eight paths that Kangrim must read
	kangrim: { tile: '/ch_kangrim.png', tileAt: '50% 24%', hero: '/pl_seventy_eight_paths.jpg', heroAt: '50% 55%' },
	// Haewonmek with his sword; a reaper reading the ledger of names
	mission: { tile: '/ch_haewonmek.png', tileAt: '50% 22%', hero: '/img_kangrim_ledger.png', heroAt: '50% 35%' },
	// the Western Flower Field
	flowers: { tile: '/pl_western_flower_field.png', tileAt: '50% 75%', hero: '/pl_western_flower_field.png', heroAt: '50% 70%' },
	// Jumong with his bow; the archers in the wood
	jumong: { tile: '/album_jumong.png', tileAt: '50% 40%', hero: '/img_jumong_arrow_split.png', heroAt: '50% 40%' },
	// Yeon Gesomun armed; his five crow blades
	revolt: { tile: '/ch_yeon_gesomun.png', tileAt: '50% 20%', hero: '/cpt_crowblades.jpg' },
	// a defender on the snowy wall above the Tang host
	ansi: { tile: '/img_ansi_siege.png', tileAt: '50% 40%', hero: '/img_ansi_siege.png', heroAt: '50% 35%' },
	// the gods in the clouds; the pavilion on its islet where the three rivers meet
	pavilion: { tile: '/grp_pantheon.jpg', hero: '/pl_three_realms_pavillion.png', heroAt: '50% 62%' },
	// the Yeon fortress in snow, the first month
	yut: { tile: '/pl_yeon_fortress.png', hero: '/pl_yeon_fortress.png', heroAt: '50% 45%' },
	// Chunchu in red across from the emperor in yellow
	baduk: { tile: '/cpt_sillatang.jpg', hero: '/cpt_sillatang.jpg', heroAt: '50% 40%' },
	// a rider of the hwarang at full swing
	gyuku: { tile: '/cpt_gyuku.jpg', hero: '/cpt_gyuku.jpg', heroAt: '50% 40%' }
};

/** A game's art, if it has any. */
export function artFor(id: string): GameArt | undefined {
	return ART[id];
}
