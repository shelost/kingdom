#!/usr/bin/env node
/**
 * Bakes the regional maps (/map/america, /map/greece): for each region a relief grid and the
 * vector ground it is painted from, in the region's own projection.
 *
 *   static/region/<id>-terrain.bin  Int16 metres, nx × ny, row-major from the north-west corner
 *   static/region/<id>.json         the projection, the frame, land, borders, states, rivers
 *
 * Sources: relief from AWS Terrain Tiles (terrarium, scripts/lib/terrarium.mjs); coast and land
 * from Natural Earth 1:10m (world-atlas); the United States' states from us-atlas (Census
 * cartographic boundaries, 1:10m), cached in scripts/.cache; rivers from Natural Earth 1:10m
 * rivers and lake centrelines, cached likewise.
 *
 *   node scripts/bake-region-maps.mjs [america|greece]
 */
import fs from 'node:fs';
import path from 'node:path';
import { feature, mesh, neighbors } from 'topojson-client';
import { geoAlbers, geoConicConformal, geoPath } from 'd3-geo';
import { elevation } from './lib/terrarium.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'static/region');
const CACHE = path.join(ROOT, 'scripts/.cache/region');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(CACHE, { recursive: true });

async function cached(name, url) {
	const file = path.join(CACHE, name);
	if (!fs.existsSync(file)) {
		console.log('fetching', url);
		const res = await fetch(url);
		if (!res.ok) throw new Error(`${url}: ${res.status}`);
		fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
	}
	return JSON.parse(fs.readFileSync(file, 'utf8'));
}

const world = JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules/world-atlas/countries-10m.json'), 'utf8'));

/** Soft fills for the states, so no two neighbours share one. */
const STATE_FILLS = ['#e8c872', '#9cc58a', '#e59a84', '#8fb6dc', '#c7a1d6', '#e6b38f'];

const REGIONS = {
	america: {
		/* Albers equal-area on the standard US parallels: the lower 48, as every American atlas draws them */
		projection: { kind: 'albers', parallels: [29.5, 45.5], rotate: [96, 0], center: [-0.6, 38.7] },
		lon: [-127, -64],
		lat: [23, 51],
		nx: 900,
		zoom: 6,
		/* wide, so Canada, Mexico and the open sea run past the screen's edge and no rectangle shows */
		margin: 0.16
	},
	greece: {
		/* conformal conic on the Aegean: the Greek world from Epirus to Ionia, with Persian Anatolia
		   to the east and the Nile delta along the southern edge, as Tang and Japan edge the Samhan map */
		projection: { kind: 'conformal', parallels: [33, 41], rotate: [-25.5, 0], center: [0, 36.5] },
		lon: [16.8, 35.2],
		lat: [29.4, 43.6],
		nx: 900,
		zoom: 8,
		margin: 0
	},
	/* the world round the Aegean, coarser, in greece's own projection and scale so the two meet exactly:
	   Massalia and Carthage to the west, the Alps, the Danube and the steppe north, the Levant, Mesopotamia,
	   Susa and Persepolis east, the Nile past Aswan south. The fine Aegean lies over it. */
	'greece-world': {
		outer: 'greece',
		lon: [0, 60],
		lat: [20, 51],
		nx: 1300,
		zoom: 6,
		margin: 0,
		riverRank: 8
	},
	/* the topographic world beyond both, coarse, so a tilted view finds land to the horizon:
	   the Atlantic to India and the Arctic to the equator round Greece, Alaska to Panama and
	   Greenland round America */
	'greece-globe': { outer: 'greece', lon: [-35, 100], lat: [-14, 74], nx: 1500, zoom: 4, margin: 0, riverRank: 4 },
	'america-globe': { outer: 'america', lon: [-178, -12], lat: [-2, 80], nx: 1500, zoom: 4, margin: 0, riverRank: 4 }
};

