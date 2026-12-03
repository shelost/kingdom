import { Resolver } from 'node:dns';
import { Agent } from 'node:https';
import type { Plugin } from 'vite';

/**
 * Serve R2 plates from our own origin (`/r2/…`) instead of `pub-….r2.dev`.
 *
 * `r2.dev` is Cloudflare's rate-limited dev host, and some networks (campus and office
 * filters) sink it in DNS, so every still on the site times out there. Data keeps the full
 * R2 URL on disk; this rewrites it in the served code only, and `vercel.json` proxies
 * `/r2/*` back to the bucket.
 *
 * On by default in builds. In dev it is off unless `R2_PROXY=1`, because edit mode posts
 * image URLs back to the story files and those should keep the absolute R2 URL.
 */
export const R2_ORIGIN = 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev';

/** Server code that needs the real bucket URL (fetching, sending refs to image models). */
const KEEP = [/\+server\.ts$/, /\/src\/lib\/promptHouse\.ts$/, /\/src\/lib\/server\//, /hooks\.server\.ts$/];

export function r2Proxy(): Plugin {
	let enabled = false;
	return {
		name: 'kingdom:r2-proxy',
		enforce: 'post',
		configResolved(config) {
			enabled = config.command === 'build' || process.env.R2_PROXY === '1';
		},
		config(_, env) {
			if (env.command !== 'serve' || process.env.R2_PROXY !== '1') return;
			// Resolve r2.dev through public DNS, so the dev proxy works on networks that sink it.
			const resolver = new Resolver();
			resolver.setServers(['1.1.1.1', '8.8.8.8']);
			const agent = new Agent({
				keepAlive: true,
				lookup: (host, opts, cb) =>
					resolver.resolve4(host, (err, ips) => {
						if (err || !ips.length) return cb(err ?? new Error('no address'), '', 4);
						if ((opts as { all?: boolean }).all) return cb(null, [{ address: ips[0], family: 4 }] as never, 4);
						cb(null, ips[0], 4);
					})
			});
			return {
				server: {
					proxy: {
						'/r2/': {
							target: R2_ORIGIN,
							changeOrigin: true,
							agent,
							rewrite: (p) => p.replace(/^\/r2/, '')
						}
					}
				}
			};
		},
		transform(code, id) {
			// Not limited to `/src/`: the chronicle arrives as a virtual module (vite-plugin-story-json).
			if (!enabled || id.includes('/node_modules/')) return;
			if (KEEP.some((re) => re.test(id))) return;
			if (!code.includes(R2_ORIGIN)) return;
			return { code: code.split(`${R2_ORIGIN}/`).join('/r2/'), map: null };
		}
	};
}
