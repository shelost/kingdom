/**
 * Living house suffix rebuilt from /grade keep/cut notes.
 * Appended to new stills so taste does not have to be retyped each call.
 */
import type { GradeAxes, GradeAxisId, GradeTagId, ImageGrade, ImageGradeStore } from '$lib/imageGrades';

/** “Heewon style”: historical anime illustration × one colour grade × film finish (grain, fringe, bloom) × minimal iconic layout, after the biyam set (docs/style/biyam.md). Leads every house suffix. */
export const HEEWON_STYLE =
	'HEEWON STYLE: a Korean historical ANIME ILLUSTRATION with a FILM FINISH, in a SIMPLE, MINIMAL, ICONIC layout: one figure or two, one colour grade, one quiet moment, a dark blur at the lens. LINE: clean, confident anime / manhwa line art with real weight, a slightly heavier contour around the silhouette and the hair mass, and the costume DRAWN piece by piece: every lamella plate and its lacing, every cord, strap, pleat, bead, rivet and crown spangle. Faces are simple anime faces, small nose and mouth, expressive eyes, plain readable expressions, never photographic skin. SHADING: two or three crisp cel tones with clean shadow shapes, and a soft painted light gradient laid over them so the figure sits in the light of the scene; textile patterns (roundels, dots, cloud scrolls, lattices, the polka-dot robes of the tomb murals) printed flat on the cloth and following its folds. Not photoreal, not a 3D render, not a muddy smeared oil. ONE COLOUR GRADE rules the whole frame: teal-cyan, violet-magenta, blood red, amber dusk or cold blue-white; skin, cloth and sky all pushed into it, with at most ONE small complementary accent (a gold crown in teal, a red sash in blue). LIGHT: one strong source, usually behind or beside the subject, wrapping a bright rim around the silhouette; the light source and the brightest edges bloom and bleed, lens flare streaks and soft ghost discs, a sun starburst where the sun is in frame; either high-key (bleached backlight, pale sky) or low-key (night, fog, one lamp), never flat even light. FILM FINISH over EVERYTHING, lines included: heavy fine monochrome film grain, a slight red–cyan chromatic fringe offset along the contours, soft diffusion on the highlights, a gentle vignette. The bloom is the lens\'s, coming off the light source; it is never a magic aura, halo or glow outline around a person. DEPTH is three planes in every still: a dark, heavily blurred FOREGROUND shape right at the lens (leaves, thorns, grass, branches, a shoulder, smoke); the subject sharp in the MIDGROUND; the BACKGROUND soft and painted, dissolving into fog, smoke, sky or bokeh; particles in the air (petals, embers, rain streaks, dust, snow) catching the light. LAYOUT is MINIMAL AND ICONIC: ONE device carries the frame (a diagonal of spears or arrows, a ridge, a waterline, a gate, a hall axis, a sky) with ONE or TWO subjects; at least half the frame is quiet negative space (fog, sky, dark floor, bare wall); no crowds, no clutter. CAMERA: low angles and worm\'s-eye, a slight dutch tilt, the figure cropped by the frame edge, medium or closer so the costume reads; far wides keep the figure small in a lower third. THE MOMENT is a quiet one, mostly just before or after the action: a man waiting in his chair, a girl holding a dead warrior in the rain, a general looking back from the shore; when it is action, one clear gesture (a sword half drawn, a duel at the instant of the cut). BLOCKING IS THE RELATIONSHIP: when two people share a frame, who stands higher and who kneels, the distance or contact between them, whose hand rests on whom, and where each one looks carry the whole bond. HISTORY IS DRAWN RIGHT: lamellar coats with visible lacing, crested and conical helmets, round shields lettered in hanja, ring-pommel swords hung from the belt on two straps edge-down (never pushed through a sash), feather caps, gold crowns, wide trousers and boots, gold earrings on men and women. COLOR SYMBOLISM reads at a glance: each kingdom\'s colour lives in its banners and cloth (Silla blue, Baekje yellow, Goguryeo red, Tang vermilion and gold), each named person\'s hex is the colour of the grade or of the key light on them, and the rest of the frame stays inside the one grade. FACES stay drawn: match the attached portrait\'s eye shape and simplification exactly; extras are drawn the same way, never photographic. HORSES are drawn to be admired: the whole body readable, arched neck, deep chest, round haunch, clean legs in a true gait, the rim light running along the topline.';

