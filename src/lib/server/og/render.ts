/**
 * Share card → picture. satori lays the card out as SVG and resvg paints it. Both are loaded
 * only when a card is asked for: they never weigh on a page, and if one of them fails to
 * load on the host the card route answers with the plain picture instead of an error.
 */
import { CARD_HEIGHT, CARD_WIDTH, cardTree, type CardSpec } from './card';

export type CardFont = { name: string; data: ArrayBuffer | Uint8Array; weight: 400 | 600 | 700; style: 'normal' | 'italic' };

/** The card as a JPEG: a painting in a PNG is over a megabyte, and messengers give up on slow pictures. */
export async function renderCard(spec: CardSpec, fonts: CardFont[]): Promise<Uint8Array> {
	const [{ default: satori }, { Resvg }, jpeg] = await Promise.all([import('satori'), import('@resvg/resvg-js'), import('jpeg-js')]);
	const svg = await satori(cardTree(spec) as never, {
		width: CARD_WIDTH,
		height: CARD_HEIGHT,
		fonts: fonts.map((f) => ({ ...f, data: f.data as ArrayBuffer }))
	});
	const painted = new Resvg(svg, { fitTo: { mode: 'width', value: CARD_WIDTH }, background: '#0b0a09' }).render();
	const encode = jpeg.encode ?? (jpeg as unknown as { default: typeof jpeg }).default.encode;
	return encode({ data: painted.pixels, width: painted.width, height: painted.height }, 86).data;
}

/** Width and height of a PNG or JPEG, read from its header. Null for anything else. */
export function imageSize(bytes: Uint8Array): { width: number; height: number; type: 'png' | 'jpeg' } | null {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	if (bytes.length > 24 && view.getUint32(0) === 0x89504e47) {
		return { width: view.getUint32(16), height: view.getUint32(20), type: 'png' };
	}
	if (bytes.length > 4 && view.getUint16(0) === 0xffd8) {
		let at = 2;
		while (at + 9 < bytes.length) {
			if (bytes[at] !== 0xff) return null;
			const marker = bytes[at + 1];
			const length = view.getUint16(at + 2);
			// SOF0–SOF15 hold the size, except the three that are tables (DHT, JPG, DAC)
			if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
				return { width: view.getUint16(at + 7), height: view.getUint16(at + 5), type: 'jpeg' };
			}
			at += 2 + length;
		}
	}
	return null;
}

export function dataUri(bytes: Uint8Array, type: 'png' | 'jpeg'): string {
	return `data:image/${type};base64,${Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64')}`;
}
