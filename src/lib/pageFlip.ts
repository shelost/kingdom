/**
 * Motion between pages. What two pages share does not vanish and reappear: it moves.
 * Before a page is left, the things on screen that the next page may also show are noted
 * (GSAP Flip); when the next page lands, each one that is there travels from where it was.
 *
 * What counts as the same thing on two pages:
 *  - anything marked `data-flip="key"` with the same key;
 *  - a picture with the same file (a tile in a wall and the same still in an article);
 *  - the page's title, which flies out of the link that was pressed to get there.
 * Everything else on the new page rises into place, one piece after another.
 *
 * Nothing here moves the page's own wrapper: a transform on it would re-anchor every fixed
 * panel inside for the length of the move (see the note in +layout.svelte).
 */
import gsap from 'gsap';
import FlipPkg from 'gsap/Flip';
import { animating } from '$lib/motionUi.svelte';

const Flip = ((FlipPkg as unknown as { Flip?: typeof FlipPkg }).Flip ?? FlipPkg) as typeof FlipPkg;
gsap.registerPlugin(Flip);

const MAX = 14;
const TRAVEL = { duration: 0.62, ease: 'expo.out' } as const;

type Rect = { x: number; y: number; w: number; h: number };
let state: ReturnType<typeof Flip.getState> | null = null;
let keys = new Set<string>();
let pressed: { rect: Rect; text: string } | null = null;
let running: gsap.core.Animation[] = [];

const onScreen = (r: DOMRect) => r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;

/** One name for a picture wherever it is drawn: its file, without host, size suffix or query. */
function pictureKey(img: HTMLImageElement): string | null {
	const raw = img.dataset.src || img.currentSrc || img.src;
	if (!raw || raw.startsWith('data:')) return null;
	try {
		const u = new URL(raw, location.href);
		return 'img:' + u.pathname.replace(/-(256|512|1024)(\.\w+)$/, '$2').replace(/\.(webp|avif|jpe?g|png)$/i, '');
	} catch {
		return null;
	}
}

/** Mark what is on screen with its key, and give back the marked elements. A key seen twice keeps its first holder. */
function mark(root: ParentNode): HTMLElement[] {
	const out: HTMLElement[] = [];
	const seen = new Set<string>();
	const take = (el: HTMLElement, key: string | null) => {
		if (!key || seen.has(key) || out.length >= MAX) return;
		if (el.closest('dialog, [data-no-flip], [aria-hidden="true"]') || !onScreen(el.getBoundingClientRect())) return;
		seen.add(key);
		el.dataset.flipId = key;
		out.push(el);
	};
	for (const el of root.querySelectorAll<HTMLElement>('[data-flip]')) take(el, 'k:' + el.dataset.flip);
	for (const img of root.querySelectorAll<HTMLImageElement>('img')) take(img, pictureKey(img));
	return out;
}

/** Remember the link that was pressed, so the next page's title can come out of it. */
export function notePress(e: Event) {
	const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
	if (!a) return;
	const r = a.getBoundingClientRect();
	pressed = { rect: { x: r.left, y: r.top, w: r.width, h: r.height }, text: a.textContent?.trim() ?? '' };
	setTimeout(() => (pressed = null), 4000);
}

/** Call before the page is left. */
export function capture() {
	stop();
	state = null;
	keys = new Set();
	if (!animating() || document.visibilityState === 'hidden') return;
	const els = mark(document);
	if (!els.length) return;
	keys = new Set(els.map((el) => el.dataset.flipId!));
	state = Flip.getState(els, { props: 'borderRadius' });
}

function stop() {
	for (const a of running) a.progress(1).kill();
	running = [];
}

/** Call once the new page stands. `page` holds the page's own elements. */
export function land(page: HTMLElement | undefined) {
	const from = state;
	const had = keys;
	const link = pressed;
	state = null;
	pressed = null;
	if (!animating() || document.visibilityState === 'hidden') return;
	// two frames: the page is laid out and SvelteKit has put the scroll where it belongs
	requestAnimationFrame(() =>
		requestAnimationFrame(() => {
			const moved = new Set<Element>();
			if (from) {
				const targets = mark(document).filter((el) => had.has(el.dataset.flipId!));
				if (targets.length) {
					targets.forEach((el) => moved.add(el));
					running.push(
						Flip.from(from, {
							targets,
							...TRAVEL,
							scale: true,
							absolute: false,
							zIndex: 40,
							props: 'borderRadius',
							onComplete: () => gsap.set(targets, { clearProps: 'transform,zIndex,borderRadius' })
						}) as unknown as gsap.core.Animation
					);
				}
			}
			const main = page?.querySelector('main') ?? document.querySelector('main') ?? (page?.firstElementChild as HTMLElement | null);
			const title = main?.querySelector<HTMLElement>('h1') ?? null;
			// the title comes out of the link that was pressed
			if (title && link && !moved.has(title) && onScreen(title.getBoundingClientRect())) {
				const r = title.getBoundingClientRect();
				const k = Math.min(1, Math.max(0.35, link.rect.h / r.height));
				moved.add(title);
				running.push(
					gsap.fromTo(
						title,
						{ x: link.rect.x - r.left, y: link.rect.y - r.top, scale: k, transformOrigin: '0 0', opacity: 0.2 },
						{ x: 0, y: 0, scale: 1, opacity: 1, ...TRAVEL, clearProps: 'transform,opacity,transformOrigin' }
					)
				);
			}
			// the rest of the page rises, a piece at a time; a page that is one canvas is left alone
			if (!main || main.matches('[data-no-rise]') || main.querySelector(':scope > canvas')) return;
			const pieces: HTMLElement[] = [];
			const walk = (el: Element, depth: number) => {
				for (const c of el.children) {
					if (pieces.length >= 18) return;
					if (!(c instanceof HTMLElement) || moved.has(c) || c.matches('dialog, canvas, script, style, [data-no-rise]')) continue;
					const r = c.getBoundingClientRect();
					if (r.width === 0 || r.height === 0 || r.top > innerHeight) continue;
					// a tall wrapper is opened up so its parts rise on their own
					if (depth < 2 && r.height > innerHeight * 0.7 && c.children.length > 1 && !c.querySelector('canvas')) walk(c, depth + 1);
					else if (!c.querySelector('canvas') && getComputedStyle(c).position !== 'fixed') pieces.push(c);
				}
			};
			walk(main, 0);
			const rising = pieces.filter((p) => ![...moved].some((m) => p.contains(m) && p !== m && p.getBoundingClientRect().height < 80));
			if (!rising.length) return;
			running.push(
				gsap.fromTo(
					rising,
					{ y: 14, opacity: 0 },
					{ y: 0, opacity: 1, duration: 0.5, ease: 'power3.out', stagger: { each: 0.035, from: 'start' }, clearProps: 'transform,opacity' }
				)
			);
			// never leave a page unseen: if frames stop coming, finish at once
			setTimeout(stop, 1600);
		})
	);
}
