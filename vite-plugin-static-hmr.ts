import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import type { Plugin } from 'vite';

const STATIC_ROOT = path.resolve('static');
const IMAGE_RE = /\.(png|jpe?g|webp|gif|svg|ico)$/i;
const require = createRequire(import.meta.url);
const VITE_DIR = path.dirname(require.resolve('vite/package.json'));
const VITE_CLIENT = path.join(VITE_DIR, 'dist/client/client.mjs');
const VITE_ENV = path.join(VITE_DIR, 'dist/client/env.mjs');
const THUMB_CACHE = path.resolve('scripts/.cache/img-thumbs');
/** Keep in sync with `LOCAL_IMG_WIDTHS` in `src/lib/img.ts`. */
const THUMB_WIDTHS = new Set([64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920]);

type NodeReq = { url?: string };
type NodeRes = {
	statusCode: number;
	setHeader: (k: string, v: string) => void;
	end: (body?: string | Buffer) => void;
};

/**
 * Dev-only: `?w=828` on `/temp/*.jpg` / `/ch_*.png` serves a cached resize.
 * JPEG sources stay JPEG (much smaller for cues); PNG keeps alpha as PNG.
 */
function serveResizedStatic(req: NodeReq, res: NodeRes, next: () => void) {
	const raw = req.url;
	if (!raw) return next();
	let parsed: URL;
	try {
		parsed = new URL(raw, 'http://localhost');
	} catch {
		return next();
	}
	const width = Number(parsed.searchParams.get('w'));
	if (!THUMB_WIDTHS.has(width) || !IMAGE_RE.test(parsed.pathname)) return next();
	if (/\.svg$/i.test(parsed.pathname)) return next();

	const rel = decodeURIComponent(parsed.pathname).replace(/^\/+/, '');
	const source = path.resolve(STATIC_ROOT, rel);
	if (!source.startsWith(STATIC_ROOT + path.sep) || !fs.existsSync(source)) return next();

	const jpeg = /\.jpe?g$/i.test(source);
	const ext = jpeg ? '.jpg' : '.png';
	const out = path.join(THUMB_CACHE, String(width), `${rel.replace(/[\\/]/g, '__')}${ext}`);
	try {
		const srcStat = fs.statSync(source);
		const cached = fs.existsSync(out) && fs.statSync(out).mtimeMs >= srcStat.mtimeMs;
		if (!cached) {
			fs.mkdirSync(path.dirname(out), { recursive: true });
			const args = jpeg
				? [
						'-s',
						'format',
						'jpeg',
						'-s',
						'formatOptions',
						'72',
						'-Z',
						String(width),
						source,
						'--out',
						out
					]
				: ['-s', 'format', 'png', '-Z', String(width), source, '--out', out];
			execFileSync('sips', args, { stdio: 'ignore' });
		}
		res.setHeader('Content-Type', jpeg ? 'image/jpeg' : 'image/png');
		res.setHeader('Cache-Control', 'no-cache');
		res.end(fs.readFileSync(out));
	} catch {
		next();
	}
}

/**
 * The `?v=` every static image URL carries (`$lib/staticAsset`).
 *
 * A build takes it from the images git holds under `static/`: it changes when a picture is
 * added, replaced or removed and at no other time. It used to be the build time, so every
 * deploy gave every image a new URL, and each visitor's cache and the image optimizer's
 * started again from nothing. Where git cannot answer, the build time is still the fallback.
 * Dev keeps the start time; the watcher below bumps it as files change.
 */
function staticImageRev(command: string): string {
	if (command === 'build') {
		try {
			const tree = execFileSync('git', ['ls-tree', '-r', 'HEAD', '--', 'static'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
			const images = tree.split('\n').filter((line) => IMAGE_RE.test(line));
			if (images.length) return createHash('sha1').update(images.join('\n')).digest('hex').slice(0, 10);
		} catch {
			// no git here: fall through
		}
	}
	return String(Date.now());
}

/** Notify the client when static art changes so image URLs can re-bust. */
export function staticAssetHmr(): Plugin {
	return {
		name: 'static-asset-hmr',
		config(_config, { command }) {
			return {
				define: {
					'import.meta.env.VITE_STATIC_ASSET_REV': JSON.stringify(staticImageRev(command))
				}
			};
		},
		configureServer(server) {
			const notify = (file: string) => {
				if (!file.startsWith(STATIC_ROOT) || !IMAGE_RE.test(file)) return;
				server.ws.send({ type: 'custom', event: 'static-asset-change', data: { file } });
			};

			server.watcher.add(STATIC_ROOT);
			server.watcher.on('change', notify);
			server.watcher.on('add', notify);
			server.watcher.on('unlink', notify);

			/**
			 * Vite 8 + SvelteKit: `/@vite/client` can fall through to Kit's
			 * terminal SSR catch-all (HTML 404). Hydration never starts, so
			 * script-mode inline cue art never mounts. Insert a handler
			 * immediately before that catch-all (this plugin's post-hook must
			 * run after `sveltekit()`).
			 */
			return () => {
				server.middlewares.stack.unshift({ route: '', handle: serveResizedStatic });
				const handler = async (
					req: { url?: string },
					res: {
						setHeader: (k: string, v: string) => void;
						end: (body: string | Buffer) => void;
					},
					next: () => void
				) => {
					const url = req.url?.split('?')[0];
					if (url !== '/@vite/client' && url !== '/@vite/env') {
						next();
						return;
					}
					try {
						const transformed = await server.environments.client.transformRequest(url);
						if (transformed?.code) {
							res.setHeader('Content-Type', 'text/javascript');
							res.setHeader('Cache-Control', 'no-cache');
							res.setHeader('X-Vite-Client', 'transformed');
							res.end(transformed.code);
							return;
						}
					} catch {
						/* fall through to the on-disk client */
					}
					const file = url === '/@vite/env' ? VITE_ENV : VITE_CLIENT;
					if (!fs.existsSync(file)) {
						next();
						return;
					}
					res.setHeader('Content-Type', 'text/javascript');
					res.setHeader('Cache-Control', 'no-cache');
					res.setHeader('X-Vite-Client', 'disk');
					res.end(fs.readFileSync(file));
				};
				const stack = server.middlewares.stack;
				const idx = Math.max(0, stack.length - 1);
				stack.splice(idx, 0, { route: '', handle: handler });
			};
		}
	};
}
