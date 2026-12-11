<script lang="ts">
	/**
	 * Ground the Military layer tints: a battlefield in old blood with a faint hatch (the Hwangsan
	 * Plain, Jupil Mountain), the Liao marsh in reed olive, a ford's shallows and a landing shore in
	 * river teal. Each is a disc laid on the relief, soft at its rim, so it reads as ground, not a
	 * sticker. Rebuilt only when the ground under it changes.
	 */
	import { T, useThrelte } from '@threlte/core';
	import { BufferAttribute, BufferGeometry, Color, DoubleSide, ShaderMaterial } from 'three';
	import { onDestroy } from 'svelte';

	type Tint = 'battle' | 'marsh' | 'ford' | 'shore' | 'farm' | 'farmgreat' | 'ore-iron' | 'ore-gold' | 'ore-copper' | 'pasture' | 'hempfield' | 'kilnground' | 'quarry' | 'orchard' | 'woods' | 'tundra';
	let {
		areas,
		strips = [],
		ground,
		up,
		land = null
	}: {
		/** Each area's centre on the world plane, radius in world units, and tint. */
		areas: { key: string; c: [number, number]; r: number; tint: Tint }[];
		/** A pass's road: a dark band laid on the ground along world x, z points, `w` its half-width, the road dashed down its middle. */
		strips?: { key: string; pts: [number, number][]; w: number; warned: boolean }[];
		/** World height of the drawn ground at a world x, z. A new function means the ground moved. */
		ground: (wx: number, wz: number) => number;
		/** How far over the ground the disc floats, against flicker. */
		up: number;
		/** Dry land at a world x, z: where given, a disc fades out over the sea (a mine or a field never lies on water). */
		land?: ((wx: number, wz: number) => boolean) | null;
	} = $props();

	const { invalidate } = useThrelte();

	const LOOK: Record<Tint, { color: string; alpha: number; hatch: number; wobble?: number; plots?: number; metal?: number }> = {
		battle: { color: '#9a2414', alpha: 0.5, hatch: 1 },
		marsh: { color: '#6b7a2c', alpha: 0.45, hatch: 0.5 },
		ford: { color: '#2aa3c8', alpha: 0.45, hatch: 0 },
		shore: { color: '#3cc0c0', alpha: 0.4, hatch: 0 },
		/* the great farmlands: ripe-field gold, ruled in rows */
		/* the green the land cover already paints on Manchuria's and Siberia's grass and fields (Heewon, 2026-12-09:
		   "let's just use that for the plains"), no ruling; an uneven rim, so a plain is a plain and not a coin */
		farm: { color: '#8cb85c', alpha: 0.74, hatch: 0, wobble: 1, plots: 1 },
		farmgreat: { color: '#7fae4e', alpha: 0.86, hatch: 0, wobble: 1, plots: 1 },
		/* the ground a resource stands on (Heewon, 2026-12-10: features of the landscape, not tokens): a stain of its own colour round the outcrop, field or wood */
		/* iron- and gold-gilded ground (Heewon, 2026-12-10): the hills and valleys over the deposit are coated in the metal itself, faceted, streaked and glinting */
		'ore-iron': { color: '#7a8591', alpha: 0.93, hatch: 0, wobble: 1, metal: 1 },
		'ore-gold': { color: '#e0b035', alpha: 0.93, hatch: 0, wobble: 1, metal: 2 },
		'ore-copper': { color: '#5f9a82', alpha: 0.55, hatch: 0, wobble: 1 },
		pasture: { color: '#98bf5c', alpha: 0.62, hatch: 0, wobble: 1 },
		hempfield: { color: '#79a64a', alpha: 0.62, hatch: 0, wobble: 1 },
		kilnground: { color: '#a9623c', alpha: 0.5, hatch: 0, wobble: 1 },
		quarry: { color: '#b3b8be', alpha: 0.55, hatch: 0, wobble: 1 },
		orchard: { color: '#6fa84a', alpha: 0.58, hatch: 0, wobble: 1 },
		woods: { color: '#1f4a2c', alpha: 0.7, hatch: 0, wobble: 1 },
		tundra: { color: '#c9d3d8', alpha: 0.5, hatch: 0, wobble: 1 }
	};

	const mats = new Map<Tint, ShaderMaterial>();
	function matFor(t: Tint): ShaderMaterial {
		let m = mats.get(t);
		if (m) return m;
		const look = LOOK[t];
		m = new ShaderMaterial({
			uniforms: { color: { value: new Color(look.color) }, alpha: { value: look.alpha }, hatch: { value: look.hatch }, wobble: { value: look.wobble ?? 0 }, plots: { value: look.plots ?? 0 }, metal: { value: look.metal ?? 0 } },
			vertexShader: /* glsl */ `
				attribute float rr;
				attribute vec2 flat2;
				attribute float sd;
				attribute float dry;
				varying float vDry;
				varying float vR;
				varying vec2 vFlat;
				varying float vSeed;
				varying vec3 vW;
				void main() {
					vW = position;
					vDry = dry;
					vR = rr;
					vSeed = sd;
					vFlat = flat2;
					gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
				}
			`,
			fragmentShader: /* glsl */ `
				uniform vec3 color;
				uniform float alpha;
				uniform float hatch;
				uniform float wobble;
				uniform float plots;
				uniform float metal;
				varying vec3 vW;
				varying float vDry;
				varying float vSeed;
				varying float vR;
				varying vec2 vFlat;
				float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
				float vnoise(vec2 p) {
					vec2 i = floor(p);
					vec2 f = fract(p);
					f = f * f * (3.0 - 2.0 * f);
					return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
				}
				float relief(vec2 p) { return vnoise(p * 2.0) * 0.55 + vnoise(p * 5.5) * 0.3 + vnoise(p * 14.0) * 0.15; }
				void main() {
					/* an uneven rim: the disc's edge pulled in and out round its angle */
					float th = atan(vFlat.y, vFlat.x);
					float rim = 1.0 - wobble * (0.2 + 0.12 * sin(3.0 * th + vSeed) + 0.08 * sin(5.0 * th + 2.3 * vSeed) + 0.05 * sin(9.0 * th + vSeed * 0.7));
					float r = vR / rim;
					if (r > 1.0) discard;
					float body = 1.0 - smoothstep(metal > 0.5 ? 0.82 : 0.55, 1.0, r);
					float edge = (smoothstep(0.78, 0.9, r) * (1.0 - smoothstep(0.9, 1.0, r))) * (1.0 - wobble);
					/* diagonal hatching, a fixed count across the disc */
					float h = step(0.62, fract((vFlat.x + vFlat.y) * 7.0)) * hatch;
					float op = alpha * (body * (0.75 + 0.25 * h) + edge * 0.6);
					vec3 tint = mix(color, color * 0.55, h * 0.6);
					if (plots > 0.5) {
						/*
						 * Big, bright fields, as a town-builder game draws them (Heewon, 2026-12-10: like Trade Nations,
						 * the details larger and less minute): a few large plots of ripe wheat, green barley, young rice
						 * and paddy water, each ploughed in bold rows, parted by light dirt tracks.
						 */
						float ang = vSeed * 0.5;
						vec2 p = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * vFlat * 3.2;
						vec2 id = floor(p);
						vec2 f = fract(p);
						float hh = hash(id + floor(vSeed * 13.0));
						vec3 pc = hh < 0.28 ? vec3(0.94, 0.76, 0.28) : hh < 0.52 ? vec3(0.44, 0.72, 0.24) : hh < 0.74 ? vec3(0.66, 0.84, 0.34) : hh < 0.9 ? vec3(0.26, 0.56, 0.24) : vec3(0.36, 0.66, 0.62);
						float rows = 0.84 + 0.16 * step(0.5, fract((hh < 0.5 ? f.x : f.y) * 7.0));
						float track = max(max(step(f.x, 0.06), step(0.94, f.x)), max(step(f.y, 0.06), step(0.94, f.y)));
						tint = mix(pc * rows, vec3(0.78, 0.64, 0.42), track);
					}
					if (metal > 0.5) {
						/*
						 * Ore ground, as a strategy game paints it (Heewon, 2026-12-10: the coats looked odd): one calm
						 * wash of the metal's colour over the hills, darker in the folds, with a few bright veins of the
						 * metal running through it and a soft sheen where the light catches. No foil, no speckle.
						 */
						vec2 p = vFlat * 2.2 + vSeed * 1.7;
						float h0 = relief(p);
						vec3 dark = metal < 1.5 ? vec3(0.33, 0.37, 0.43) : vec3(0.72, 0.50, 0.12);
						vec3 lite = metal < 1.5 ? vec3(0.62, 0.68, 0.75) : vec3(0.98, 0.80, 0.34);
						tint = mix(dark, lite, smoothstep(0.25, 0.8, h0));
						float vein = 1.0 - smoothstep(0.0, 0.05, abs(vnoise(p * 3.0 + 7.3) - 0.5));
						tint = mix(tint, metal < 1.5 ? vec3(0.86, 0.9, 0.95) : vec3(1.0, 0.93, 0.6), vein * 0.75);
						vec3 V = normalize(cameraPosition - vW);
						float sheen = pow(max(V.y, 0.0), 6.0) * 0.18;
						tint += sheen;
						if (metal < 1.5) tint = mix(tint, vec3(0.55, 0.32, 0.18), smoothstep(0.7, 0.92, vnoise(p * 5.0 + 3.1)) * 0.35);
						op *= 0.86;
					}
					op *= smoothstep(0.35, 0.75, vDry);
					if (op < 0.004) discard;
					gl_FragColor = vec4(tint, op);
				}
			`,
			transparent: true,
			depthWrite: false,
			/* drawn a hair toward the eye, so the relief under it does not bite through */
			polygonOffset: true,
			polygonOffsetFactor: -2,
			polygonOffsetUnits: -6,
			side: DoubleSide,
			toneMapped: false
		});
		mats.set(t, m);
		return m;
	}

	/* cut fine, so the coat lies on the relief and is not pierced by it into scraps */
	const RINGS = 44;
	const SEGS = 132;
	const built = $derived.by(() =>
		areas.map((a) => {
			const n = (RINGS + 1) * SEGS;
			const pos = new Float32Array(n * 3);
			const rr = new Float32Array(n);
			const flat = new Float32Array(n * 2);
			const dry = new Float32Array(n).fill(1);
			const wet = a.tint === 'ford' || a.tint === 'shore' || !land;
			for (let i = 0; i <= RINGS; i++) {
				const f = i / RINGS;
				for (let j = 0; j < SEGS; j++) {
					const t = (j / SEGS) * Math.PI * 2;
					const x = a.c[0] + Math.cos(t) * a.r * f;
					const z = a.c[1] + Math.sin(t) * a.r * f;
					const v = i * SEGS + j;
					pos.set([x, ground(x, z) + up, z], v * 3);
					rr[v] = f;
					if (!wet && !land!(x, z)) dry[v] = 0;
					flat.set([Math.cos(t) * f, Math.sin(t) * f], v * 2);
				}
			}
			const idx: number[] = [];
			for (let i = 0; i < RINGS; i++)
				for (let j = 0; j < SEGS; j++) {
					const a0 = i * SEGS + j;
					const a1 = i * SEGS + ((j + 1) % SEGS);
					const b0 = a0 + SEGS;
					const b1 = a1 + SEGS;
					idx.push(a0, b0, a1, a1, b0, b1);
				}
			const g = new BufferGeometry();
			g.setAttribute('position', new BufferAttribute(pos, 3));
			g.setAttribute('rr', new BufferAttribute(rr, 1));
			g.setAttribute('flat2', new BufferAttribute(flat, 2));
			g.setAttribute('dry', new BufferAttribute(dry, 1));
			/* each disc its own uneven rim */
			const sd = [...a.key].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 9973, 7) / 9973 * 6.283;
			g.setAttribute('sd', new BufferAttribute(new Float32Array(n).fill(sd), 1));
			g.setIndex(idx);
			g.computeBoundingSphere();
			return { key: a.key, geo: g, mat: matFor(a.tint) };
		})
	);
	$effect(() => {
		const list = built;
		invalidate();
		return () => list.forEach((b) => b.geo.dispose());
	});
	onDestroy(() => mats.forEach((m) => m.dispose()));

	const stripMat = (warned: boolean) =>
		new ShaderMaterial({
			uniforms: { warned: { value: warned ? 1 : 0 } },
			vertexShader: /* glsl */ `
				attribute vec2 sv;
				varying vec2 vS;
				void main() {
					vS = sv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
				}
			`,
			fragmentShader: /* glsl */ `
				uniform float warned;
				varying vec2 vS;
				void main() {
					/* vS.x runs along the road in half-widths, vS.y across it, −1 to 1 */
					float across = abs(vS.y);
					float band = 1.0 - smoothstep(0.55, 1.0, across);
					float ends = smoothstep(0.0, 2.0, vS.x) ;
					vec3 dark = mix(vec3(0.09, 0.06, 0.04), vec3(0.24, 0.04, 0.02), warned);
					float road = (1.0 - smoothstep(0.08, 0.16, across)) * step(0.45, fract(vS.x * 0.25));
					vec3 lit = mix(vec3(0.95, 0.86, 0.68), vec3(1.0, 0.55, 0.42), warned);
					vec3 c = mix(dark, lit, road);
					gl_FragColor = vec4(c, max(band * 0.62, road * 0.95) * ends);
				}
			`,
			transparent: true,
			depthWrite: false,
			side: DoubleSide,
			toneMapped: false
		});
	const stripMats = [stripMat(false), stripMat(true)];
	onDestroy(() => stripMats.forEach((m) => m.dispose()));
	const builtStrips = $derived.by(() =>
		strips
			.filter((s) => s.pts.length > 1)
			.map((s) => {
				const n = s.pts.length;
				const pos = new Float32Array(n * 2 * 3);
				const sv = new Float32Array(n * 2 * 2);
				let run = 0;
				for (let i = 0; i < n; i++) {
					const [x, z] = s.pts[i];
					const [px, pz] = s.pts[Math.max(0, i - 1)];
					const [nx, nz] = s.pts[Math.min(n - 1, i + 1)];
					const dx = nx - px;
					const dz = nz - pz;
					const len = Math.hypot(dx, dz) || 1;
					const ox = (-dz / len) * s.w;
					const oz = (dx / len) * s.w;
					if (i) run += Math.hypot(x - s.pts[i - 1][0], z - s.pts[i - 1][1]) / s.w;
					for (const [k, side] of [[0, -1], [1, 1]] as const) {
						const wx = x + ox * side;
						const wz = z + oz * side;
						pos.set([wx, ground(wx, wz) + up * 1.5, wz], (i * 2 + k) * 3);
						sv.set([run, side], (i * 2 + k) * 2);
					}
				}
				/* fade in at both ends: `ends` reads the distance from the nearer end */
				const total = run;
				for (let i = 0; i < n * 2; i++) sv[i * 2] = Math.min(sv[i * 2], total - sv[i * 2]);
				const idx: number[] = [];
				for (let i = 0; i < n - 1; i++) {
					const a = i * 2;
					idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
				}
				const g = new BufferGeometry();
				g.setAttribute('position', new BufferAttribute(pos, 3));
				g.setAttribute('sv', new BufferAttribute(sv, 2));
				g.setIndex(idx);
				g.computeBoundingSphere();
				return { key: s.key, geo: g, mat: stripMats[s.warned ? 1 : 0] };
			})
	);
	$effect(() => {
		const list = builtStrips;
		invalidate();
		return () => list.forEach((b) => b.geo.dispose());
	});
</script>

{#each built as b (b.key)}
	<T.Mesh geometry={b.geo} material={b.mat} renderOrder={6} />
{/each}
{#each builtStrips as b (b.key)}
	<T.Mesh geometry={b.geo} material={b.mat} renderOrder={6} />
{/each}
