// node run.mjs stage moon,sabi   |   node run.mjs objects crowns,vehicles [onlyIdsCsv]
import fs from 'node:fs'; import { open, sleep } from './cdp.mjs';
const S = new URL('.', import.meta.url).pathname; const [mode, list, only] = process.argv.slice(2);
const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const save = (file, url) => { fs.mkdirSync(file.replace(/\/[^/]+$/, ''), { recursive: true }); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); };
const b = await open({ profile: S + 'prof-' + mode, port: mode === 'stage' ? 9391 : 9392 });
await b.send('Page.addScriptToEvaluateOnNewDocument', { source: fs.readFileSync(S + 'page.js', 'utf8') });
const manifest = S + `out/${mode}.json`; const all = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, 'utf8')) : {};
for (const site of list.split(',')) {
	const t0 = Date.now();
	try {
		await b.send('Page.navigate', { url: `http://localhost:5173/stage?site=${site}` });
		let ok = false;
		for (let i = 0; i < 90 && !ok; i++) { await sleep(1000); ok = await b.ev(mode === 'stage' ? `!!(window.__k && __k.ready() && document.querySelector('.seg.views button'))` : `!!(window.__k && __k.ready() && __k.look && __k.exhibits().length)`).catch(() => false); }
		if (!ok) { console.log(site, 'NOT READY'); continue; }
		await sleep(7000);
		if (mode === 'stage') {
			const res = JSON.parse(await b.ev(`__k.site().then(JSON.stringify)`));
			all[site] = [];
			for (const v of res) { const id = slug(v.en); for (const [k, url] of Object.entries(v.shots)) save(`${S}out/stage/${site}/${id}-${k}.jpg`, url); all[site].push({ id, en: v.en, view: v.view, stand: v.stand, shots: Object.keys(v.shots) }); }
			console.log(site, res.length, 'views', res.filter((v) => v.stand && !v.stand.ok).map((v) => v.en + ':fallback').join(' '), Date.now() - t0, 'ms');
		} else {
			if (!['vehicles'].includes(site)) await b.ev(`__k.studio()`), await sleep(500);
			let ids = JSON.parse(await b.ev(`JSON.stringify(__k.exhibits())`)); if (only) ids = ids.filter((x) => only.split(',').includes(x));
			all[site] ??= {}; let n = 0;
			for (const id of ids) {
				const r = JSON.parse((await b.ev(`__k.piece(${JSON.stringify(id)}).then(JSON.stringify)`)) ?? 'null'); if (!r) { console.log(site, id, 'skipped'); continue; }
				for (const [k, url] of Object.entries(r.shots)) save(`${S}out/objects/${site}/${slug(id)}-${k}.jpg`, url);
				all[site][id] = { size: r.size }; n++;
			}
			console.log(site, n, 'of', ids.length, 'pieces', Date.now() - t0, 'ms');
		}
	} catch (e) { console.log(site, 'ERROR', String(e).slice(0, 300)); }
	fs.writeFileSync(manifest, JSON.stringify(all));
}
if (b.logs.length) console.log('page errors:', b.logs.slice(0, 3));
b.close(); process.exit(0);
