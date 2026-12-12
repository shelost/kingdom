#!/usr/bin/env node
/**
 * Bakes the American map's county election layer: every county of the lower forty-eight, its shape in the
 * map's own projection, and its 2024 presidential vote.
 *
 *   static/region/america-counties.json   [{ f: fips, n: name, s: state, g: votes for Trump, d: votes for Harris, t: total,
 *                                           p: people (July 2024), m: [white, Hispanic, Black, Asian, Native, other] per cent, r: rings }]
 *
 * Sources: county shapes from us-atlas (Census cartographic boundaries, 1:10m); 2024 results by county from
 * tonmcg/US_County_Level_Election_Results_08-24 (scraped from state and news returns); people by race and
 * Hispanic origin from the Census Bureau's county population estimates (Vintage 2024, cc-est2024-alldata,
 * July 2024; Hispanic of any race, the rest not Hispanic; Pacific Islanders counted with "other"), all cached in
 * scripts/.cache/region. Connecticut reports by its new planning regions, which do not match the old
 * counties the shapes keep, so each Connecticut county carries the vote of the planning regions it overlaps
 * most (by name below); Alaska and Hawaii are off the map.
 *
 *   node scripts/bake-us-counties.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { feature } from 'topojson-client';
import { geoAlbers } from 'd3-geo';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CACHE = path.join(ROOT, 'scripts/.cache/region');
fs.mkdirSync(CACHE, { recursive: true });

async function cachedText(name, url) {
	const file = path.join(CACHE, name);
	if (!fs.existsSync(file)) {
		console.log('fetching', url);
		const res = await fetch(url);
		if (!res.ok) throw new Error(`${url}: ${res.status}`);
		fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
	}
	return fs.readFileSync(file, 'utf8');
}

const topo = JSON.parse(await cachedText('counties-10m.json', 'https://cdn.jsdelivr.net/npm/us-atlas@3/counties-10m.json'));
const csv = await cachedText('pres-2024-county.csv', 'https://raw.githubusercontent.com/tonmcg/US_County_Level_Election_Results_08-24/master/2024_US_County_Level_Presidential_Results.csv');

const est = new Map();
{
	const text = await cachedText('cc-est2024-alldata.csv', 'https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/counties/asrh/cc-est2024-alldata.csv');
	const lines = text.split('\n');
	const head = lines[0].trim().split(',');
	const col = (k) => head.indexOf(k);
	const ix = { year: col('YEAR'), age: col('AGEGRP'), tot: col('TOT_POP') };
	const pair = (k) => [col(k + '_MALE'), col(k + '_FEMALE')];
	const groups = [pair('NHWA'), pair('H'), pair('NHBA'), pair('NHAA'), pair('NHIA')];
	for (let i = 1; i < lines.length; i++) {
		const c = lines[i].split(',');
		if (c[ix.year] !== '6' || c[ix.age] !== '0') continue;
		const tot = +c[ix.tot];
		const n = groups.map(([a, b]) => +c[a] + +c[b]);
		const other = Math.max(0, tot - n.reduce((x, y) => x + y, 0));
		est.set(c[1] + c[2], { p: tot, n: [...n, other] });
	}
}

const votes = new Map();
const byState = new Map();
for (const line of csv.trim().split('\n').slice(1)) {
	const cells = line.match(/("[^"]*"|[^,]*)(,|$)/g).map((c) => c.replace(/,$/, '').replace(/^"|"$/g, ''));
	const [state, fips, name, g, d, t] = cells;
	const row = { state, name, g: +g, d: +d, t: +t };
	votes.set(fips.padStart(5, '0'), row);
	const s = byState.get(state) ?? { g: 0, d: 0, t: 0 };
	s.g += row.g;
	s.d += row.d;
	s.t += row.t;
	byState.set(state, s);
}

/* Connecticut's old counties and the planning regions that mostly cover them (Capitol split between Hartford and Tolland by people) */
const CT = {
	'09001': [['09120', 1], ['09190', 1]], // Fairfield: Greater Bridgeport, Western Connecticut
	'09003': [['09110', 0.86]], // Hartford: most of Capitol
	'09005': [['09160', 1]], // Litchfield: Northwest Hills
	'09007': [['09130', 1]], // Middlesex: Lower Connecticut River Valley
	'09009': [['09170', 1], ['09140', 1]], // New Haven: South Central, Naugatuck Valley
	'09011': [['09180', 1]], // New London: Southeastern
	'09013': [['09110', 0.14]], // Tolland: the rest of Capitol
	'09015': [['09150', 1]] // Windham: Northeastern
};

const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'static/region/america.json'), 'utf8'));
const P = meta.projection;
const proj = geoAlbers().parallels(P.parallels).rotate(P.rotate).center(P.center).scale(P.scale).translate(P.translate);
const min = meta.frame.w / 2600;

const SKIP = new Set(['02', '15', '60', '66', '69', '72', '78']);
const out = [];
let missing = 0;
for (const f of feature(topo, topo.objects.counties).features) {
	const fips = String(f.id).padStart(5, '0');
	if (SKIP.has(fips.slice(0, 2))) continue;
	let v = votes.get(fips);
	let e = est.get(fips);
	if (CT[fips]) {
		v = { state: 'Connecticut', g: 0, d: 0, t: 0 };
		e = { p: 0, n: [0, 0, 0, 0, 0, 0] };
		for (const [k, w] of CT[fips]) {
			const a = votes.get(k);
			const b = est.get(k);
			if (a) (v.g += a.g * w), (v.d += a.d * w), (v.t += a.t * w);
			if (b) (e.p += b.p * w), b.n.forEach((x, i) => (e.n[i] += x * w));
		}
		v.g = Math.round(v.g);
		v.d = Math.round(v.d);
		v.t = Math.round(v.t);
		e.p = Math.round(e.p);
	}
	if (!v) missing++;
	if (!e) console.warn('no estimate for', fips, f.properties.name);
	const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
	const rings = [];
	for (const poly of polys)
		for (const ring of poly) {
			const pts = [];
			for (const c of ring) {
				const p = proj(c);
				if (!p) continue;
				const last = pts[pts.length - 1];
				if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < min) continue;
				pts.push([+p[0].toFixed(1), +p[1].toFixed(1)]);
			}
			if (pts.length > 2) rings.push(pts);
		}
	const p = e?.p ?? 0;
	const m = e ? e.n.map((x) => +((x / Math.max(1, e.p)) * 100).toFixed(1)) : [0, 0, 0, 0, 0, 0];
	out.push({ f: fips, n: f.properties.name, s: v?.state ?? '', g: v?.g ?? 0, d: v?.d ?? 0, t: v?.t ?? 0, p, m, r: rings });
}
fs.writeFileSync(path.join(ROOT, 'static/region/america-counties.json'), JSON.stringify(out));
const tot = out.reduce((a, c) => ({ g: a.g + c.g, d: a.d + c.d, p: a.p + c.p }), { g: 0, d: 0, p: 0 });
console.log(`${out.length} counties, ${missing} without returns · ${tot.p.toLocaleString()} people · Trump ${tot.g.toLocaleString()} · Harris ${tot.d.toLocaleString()} · ${(fs.statSync(path.join(ROOT, 'static/region/america-counties.json')).size / 1024).toFixed(0)} KB`);
