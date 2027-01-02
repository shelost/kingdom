/**
 * How the guide's words move: the question flies from where it was asked to where it stands, and
 * the answer is written at an even hand however unevenly it arrives.
 */
import { cubicOut, expoOut } from 'svelte/easing';
import type { GuideSegment } from '$lib/guideTypes';

const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ——— The question's flight ——— */

type Origin = { left: number; top: number; size: number; at: number };
let origin: Origin | null = null;

/** Note where a question leaves from: the field it was typed in, or the button that holds it. */
export function lift(el: Element | null | undefined): void {
	if (!el) return;
	const cs = getComputedStyle(el);
	const box = el.getBoundingClientRect();
	origin = {
		left: box.left + parseFloat(cs.paddingLeft),
		top: box.top + parseFloat(cs.paddingTop),
		size: parseFloat(cs.fontSize),
		at: performance.now()
	};
}

/** The question comes to rest as the heading over its answer. Without a lift it is simply there. */
export function settle(node: Element) {
	/* The corner panel keeps the same talk behind the page: the flight belongs to the one in view. */
	if (node.closest('[inert]')) return { duration: 0 };
	const from = origin;
	origin = null;
	if (!from || performance.now() - from.at > 400 || still()) return { duration: 0 };
	const to = node.getBoundingClientRect();
	const size = parseFloat(getComputedStyle(node).fontSize);
	const dx = from.left - to.left;
	const dy = Math.min(from.top, innerHeight) - to.top;
	const ds = 1 - from.size / size;
	return {
		duration: 720,
		easing: expoOut,
		css: (t: number, u: number) =>
			`transform-origin: 0 0; transform: translate(${dx * u}px, ${dy * u}px) scale(${1 - ds * u}); color: color-mix(in oklab, var(--guide-cream), var(--guide-lamp) ${Math.round(t * 100)}%)`
	};
}

/** A card opens downward, like a scroll let go at its foot. */
export function unroll(node: Element, { delay = 0 }: { delay?: number } = {}) {
	if (still()) return { duration: 0 };
	const radius = getComputedStyle(node).borderRadius || '16px';
	return {
		delay,
		duration: 620,
		easing: cubicOut,
		css: (t: number, u: number) => `opacity: ${Math.min(1, t * 1.8)}; transform: translateY(${u * 10}px); clip-path: inset(0 0 ${u * 100}% 0 round ${radius})`
	};
}

/* ——— The even hand ——— */

/** Words in a segment of prose; a card counts as one. */
const weight = (s: GuideSegment) => (s.kind === 'text' ? s.text.length : 1);

export const spoken = (segments: GuideSegment[]): number => segments.reduce((n, s) => n + weight(s), 0);

/** Close what a cut left open, so half a bold word or half a link never shows its marks. */
export function mend(text: string): string {
	let t = text.replace(/!?\[([^\]\n]*)(?:\](?:\([^)\n]*)?)?$/, '$1').replace(/\*+$/, '');
	for (const mark of ['**', '`']) if ((t.split(mark).length - 1) % 2) t += mark;
	return t;
}

/** The answer as far as she has written it: whole segments, then a part that ends between words. */
export function writtenSoFar(segments: GuideSegment[], chars: number): GuideSegment[] {
	const out: GuideSegment[] = [];
	let room = chars;
	for (const s of segments) {
		if (room <= 0) break;
		const n = weight(s);
		if (room >= n || s.kind !== 'text') out.push(s);
		else {
			const gap = s.text.slice(0, room).search(/\s\S*$/);
			const cut = gap > 0 ? s.text.slice(0, gap) : '';
			if (cut.trim()) out.push({ kind: 'text', text: mend(cut) });
			break;
		}
		room -= n;
	}
	return out;
}

/** Characters to add this frame: a reading pace at rest, faster the further she has fallen behind. */
export function stride(behind: number, ms: number, closing: boolean): number {
	return (Math.max(70, behind * (closing ? 5 : 2.4)) * ms) / 1000;
}

/**
 * Fresh words come up out of the dark. They are coloured with the CSS highlight API, so the words
 * themselves are never wrapped, moved or read twice by a screen reader. Where it is missing the
 * words simply appear.
 */
const TIERS = 6;
const FADE = 520;

export function freshInk(node: HTMLElement) {
	const registry = typeof CSS !== 'undefined' ? CSS.highlights : undefined;
	if (!registry || typeof Highlight === 'undefined' || still()) return;
	let length = node.textContent?.length ?? 0;
	let fresh: { from: number; to: number; at: number }[] = length ? [{ from: 0, to: length, at: performance.now() }] : [];
	let frame = 0;

	const paint = () => {
		frame = 0;
		const now = performance.now();
		fresh = fresh.filter((f) => now - f.at < FADE);
		const tiers: Range[][] = Array.from({ length: TIERS }, () => []);
		if (fresh.length) {
			const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
			let at = 0;
			for (let n = walk.nextNode(); n; n = walk.nextNode()) {
				const size = n.textContent?.length ?? 0;
				for (const f of fresh) {
					const a = Math.max(0, f.from - at);
					const b = Math.min(size, f.to - at);
					if (a >= b) continue;
					const range = new Range();
					range.setStart(n, a);
					range.setEnd(n, b);
					tiers[Math.min(TIERS - 1, Math.floor(((now - f.at) / FADE) * TIERS))].push(range);
				}
				at += size;
			}
		}
		tiers.forEach((ranges, i) => registry.set(`guide-ink-${i}`, new Highlight(...ranges)));
		if (fresh.length) frame = requestAnimationFrame(paint);
	};

	const watch = new MutationObserver(() => {
		const now = node.textContent?.length ?? 0;
		if (now > length) fresh.push({ from: length, to: now, at: performance.now() });
		length = now;
		if (!frame) paint();
	});
	watch.observe(node, { childList: true, characterData: true, subtree: true });
	paint();
	return () => {
		watch.disconnect();
		cancelAnimationFrame(frame);
		for (let i = 0; i < TIERS; i++) registry.delete(`guide-ink-${i}`);
	};
}
