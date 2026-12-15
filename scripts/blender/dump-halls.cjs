/**
 * Collect the spec of every hall() a stage site builds, keyed as kit.ts's hallKey names it, for
 * scripts/blender/scene-halls.py to make each in Blender.
 *
 *   pnpm exec vite dev --port 5199 &
 *   node scripts/blender/dump-halls.cjs http://localhost:5199 /tmp/scenes/halls/specs.json moon sabi
 *
 * The page's hall() fills globalThis.__hallSpecs when it exists, and storeyed() __towerSpecs
 * (src/lib/stage/build/kit.ts); a storeyed hall is stored under its tower- key as { tower: { lower, uppers } }.
 */
const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
	const [base, out, ...sites] = process.argv.slice(2);
	const all = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {};
	const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
	for (const site of sites) {
		const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
		await page.addInitScript(() => {
			globalThis.__hallSpecs = new Map();
			globalThis.__towerSpecs = new Map();
		});
		await page.goto(`${base}/stage?site=${site}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
		let n = -1;
		for (let i = 0; i < 40; i++) {
			await page.waitForTimeout(3000);
			const m = await page.evaluate(() => globalThis.__hallSpecs.size);
			if (m === n && m > 0) break;
			n = m;
		}
		const specs = await page.evaluate(() => [...globalThis.__hallSpecs.entries()]);
		for (const [key, spec] of specs) {
			all[key] = all[key] || { spec, sites: [] };
			if (!all[key].sites.includes(site)) all[key].sites.push(site);
		}
		const towers = await page.evaluate(() => [...globalThis.__towerSpecs.entries()]);
		for (const [key, tower] of towers) {
			all[key] = all[key] || { tower, sites: [] };
			if (!all[key].sites.includes(site)) all[key].sites.push(site);
		}
		console.log(site, specs.length, 'halls', towers.length, 'storeyed');
		await page.close();
	}
	fs.writeFileSync(out, JSON.stringify(all, null, 1));
	await browser.close();
})();
