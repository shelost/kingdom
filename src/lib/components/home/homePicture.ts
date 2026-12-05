/** Pictures for the home desk: loaded once per page, shared, and cropped to their frames. */
import { SRGBColorSpace, TextureLoader, type Texture } from 'three';

const loaded = new Map<string, Texture>();
/** Remote stills come through our own origin, since the bucket sends no CORS headers. */
const sameOrigin = (url: string) => (/^https?:\/\//.test(url) ? `/api/texture?u=${encodeURIComponent(url)}` : url);

export function picture(url: string, onload?: (t: Texture) => void): Texture {
	url = sameOrigin(url);
	let hit = loaded.get(url);
	if (!hit) {
		hit = new TextureLoader().load(url, (t) => onload?.(t));
		hit.colorSpace = SRGBColorSpace;
		hit.anisotropy = 8;
		loaded.set(url, hit);
	} else if (hit.image) onload?.(hit);
	return hit;
}

/** Crop a picture to fill a frame of the given width / height, like `object-fit: cover`. */
export function cover(t: Texture, aspect: number) {
	const img = t.image as { width: number; height: number } | undefined;
	if (!img?.width) return;
	const own = img.width / img.height;
	t.repeat.set(1, 1);
	t.offset.set(0, 0);
	if (own > aspect) {
		t.repeat.x = aspect / own;
		t.offset.x = (1 - t.repeat.x) / 2;
	} else {
		t.repeat.y = own / aspect;
		t.offset.y = (1 - t.repeat.y) / 2;
	}
	t.needsUpdate = true;
}
