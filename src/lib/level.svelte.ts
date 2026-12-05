/**
 * The level the whole app runs at: low, medium or high.
 *
 * One setting for everything that costs bandwidth or frame time: how detailed the 3D
 * grounds are, how much is fetched ahead, how large pictures come. Left on Auto it is
 * read from the connection and the device; the reader can pin it from the corner
 * indicator (`LevelSwitch`), and that choice is remembered (localStorage 'kingdom:level').
 *
 * What changes with the level:
 * - 3D grounds (`$lib/stage/quality`): on Low the terrain is a coarser lattice, the water
 *   lies still, and the heavy passes (occlusion, large shadows, extra pixels) are off.
 *   Clothes and objects keep their detail at every level.
 * - Fetching ahead (`data-sveltekit-preload-data`): on Low a page is fetched when its
 *   link is pressed, not when the pointer passes over it.
 * - `html[data-level]` is there for CSS that wants it.
 */
import { browser } from '$app/environment';

export type Level = 'low' | 'medium' | 'high';
export type LevelChoice = Level | 'auto';

export const LEVELS: readonly Level[] = ['low', 'medium', 'high'];

const STORAGE_KEY = 'kingdom:level';
/** The 3D page's own switch, before the level was one setting for the whole app. */
const LEGACY_STAGE_KEY = 'stage-quality';

const isLevel = (v: unknown): v is Level => v === 'low' || v === 'medium' || v === 'high';
const RANK: Record<Level, number> = { low: 0, medium: 1, high: 2 };
const lower = (a: Level, b: Level): Level => (RANK[a] <= RANK[b] ? a : b);

type NetworkInfo = {
	saveData?: boolean;
	effectiveType?: string;
	downlink?: number;
	addEventListener?: (type: 'change', fn: () => void) => void;
};

export type LevelReading = {
	/** What Auto resolves to. */
	level: Level;
	/** Megabits a second: the browser's own estimate, else measured from this page's downloads. */
	mbps: number | null;
	/** The one thing that held the level down, for the indicator's small print. */
	why: 'save-data' | 'slow-network' | 'small-device' | 'no-gpu' | 'phone' | null;
};

/** Megabits a second over this page's own uncached downloads; null when there is too little to judge by. */
function measuredMbps(): number | null {
	let bytes = 0;
	let ms = 0;
	for (const r of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) {
		// cached or opaque responses say nothing about the line
		if (!r.transferSize || r.transferSize < 20_000) continue;
		const span = r.responseEnd - r.responseStart;
		if (span <= 0) continue;
		bytes += r.transferSize;
		ms += span;
	}
	if (bytes < 150_000 || ms < 40) return null;
	return (bytes * 8) / 1_000_000 / (ms / 1000);
}

function hasWebgl(): boolean {
	try {
		const gl = document.createElement('canvas').getContext('webgl2');
		gl?.getExtension('WEBGL_lose_context')?.loseContext();
		return !!gl;
	} catch {
		return false;
	}
}

let gpu: boolean | null = null;

/** Read the connection and the device. Cheap; called at load and whenever the connection changes. */
export function readLevel(): LevelReading {
	if (!browser) return { level: 'medium', mbps: null, why: null };
	const nav = navigator as Navigator & { connection?: NetworkInfo; deviceMemory?: number };
	const net = nav.connection;
	// Safari and Firefox have no connection API: judge by how fast this page's own files came
	const mbps = net?.downlink && net.downlink > 0 ? net.downlink : measuredMbps();

	let level: Level = 'high';
	let why: LevelReading['why'] = null;
	const hold = (to: Level, reason: LevelReading['why']) => {
		if (RANK[to] < RANK[level]) {
			level = to;
			why = reason;
		}
	};

	if (net?.saveData || matchMedia('(prefers-reduced-data: reduce)').matches) hold('low', 'save-data');
	if (net?.effectiveType && /^(slow-2g|2g|3g)$/.test(net.effectiveType)) hold('low', 'slow-network');
	if (mbps != null) {
		if (mbps < 1.5) hold('low', 'slow-network');
		else if (mbps < 5) hold('medium', 'slow-network');
	}

	const memory = nav.deviceMemory;
	const cores = navigator.hardwareConcurrency;
	if ((memory != null && memory <= 2) || (cores != null && cores <= 2)) hold('low', 'small-device');
	else if ((memory != null && memory <= 4) || (cores != null && cores <= 4)) hold('medium', 'small-device');

	// a phone's GPU draws the same pixels on a fraction of the power
	if (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 820) hold('medium', 'phone');

	gpu ??= hasWebgl();
	if (!gpu) hold('low', 'no-gpu');

	return { level, mbps: mbps == null ? null : Math.round(mbps * 10) / 10, why };
}

function savedChoice(): LevelChoice {
	if (!browser) return 'auto';
	try {
		const saved = localStorage.getItem(STORAGE_KEY);
		if (saved === 'auto' || isLevel(saved)) return saved;
		// someone who had set the 3D page's switch by hand keeps what they chose
		const stage = localStorage.getItem(LEGACY_STAGE_KEY);
		if (isLevel(stage) && stage !== 'medium') return stage;
	} catch {
		/* private mode */
	}
	return 'auto';
}

export const levelUi = $state<{ choice: LevelChoice; reading: LevelReading }>({
	choice: 'auto',
	reading: { level: 'medium', mbps: null, why: null }
});

/** The level in force: the reader's pick, else what Auto reads. */
export function currentLevel(): Level {
	return levelUi.choice === 'auto' ? levelUi.reading.level : levelUi.choice;
}

function apply() {
	const level = currentLevel();
	document.documentElement.dataset.level = level;
	// on a weak line, fetch a page when its link is pressed, not whenever the pointer crosses one
	document.body.dataset.sveltekitPreloadData = level === 'low' ? 'tap' : 'hover';
}

export function setLevel(choice: LevelChoice) {
	levelUi.choice = choice;
	if (!browser) return;
	apply();
	try {
		localStorage.setItem(STORAGE_KEY, choice);
	} catch {
		/* private mode: the choice lasts for this visit */
	}
}

let started = false;

/**
 * Start reading the level. Called from the root layout after the page is up, so the
 * server's markup and the first client render agree (both stand at medium until this runs).
 * A page that needs the level in its own mount (the 3D page picks what to build) calls it
 * first: a page mounts before the layout around it. Later calls do nothing.
 */
export function startLevel(): void {
	if (started || !browser) return;
	started = true;
	levelUi.choice = savedChoice();
	const read = () => {
		levelUi.reading = readLevel();
		apply();
	};
	read();
	// by now the page's own files are in, and say more about the line than the first read could
	setTimeout(read, 4000);
	const net = (navigator as Navigator & { connection?: NetworkInfo }).connection;
	net?.addEventListener?.('change', read);
}

/** The lower of the level in force and `cap`: for a scene that is heavy even on a strong device. */
export function levelUpTo(cap: Level): Level {
	return lower(currentLevel(), cap);
}