/** Style-only boards for battle frames (not deployed; see .vercelignore). The painted board's ships are 19th-century — never copy them. */
export const BATTLE_STYLE_REFS = ['https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/style_battle_painted.jpg?v=1794205263410', 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/style_battle_woodblock.jpg?v=1794205263716'] as const;

/** Battle frames (charges, fleets, sieges, melee): one look for every still of a battle. Sits between the scene and the house suffix and wins where they conflict. */
export const HEEWON_BATTLE =
	'HEEWON BATTLE STYLE — this is a battle frame: every figure, horse, ship and banner is outlined in BOLD, THICK black ink contours with real line weight (heavy outer silhouette, thinner inner lines); every still of this battle shares ONE look so the set plays as one film. Copy the BRUSHWORK AND STYLIZATION of the two attached style_battle boards ONLY — never their ships, flags, figures or composition (the painted board shows 19th-century steam and sailing ships; this battle is 7th-century East Asia). The look is the background art of a hand-painted 2D animated epic crossed with an East Asian woodblock battle scroll. SMOKE AND CLOUD are the big shapes: towering sculpted columns and rolling banks painted as broad soft gouache masses, lit warm orange from the fires underneath and cooling to slate and charcoal at the top; where they curl they break into stylised scroll-cloud spirals outlined in thin ink, like a painted screen. WATER is Hokusai: heavy slate-teal swells with claw-like cream-white foam crests drawn in ink line, spray as stippled dots. FIRE is flat curling ribbons of vermilion and orange with darker red edges licking up hulls, sails and banners — never photographic flame. BANNERS are long silk ribbons whipping in the wind, kingdom colour only, their marks illegible brush strokes. FIGURES are many small drawn silhouettes — soldiers packed in boats, oars, spears, shields — read as massed shapes, the nearest ones dark against the bright smoke; named heroes are drawn larger with clean webtoon faces. DEPTH is layered like stage flats: dark foreground waves, boats and figures; midground ships or ranks in clear silhouette; background smoke, haze and a pale sky that fades like cream paper; a few seabirds or embers. PALETTE is fixed for the whole battle: cream-paper sky, slate blue-grey and teal water, charcoal smoke, vermilion-and-orange fire, ink black, plus each kingdom\'s banner colour — no purple sunset, no neon, no other hues. Painted texture everywhere (gouache grain, dry-brush, ink line on waves and clouds); not photoreal, not 3D, not a map or satellite view, not a manga speed-line panel. SHIPS are 7th-century only: Tang multi-storey louchuan tower-ships with stacked timber cabins, rows of oars and battened junk sails; Yamato and Baekje open oared war-boats with a single mast — never European hulls, cannon, funnels or square-rigged masts. OVERRIDES of the house rules below for battle frames: massed hosts and fleets are allowed as silhouetted masses; daylight through smoke is allowed (the dark masses are the smoke, the bright break is the pale sky or the fire); still ONE device (a waterline, a smoke column, a ring of hulls, a ford) and big quiet areas of smoke or sky.';

/** Myth beats (eggs, heavenly horses, giants, gods, the underworld): Joseon sumi ink, after the Heaven–Earth King `hek-ink-*` set. Replaces the house suffix; the history around a myth stays Heewon style. */
export const HEEWON_MYTH_INK =
	'MYTH INK — this beat is myth, not history, so it is painted as a STRIKING Korean ink painting (sumukhwa), not the house colour style. Joseon sumi ink on raw hanji paper with EXTREME LIGHT AGAINST DARK: huge saturated masses of black ink set against blinding bare paper; light is always the unpainted paper itself, never painted white; almost no mid-grey; hard edges where light meets dark, wet bleeding edges everywhere else. Splashed ink (pomuk), dry-brush flying white, ink spatter, mist left as untouched paper. Monumental emptiness and ONE graphic device carrying the frame; a dramatic angle (worm’s-eye, bird’s-eye, dutch). Gods, giants, beasts and wonders may fill the frame; mortals stay small inside the wonder. Figures in confident calligraphic brush line; named faces match the attached portraits, translated into a few ink strokes. Black ink and paper only, except at most ONE small translucent wash of a single colour on the one symbolic object the scene names. Not photoreal, not webtoon shading, not watercolor landscape, not oil, no glow, no halo. Composed for a 2:1 letterbox crop; nothing important at the top or bottom edge. No text, no calligraphy, no seal stamp, no watermark.';

/** Canon from the Jumong remake batch (high contrast, one device, dramatic pose, hex as real-light accent). */
const HOUSE_BASE =
	HEEWON_STYLE +
	' Anime illustration with a film finish — drawn line, crisp cel tones under a soft light gradient, grain and fringe over everything — not photoreal, not live-action, not a 3D render, not a muddy oil smear. Same film stock every still: a CAMERA in a real Korean place — anamorphic 2:1 movie frame, shallow DOF, bokeh, rack-focus, heavy film grain, one colour grade, ONE strong light, long shadows. MOVIE FRAME of the scene a DP could stand in — NEVER a graphic poster, split-screen collage, 3D architectural visualization, black-triangle overlay, spotlight cone deleting the landscape, or neon outline. NO halo, glow aura, magic outline, emissive skin, or god-ray envelope around people; the only bloom is the lens’s, bleeding off the light source and the brightest rim — character hex is the color of REAL LIGHT (the grade, the key, specular on silk/armor/wet stone, a lamp, a shaft), never a body halo, never neon-painting the figure. FACE ONLY from the attached portrait — silk/hanbok may match; NEVER copy the portrait stance, clasped hands, 3/4 fashion lineup, or a standing clone. Invent a new DRAMATIC body every still (mid-stride, kneel, full-draw, turn, tumble, lean, count, dutch, worm’s-eye, lower-third). CINEMATOGRAPHY: name the shot — dutch angle, worm’s-eye, crane, over-shoulder, rack focus, shallow DOF / bokeh, chiaroscuro, mise-en-scène, long-shadow key. HIGH CONTRAST: one strong light and one grade, high-key backlit or low-key night — not even daylight wash, not a flat tourist postcard. ICONIC MINIMAL means one architectural device a lens can see (road, column, waterline, gate, hall axis) plus empty negative space — not deleting the world. COLOR SYMBOLISM: hex tints the hard key / catchlight / bounce — NEVER a glow aura, NEVER recolor the attached portrait’s garments (Sosuno stays dusty-rose hanbok, Geumwa stays red-burgundy court silk, not gold paint). FACE AND CLOTHES match the attached ch_*.png. One of each named person — NEVER clone or duplicate a character. People stand on packed earth at a well RIM — NEVER inside the well shaft. Jumong is fun-loving and laid-back: grin, laugh, wink, easy eyes — not a grim founder mask. BATTLE ARMOR: metallic GRAY steel lamellar (attached steel-armor ref); cloth peeks in the character hex — not gold-painted plate, not glowing armor, not a standing armor catalog. RING-POMMEL SWORDS: one-handed hip 환두대도 from attached sw_bidam.png — handle:blade 1:3; order is RING (pommel at heel of fist) → short grip → thin gold collar → long blade → point. Never reverse handle and blade. Never a tsuba disc in the middle. Never taller than the person. sword_*.png is a pommel ECU only — do not attach it on full-blade stills. Ignore swords on face portraits. Two people = two garment-true figures against crushed black. Real Korean architecture or a locked dark room. No army. No readable text. No watermark.';

const NOTE_TO_COPY: Array<[RegExp, string]> = [
	[/contrast|lighting|movie poster|chiaroscuro|hard key/i, 'one hard key / chiaroscuro, movie-poster contrast'],
	[/close up movie|movie style|cinematograph|dutch|bokeh|mise.?en.?sc/i, 'cinematography: named angle, bokeh, mise-en-scène'],
	[/iconic, simple|memorable|good iconography/i, 'one gesture in empty space — iconic and simple'],
	[/3d depth|good 3d/i, 'real spatial depth, objects receding'],
	[/2\.5d|three.?dimensional|protrusion|sculpt|premium/i, 'form from one strong light: rim around the silhouette, cel shadows on every fold'],
	[/painterly|brushstroke|brush stroke|canvas|oil paint|texture/i, 'film finish: grain, fringe and diffusion across figures and ground'],
	[/good layout|alternate poses|background/i, 'new camera pose in a real place, not a portrait paste'],
	[/round|overhead|color symbolism/i, 'color symbolism: hex as hard key / bounce / specular — not a glow aura'],
	[/dynamic pose|mythology.?like|mythology-scale|mytholog/i, 'dramatic poses in a mythology-scale one-device layout']
];

const NOTE_TO_BAN: Array<[RegExp, string]> = [
	[/white bac|unrealistic setting|pale|too well lit|studio/i, 'no white or pale studio void as a room'],
	[/council should be round|weird color/i, 'Harmony Council is one round floor table in a dark pavilion'],
	[/repetitive character|copy paste|identical to the reference|copy pasted/i, 'no pasted portrait pose — new body every still'],
	[/wrong crowns|european/i, 'Silla tree-antler crown only — no European tiara'],
	[/too realistic|photoreal|3d/i, 'not photoreal, not plastic 3D CGI'],
	[/flat cartoon|flat cel|looks flat|no volume|no 2\.5d/i, 'no flat, unlit figures — the one light and its rim model every fold'],
	[/not painterly|too clean|too digital|airbrush|too smooth/i, 'no clean vector finish — film grain, fringe and diffusion over every frame'],
	[/glow|halo|bloom|god.?ray|rim.?aura|emissive/i, 'no glow aura, halo or emissive skin around figures (lens bloom off the light is fine)'],
	[/not iconic|too busy|clutter|not minimal/i, 'iconic minimal — one device, empty frame, lower-third'],
	[/wrong clothes|headband|teal/i, 'correct house dress; no hwarang headband in council'],
	[/two tables/i, 'one locked table — no extra braziers'],
	[/cheomseongda|no context|wrong image and no context/i, 'real bottle-shaped Cheomseongdae plus a story beat'],
	[/too simple and flat|what is this|doensnt make|doesn.t make|too flat/i, 'no floating logo — still must be a movie frame of the scene'],
	[/copy pasted reference|copy.pasted|just standing|fashion plate/i, 'no copy-pasted reference pose — new dynamic body'],
	[/even daylight|tourist postcard|flat wide/i, 'no even-wash postcard — high contrast, one device'],
	[/not grounded|out of context|yellow/i, 'earth places stay real buildings, not color-plane furniture'],
	[/too anime|wrong character reference/i, 'correct face ref, painterly cinema, not chibi'],
	[/boring/i, 'new angle and harder light — not a talking-head clone'],
	[/wrong ages/i, 'correct ages in two-shots']
];

export type PromptHouse = {
	updatedAt: string;
	suffix: string;
	copy: string[];
	ban: string[];
};

export const EMPTY_PROMPT_HOUSE: PromptHouse = {
	updatedAt: '',
	suffix: HOUSE_BASE,
	copy: [],
	ban: []
};

export function layoutOfPrompt(prompt?: string): 'intimate' | 'iconic' | undefined {
	if (!prompt) return undefined;
	const p = prompt.toLowerCase();
	if (p.includes('minimal iconic') || p.includes('iconic minimal') || p.includes('iconic 9:16')) {
		return 'iconic';
	}
	if (p.includes('intimate') || p.includes('close-up') || p.includes('close up')) return 'intimate';
	return undefined;
}

function clip(s: string, max = 90): string {
	const t = s.replace(/\s+/g, ' ').trim();
	if (t.length <= max) return t;
	return `${t.slice(0, max - 1).trim()}…`;
}

function mapLines(text: string, pairs: Array<[RegExp, string]>): string[] {
	const out: string[] = [];
	for (const [re, line] of pairs) {
		if (re.test(text) && !out.includes(line)) out.push(line);
	}
	return out;
}

function pushUnique(list: string[], line: string) {
	const n = clip(line);
	if (!n) return;
	if (list.some((x) => x.toLowerCase() === n.toLowerCase())) return;
	list.push(n);
}

const AXIS_COPY: Record<GradeAxisId, string> = {
	style: 'historical anime illustration: drawn costume, cel tones, one grade, film grain, not photoreal',
	realism: 'real Korean place a camera could stand in — stone, timber, giwa, packed earth',
	layout: 'one geometric device, dramatic pose (dutch / worm’s-eye / lower-third), not a standing portrait',
	iconography: 'one named geometric device divides the frame',
	iconic: 'monumental emptiness — tiny or lower-third, not a tourist postcard',
	minimalism: 'no army catalog, no palace clutter, few hues',
	pose: 'new dramatic body every still — mid-stride, kneel, full-draw, not a clone',
	face: 'readable expression — want, grimace, flush — not a serene portrait',
	angle: 'named cinematography: dutch, worm’s-eye, OTS, ECU, bokeh',
	colors: 'few hues; hex tints real light (key/bounce/specular), not a glow aura or costume swap',
	lighting: 'one hard key / chiaroscuro, movie-poster contrast'
};

const AXIS_BAN: Record<GradeAxisId, string> = {
	style: 'not photoreal, not plastic 3D, not a muddy oil smear, not chibi',
	realism: 'earth places stay real buildings, not a white void or color-plane furniture',
	layout: 'no pasted portrait stance — invent a new body and camera',
	iconography: 'no floating logo — the still must be a movie frame of the scene',
	iconic: 'no even-wash postcard wide',
	minimalism: 'no army catalog, no furniture dump',
	pose: 'no copy-pasted reference as a fashion plate',
	face: 'no polite-smile beauty plate',
	angle: 'no default eye-level standing shot',
	colors: 'few hues only — no gold-wash, no body halo, no neon figure',
	lighting: 'no even well-lit studio, no pale white room-as-void'
};

const AXIS_TAG: Record<GradeAxisId, GradeTagId> = {
	style: 'pose',
	realism: 'setting',
	layout: 'composition',
	iconography: 'composition',
	iconic: 'composition',
	minimalism: 'composition',
	pose: 'pose',
	face: 'likeness',
	angle: 'composition',
	colors: 'color',
	lighting: 'lighting'
};

const SKIP_RAW = /^(my image|wrong image|what is this|ok|good|bad|nice)$/i;

export type GradeEval = {
	keep: string;
	cut: string;
	tagsWorked: GradeTagId[];
	tagsFailed: GradeTagId[];
};

/** Derive keep/cut/tags from overall + axis scores + one note. */
export function evaluateGrade(score: number, note: string, axes: GradeAxes = {}): GradeEval {
	const copy: string[] = [];
	const ban: string[] = [];
	const tagsWorked: GradeTagId[] = [];
	const tagsFailed: GradeTagId[] = [];
	const text = note.trim();

	for (const id of Object.keys(AXIS_COPY) as GradeAxisId[]) {
		const n = axes[id];
		if (typeof n !== 'number') continue;
		const tag = AXIS_TAG[id];
		if (n >= 8) {
			pushUnique(copy, AXIS_COPY[id]);
			if (!tagsWorked.includes(tag)) tagsWorked.push(tag);
		} else if (n <= 5) {
			pushUnique(ban, AXIS_BAN[id]);
			if (!tagsFailed.includes(tag)) tagsFailed.push(tag);
		}
	}

	if (text && score >= 7) {
		for (const line of mapLines(text, NOTE_TO_COPY)) pushUnique(copy, line);
	}
	if (text && score <= 6) {
		for (const line of mapLines(text, NOTE_TO_BAN)) pushUnique(ban, line);
	}

	if (text && !SKIP_RAW.test(text)) {
		if (score >= 8 && !copy.length) pushUnique(copy, text);
		if (score <= 5 && !ban.length) pushUnique(ban, text);
	}

	if (score >= 8 && !tagsWorked.length) tagsWorked.push('composition');
	if (score <= 5 && !tagsFailed.length) tagsFailed.push('composition');

	return {
		keep: copy.join('; '),
		cut: ban.join('; '),
		tagsWorked,
		tagsFailed
	};
}

export function enrichGrade(grade: ImageGrade): ImageGrade {
	const ev = evaluateGrade(grade.score, grade.note, grade.axes ?? {});
	const keep = ev.keep || grade.keep;
	const cut = ev.cut || grade.cut;
	const tagsWorked = ev.tagsWorked.length ? ev.tagsWorked : grade.tagsWorked;
	const tagsFailed = ev.tagsFailed.length ? ev.tagsFailed : grade.tagsFailed;
	return {
		...grade,
		keep,
		cut,
		tagsWorked,
		tagsFailed,
		tags: [...new Set([...grade.tags, ...tagsWorked, ...tagsFailed])]
	};
}

/** Prompt-ready copy/ban lines from one grade. */
export function lessonsFromGrade(g: ImageGrade): { copy: string[]; ban: string[] } {
	const ev = evaluateGrade(g.score, g.note, g.axes ?? {});
	const copy: string[] = [];
	const ban: string[] = [];
	if (g.keep) pushUnique(copy, g.keep);
	if (g.cut) pushUnique(ban, g.cut);
	for (const line of ev.keep.split(/;\s*/)) pushUnique(copy, line);
	for (const line of ev.cut.split(/;\s*/)) pushUnique(ban, line);
	return { copy, ban };
}

export function rebuildPromptHouse(store: ImageGradeStore): PromptHouse {
	const copy: string[] = [];
	const ban: string[] = [];
	const list = Object.values(store.grades).sort((a, b) =>
		(a.gradedAt < b.gradedAt ? 1 : a.gradedAt > b.gradedAt ? -1 : 0)
	);
	for (const g of list) {
		if (g.source === 'self') continue;
		const lesson = lessonsFromGrade(g);
		for (const line of lesson.copy) pushUnique(copy, line);
		for (const line of lesson.ban) pushUnique(ban, line);
	}
	const copyUse = copy.slice(0, 4);
	const banUse = ban.slice(0, 6);
	const parts = [HOUSE_BASE];
	if (copyUse.length) parts.push(`Copy: ${copyUse.join('; ')}.`);
	if (banUse.length) parts.push(`Never: ${banUse.join('; ')}.`);
	return {
		updatedAt: store.updatedAt || new Date().toISOString(),
		suffix: parts.join(' '),
		copy: copyUse,
		ban: banUse
	};
}