/** A box's projected bounds from a dense grid of its points (a big box's edges are not great circles). */
function gridBounds(proj, lon, lat) {
	let x0 = Infinity;
	let y0 = Infinity;
	let x1 = -Infinity;
	let y1 = -Infinity;
	for (let i = 0; i <= 60; i++)
		for (let j = 0; j <= 60; j++) {
			const p = proj([lon[0] + ((lon[1] - lon[0]) * i) / 60, lat[0] + ((lat[1] - lat[0]) * j) / 60]);
			if (!p || !isFinite(p[0]) || !isFinite(p[1])) continue;
			x0 = Math.min(x0, p[0]);
			y0 = Math.min(y0, p[1]);
			x1 = Math.max(x1, p[0]);
			y1 = Math.max(y1, p[1]);
		}
	return [
		[x0, y0],
		[x1, y1]
	];
}

function makeProjection(p) {
	const proj = p.kind === 'albers' ? geoAlbers() : geoConicConformal();
	return proj.parallels(p.parallels).rotate(p.rotate).center(p.center);
}

const box = (lon, lat) => ({
	type: 'Polygon',
	coordinates: [[[lon[0], lat[0]], [lon[1], lat[0]], [lon[1], lat[1]], [lon[0], lat[1]], [lon[0], lat[0]]].reverse()]
});

/** A projected ring, thinned to points at least `min` apart. */
function ring(coords, proj, min) {
	const out = [];
	for (const c of coords) {
		const p = proj(c);
		if (!p || !isFinite(p[0])) continue;
		const last = out[out.length - 1];
		if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < min) continue;
		out.push([+p[0].toFixed(1), +p[1].toFixed(1)]);
	}
	return out;
}
function rings(geom, proj, min) {
	const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : [];
	return polys.flatMap((poly) => poly.map((r) => ring(r, proj, min)).filter((r) => r.length > 2));
}
function lines(geom, proj, min) {
	const ls = geom.type === 'LineString' ? [geom.coordinates] : geom.type === 'MultiLineString' ? geom.coordinates : [];
	return ls.map((l) => ring(l, proj, min)).filter((l) => l.length > 1);
}

