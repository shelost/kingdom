/**
 * The light half of the reader state: language, mode, view scope and the live
 * line, with no story data behind it. Every page's chrome (language switch,
 * the guide, the Intimate toggle) imports this; only the chronicle pulls in
 * `reading.svelte.ts`, which re-exports it alongside the story-aware helpers.
 */
import { browser } from '$app/environment';
import { scriptUi } from '$lib/scriptUi.svelte';

const KEEP_SCROLL_KEY = 'kingdom:keep-scroll';

type KeptScroll = { href: string; y: number; t: number };

/** Persist Y so a Vite remount after cue-delete does not jump to the episode head. */
export function rememberReadingScroll() {
	if (!browser) return;
	try {
		const kept: KeptScroll = {
			href: `${location.pathname}${location.search}`,
			y: window.scrollY,
			t: Date.now()
		};
		sessionStorage.setItem(KEEP_SCROLL_KEY, JSON.stringify(kept));
	} catch {
		/* private mode */
	}
}

export function readKeptScroll(): KeptScroll | null {
	if (!browser) return null;
	try {
		const raw = sessionStorage.getItem(KEEP_SCROLL_KEY);
		if (!raw) return null;
		const kept = JSON.parse(raw) as KeptScroll;
		if (!kept || typeof kept.y !== 'number' || typeof kept.href !== 'string') return null;
		if (Date.now() - kept.t > 15_000) return null;
		if (kept.href !== `${location.pathname}${location.search}`) return null;
		return kept;
	} catch {
		return null;
	}
}

/** Restore a remembered Y. Returns true when applied. */
export function restoreKeptReadingScroll(): boolean {
	const kept = readKeptScroll();
	if (!kept) return false;
	try {
		sessionStorage.removeItem(KEEP_SCROLL_KEY);
	} catch {
		/* ignore */
	}
	window.scrollTo(0, kept.y);
	window.dispatchEvent(new Event('scroll'));
	return true;
}

export type Lang = 'both' | 'en' | 'ko';

/** One language control, on every page. */
export const LANGS: { id: Lang; label: string; hint: string }[] = [
	{ id: 'both', label: 'A/한', hint: 'Show everything' },
	{ id: 'en', label: 'EN', hint: 'English' },
	{ id: 'ko', label: '한', hint: 'Korean' }
];

/**
 * script     = scroll layout without speaker plate
 * immersion  = VN/game speaker plate over the reading column
 * cinema     = viewport grid: letterboxed scene, script rail, character, dialogue
 * screenplay = print-ready courier script, text only
 * storyboard = numbered animation boards: still, description, dialogue
 */
export type ReadMode = 'script' | 'immersion' | 'cinema' | 'screenplay' | 'storyboard';

/** full = continuous story; episodes = one entry at a time (default) */
export type ViewScope = 'full' | 'episodes';

/** URL: `?ep=jumong` (title slug). Legacy `?view=episodes` still accepted. */
export const VIEW_QUERY = 'view';
export const EP_QUERY = 'ep';

export const reading = $state({
	/** true while a flashback (whole entry or inline) is under the reading line */
	flash: false,
	/** track name of the entry being read, if it declares one */
	music: null as string | null,
	/** place id of the entry being read — drives the corner map */
	place: null as string | null,
	/** story year of the entry in the reading band — drives life-stage faces */
	year: null as number | null,
	/** id of the entry in the reading band ("chapterId-slug") — drives episode packaging */
	entryId: null as string | null,
	/** DOM id of the scene header in the reading band, when the entry has scenes */
	sceneId: null as string | null,
	/** 0…1 — how far the reading band has travelled through that entry */
	entryProgress: 0,
	/** person id of the dialogue currently in the reading band (immersion) */
	speaker: null as string | null,
	/** optional life-stage id pinned by the live dialogue block (`PersonStage.id`) */
	look: null as string | null,
	/** plain-text lines for the featured Pokémon-style dialogue box */
	linesKo: [] as string[],
	linesEn: [] as string[],
	/** Tang / Chinese native + pinyin (subtitle layers) */
	linesZh: [] as string[],
	linesZhLatn: [] as string[],
	/** Yamato / Japanese native + Hepburn romaji (subtitle layers) */
	linesJa: [] as string[],
	linesJaLatn: [] as string[],
	/** Mohe speech in romanized Manchu (subtitle layer) */
	linesMnc: [] as string[],
	lang: 'en' as Lang,
	/** Script from first paint. Switching mid-session still persists. */
	mode: 'script' as ReadMode,
	/** Episodes by default — one entry mounted, far fewer cue fetches. */
	viewScope: 'episodes' as ViewScope,
	/** Flat index into `episodes` when viewScope === 'episodes'. */
	episodeIndex: 0
});

/* The reading *band*: an element counts as "being read" while any part of it
   sits in the upper-middle of the viewport. Shared with activateDialogue so a
   clicked line lands exactly where the watcher would have picked it up. */

export function persistMode(m: ReadMode) {
	try {
		localStorage.setItem('kingdom:mode', m);
	} catch {
		/* private mode */
	}
}

export function persistViewScope(s: ViewScope) {
	try {
		localStorage.setItem('kingdom:view', s);
	} catch {
		/* private mode */
	}
}

