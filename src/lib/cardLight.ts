/**
 * The wiki's portrait cards answer the hand: the light behind a figure wakes and leans toward the
 * pointer, the figure steps forward, and the person's name stands behind them in hanja, cut in Stele.
 *
 * One listener on the page serves every card, and only the card under the pointer (or with the
 * keyboard's focus) is ever touched. All the drawing is in the stylesheet of `routes/wiki`; this sets:
 *  - `--lx` / `--ly` on the card, -1 to 1, where the pointer is from the middle of it;
 *  - `data-name="on"` once the face that draws the name has arrived, so the name never shows in a
 *    stand-in face first. Stele comes in slices, so a card asks only for the one its name is in.
 */
import { animating } from '$lib/motionUi.svelte';

const CARD = '.card-character.card-dense';

export function cardLight(root: HTMLElement) {
	let card: HTMLElement | null = null;
	let x = 0;
	let y = 0;
	let frame = 0;

	async function raiseName(el: HTMLElement) {
		const avatar = el.querySelector<HTMLElement>('[data-hanja]');
		if (!avatar || avatar.dataset.name) return;
		const { fontFamily, fontWeight } = getComputedStyle(avatar, '::after');
		try {
			await document.fonts.load(`${fontWeight} 48px ${fontFamily}`, avatar.dataset.hanja);
			avatar.dataset.name = 'on';
		} catch {
			/* the face did not come: the card does without the name, and asks again next time */
		}
	}

	function leave() {
		if (!card) return;
		cancelAnimationFrame(frame);
		frame = 0;
		card.style.removeProperty('--lx');
		card.style.removeProperty('--ly');
		card = null;
	}

	function place() {
		frame = 0;
		if (!card) return;
		const r = card.getBoundingClientRect();
		const at = (v: number, from: number, size: number) => Math.max(-1, Math.min(1, ((v - from) / size) * 2 - 1)).toFixed(3);
		card.style.setProperty('--lx', at(x, r.left, r.width));
		card.style.setProperty('--ly', at(y, r.top, r.height));
	}

	function move(e: PointerEvent) {
		if (e.pointerType === 'touch') return;
		const next = (e.target as Element).closest<HTMLElement>(CARD);
		if (next !== card) {
			leave();
			card = next;
			if (card) void raiseName(card);
		}
		if (!card || !animating()) return;
		x = e.clientX;
		y = e.clientY;
		frame ||= requestAnimationFrame(place);
	}

	function focus(e: FocusEvent) {
		const el = (e.target as Element).closest<HTMLElement>(CARD);
		if (el) void raiseName(el);
	}

	root.addEventListener('pointermove', move, { passive: true });
	root.addEventListener('pointerleave', leave);
	root.addEventListener('focusin', focus);
	return () => {
		leave();
		root.removeEventListener('pointermove', move);
		root.removeEventListener('pointerleave', leave);
		root.removeEventListener('focusin', focus);
	};
}
