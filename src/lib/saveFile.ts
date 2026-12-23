/**
 * Save a picture or clip to the reader's disk under a readable name, never just open it in a tab.
 *
 * A link's `download` attribute is ignored for another origin, so the file is fetched first and
 * saved from a blob URL. The concept pictures and clips are fetched through our own origin
 * (`/r2c/…`, `/r2v/…`: `vercel.json` in a build, the dev proxy in `vite.config.ts`), so the fetch
 * never meets a bucket without CORS headers.
 */

/** A title made safe for a file name: no path or reserved characters, at most 120 characters. */
export function fileTitle(title: string, ext: string, fallback = 'picture'): string {
	const clean = title
		.normalize('NFC')
		.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ')
		.replace(/[‘’]/g, "'")
		.replace(/\s+/g, ' ')
		.replace(/^[.\s]+|[.\s]+$/g, '')
		.slice(0, 120)
		.trim();
	return `${clean || fallback}.${ext.replace(/^\./, '')}`;
}

/** The extension of a URL's file ("jpg", "mp4"), or `fallback`. */
export function extOf(src: string, fallback: string): string {
	const m = (src.split('?')[0] ?? '').match(/\.([a-z0-9]{2,5})$/i);
	return m ? m[1].toLowerCase() : fallback;
}

/**
 * Fetch `href` and save it as `name`. Resolves `true` once the browser has been handed the file,
 * `false` if it could not be fetched (nothing is opened in its place).
 */
export async function saveFile(href: string, name: string): Promise<boolean> {
	try {
		const res = await fetch(href, { mode: 'cors' });
		if (!res.ok) throw new Error(String(res.status));
		const url = URL.createObjectURL(await res.blob());
		const a = document.createElement('a');
		a.href = url;
		a.download = name;
		a.rel = 'noopener';
		a.style.display = 'none';
		document.body.appendChild(a);
		a.click();
		a.remove();
		// Safari reads the blob after the click returns; revoke later, not at once.
		setTimeout(() => URL.revokeObjectURL(url), 60_000);
		return true;
	} catch {
		return false;
	}
}