/**
 * Mirror the mode onto <html>.
 *
 * `is-stage` is worn by every mode that puts a live speaker on a stage
 * (immersion and cinema), so the shared dialogue behaviour — dimmed script
 * lines, a lit live line, clickable dialogue — is written once.
 */
export function applyModeClasses(m: ReadMode) {
	const root = document.documentElement.classList;
	root.toggle('is-immersion', m === 'immersion');
	root.toggle('is-cinema', m === 'cinema');
	root.toggle('is-screenplay', m === 'screenplay');
	root.toggle('is-storyboard', m === 'storyboard');
	root.toggle('is-stage', m === 'immersion' || m === 'cinema');
	if (m !== 'cinema') root.remove('is-cinema-peek');
}

/** Modes that put the live line on a stage — immersion's plate, cinema's strip. */
export function isStageMode(m: ReadMode = reading.mode) {
	return m === 'immersion' || m === 'cinema';
}

/** Print script and storyboard. Neither is a stage and neither uses the manuscript column. */
export function isDocumentMode(m: ReadMode = reading.mode) {
	return m === 'screenplay' || m === 'storyboard';
}

/**
 * Where the art goes, decided by the mode rather than by a setting: the script
 * is a manuscript, so pictures sit in the flow of it; every stage mode keeps
 * its sticky column beside the text.
 */
export function isInlineArt(m: ReadMode = reading.mode) {
	return m === 'script';
}

/**
 * Which language leads a multilingual line. English leads in English and in
 * the bilingual mode; Korean leads only when the reader asked for Korean.
 * The other tongue, when it exists, sits underneath, quieter.
 */
export function leadLang(l: Lang = reading.lang): 'ko' | 'en' {
	return l === 'ko' ? 'ko' : 'en';
}

/** A small plate label: one language, or English then Korean when both are on. */
export function plateTab(en: string, ko: string, l: Lang = reading.lang): string {
	if (l === 'ko') return ko;
	if (l === 'both') return `${en} · ${ko}`;
	return en;
}

/** Versioned so the switch to an English default reaches readers who had saved 'both'. */
const LANG_KEY = 'kingdom:lang:v2';

function isLang(v: string | null): v is Lang {
	return v === 'en' || v === 'ko' || v === 'both';
}

/** Paint the choice onto the document so titles and every page share it. */
function paintLang(l: Lang) {
	reading.lang = l;
	if (!browser) return;
	document.documentElement.dataset.lang = l;
	document.documentElement.lang = l === 'ko' ? 'ko' : 'en';
}

export function setLang(l: Lang) {
	paintLang(l);
	try {
		localStorage.setItem(LANG_KEY, l);
	} catch {
		/* private mode — preference just won't persist */
	}
	/* The plate's lines are read off the page, so a language it was not showing
	   a moment ago is simply absent from them. Re-measure once the new rendering
	   has landed, or the plate (and the voice) would keep the old language until
	   the reader happened to scroll. */
	requestAnimationFrame(() => window.dispatchEvent(new Event('scroll')));
}

export function loadLang() {
	try {
		const v = localStorage.getItem(LANG_KEY);
		paintLang(isLang(v) ? v : reading.lang);
	} catch {
		/* ignore */
	}
}

/** Other tabs write the same key. This tab follows. */
export function bindLangSync() {
	if (!browser) return () => {};
	const onStorage = (e: StorageEvent) => {
		if (e.key !== LANG_KEY || !isLang(e.newValue)) return;
		paintLang(e.newValue);
	};
	window.addEventListener('storage', onStorage);
	return () => window.removeEventListener('storage', onStorage);
}

/** Does this string carry Hangul or Han characters? */
const KO_RE = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3\u4E00-\u9FFF\u3400-\u4DBF]/;

export function isKorean(s: string) {
	return KO_RE.test(s);
}

/* Hydrate view from storage before story chrome mounts. Mode is always
   script on load — persist that so leftover stage prefs cannot flip later. */
if (browser) {
	try {
		persistMode('script');
		applyModeClasses('script');
		const view = localStorage.getItem('kingdom:view');
		if (view === 'full' || view === 'episodes') reading.viewScope = view;
		if (reading.viewScope === 'episodes') scriptUi.inScript = true;
	} catch {
		/* private mode */
	}
	import.meta.hot?.on('vite:beforeFullReload', () => rememberReadingScroll());
}

export const LAST_EPISODE_LINK_KEY = 'kingdom:last-episode-link';

export type LastEpisodeLink = { ep: string; label?: { en: string; ko: string } };

/**
 * Where the reader left off, as an `?ep=` value and its label, without the
 * story. Readers from before the label was saved get the bare episode id.
 */
export function lastEpisodeLink(): LastEpisodeLink | null {
	if (!browser) return null;
	try {
		const raw = localStorage.getItem(LAST_EPISODE_LINK_KEY);
		if (raw) {
			const link = JSON.parse(raw) as LastEpisodeLink;
			if (link && typeof link.ep === 'string') return link;
		}
		const id = localStorage.getItem('kingdom:last-episode');
		return id ? { ep: id } : null;
	} catch {
		return null;
	}
}