async function bake(id) {
	const R = REGIONS[id];
	/* an outer ground borrows its inner region's projection and fit, then frames its own wider box */
	const fitBy = R.outer ? REGIONS[R.outer] : R;
	if (R.outer) R.projection = fitBy.projection;
	const proj = makeProjection(R.projection);
	const W = 1600;
	let focus;
	let states = null;
	let stateLines = null;
	const fitId = R.outer ?? id;
	const statesTopo = fitId === 'america' ? await cached('states-10m.json', 'https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json') : null;
	const SKIP = new Set(['02', '15', '60', '66', '69', '72', '78']);
	if (statesTopo) {
		const all = feature(statesTopo, statesTopo.objects.states).features;
		const lower = all.filter((f) => !SKIP.has(f.id));
		focus = { type: 'FeatureCollection', features: lower };
	} else focus = box(fitBy.lon, fitBy.lat);
	proj.fitWidth(W, focus);
	const b = R.outer ? gridBounds(proj, R.lon, R.lat) : geoPath(proj).bounds(focus);
	const mx = (b[1][0] - b[0][0]) * R.margin;
	const my = (b[1][1] - b[0][1]) * R.margin;
	const frame = { x: b[0][0] - mx, y: b[0][1] - my, w: b[1][0] - b[0][0] + 2 * mx, h: b[1][1] - b[0][1] + 2 * my };
	const min = frame.w / 1400;
	const pad = frame.w * 0.02;
	const inside = ([x, y]) => x > frame.x - pad && x < frame.x + frame.w + pad && y > frame.y - pad && y < frame.y + frame.h + pad;
	const inFrame = (r) => r.some(inside);
	/** A line cut to the pieces that run inside the frame. */
	const clip = (ls) =>
		ls.flatMap((l) => {
			const out = [];
			let cur = [];
			for (const p of l) {
				if (inside(p)) cur.push(p);
				else if (cur.length) (cur.length > 1 && out.push(cur), (cur = []));
			}
			if (cur.length > 1) out.push(cur);
			return out;
		});

	/* the modern borders round about, drawn faintly; the land itself is read off the relief */
	const countryLines = clip(lines(mesh(world, world.objects.countries, (a, c) => a !== c), proj, min));

	if (statesTopo && !R.outer) {
		const geoms = statesTopo.objects.states.geometries;
		const nb = neighbors(geoms);
		const fill = new Array(geoms.length).fill(-1);
		/* greedy colouring, the most-bordered first */
		const order = geoms.map((_, i) => i).sort((a, c) => nb[c].length - nb[a].length);
		for (const i of order) {
			const used = new Set(nb[i].map((j) => fill[j]));
			let k = 0;
			while (used.has(k)) k++;
			fill[i] = k;
		}
		const all = feature(statesTopo, statesTopo.objects.states).features;
		states = all
			.map((f, i) => ({ id: f.id, name: f.properties.name, fill: STATE_FILLS[fill[i] % STATE_FILLS.length], rings: rings(f.geometry, proj, min) }))
			.filter((s) => !SKIP.has(s.id));
		stateLines = lines(
			mesh(statesTopo, statesTopo.objects.states, (a, c) => a !== c && !SKIP.has(a.id) && !SKIP.has(c.id)),
			proj,
			min
		);
	}

	/* rivers: Natural Earth's centrelines, named ones, in the frame */
	const rv = await cached('rivers-10m.geojson', 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_rivers_lake_centerlines.geojson');
	const rivers = [];
	for (const f of rv.features) {
		const rank = f.properties.scalerank ?? f.properties.ScaleRank ?? 9;
		if (rank > (R.riverRank ?? (id === 'america' ? 7 : 12)) || !f.geometry) continue;
		for (const l of clip(lines(f.geometry, proj, min))) rivers.push({ name: f.properties.name ?? '', rank, pts: l });
	}

	/* the relief grid over the frame */
	const nx = R.nx;
	const ny = Math.round((nx * frame.h) / frame.w);
	const grid = new Int16Array(nx * ny);
	let lo = Infinity;
	let hi = -Infinity;
	for (let j = 0; j < ny; j++) {
		const row = [];
		for (let i = 0; i < nx; i++) {
			const px = frame.x + (i / (nx - 1)) * frame.w;
			const py = frame.y + (j / (ny - 1)) * frame.h;
			const ll = proj.invert([px, py]);
			row.push(ll ? elevation(ll[0], ll[1], R.zoom) : Promise.resolve(-200));
		}
		(await Promise.all(row)).forEach((m, i) => {
			const v = Math.round(Math.max(-9000, Math.min(9000, m)));
			grid[j * nx + i] = v;
			lo = Math.min(lo, v);
			hi = Math.max(hi, v);
		});
		if (j % 60 === 0) console.log(`${id} row ${j}/${ny}`);
	}
	fs.writeFileSync(path.join(OUT, `${id}-terrain.bin`), Buffer.from(grid.buffer));
	const json = {
		id,
		outer: R.outer ?? null,
		projection: { ...R.projection, scale: proj.scale(), translate: proj.translate() },
		frame,
		nx,
		ny,
		lo,
		hi,
		countries: countryLines,
		states,
		stateLines,
		rivers
	};
	fs.writeFileSync(path.join(OUT, `${id}.json`), JSON.stringify(json));
	const kb = (f) => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0);
	console.log(`${id}: ${nx}×${ny} z${R.zoom} ${lo}…${hi} m · terrain ${kb(`${id}-terrain.bin`)} KB · json ${kb(`${id}.json`)} KB · ${rivers.length} river lines`);
}

const only = process.argv[2];
for (const id of Object.keys(REGIONS)) if (!only || only === id) await bake(id);
