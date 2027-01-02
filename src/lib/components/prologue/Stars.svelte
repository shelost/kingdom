<script lang="ts">
	import { onMount } from 'svelte';
	import { preload, still } from '$lib/prologue/art';
	import { COAST, EMOTION, EMOTIONS, REALMS, lerp, ramp, type RealmId } from '$lib/prologue/script';
	import EmotionNotes from './EmotionNotes.svelte';
	import type { Now } from './Shell.svelte';

	let { now }: { now: Now } = $props();

	type Pt = [number, number];
	/** A figure in the sky: strokes joined star to star, in a 100 × 60 box. */
	type Fig = { lines: Pt[][]; color?: string };

	const ring = (cx: number, cy: number, r: number, n = 10): Pt[] => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos((i / n) * 6.283) * r, cy + Math.sin((i / n) * 6.283) * r] as Pt);
	const land = (pts: Pt[]): Pt[] => [...pts, pts[0]].map(([x, y]) => [50 + (x - 34) * 0.62, y * 0.62 - 1] as Pt);
	const tree = (x: number): Pt[][] => [[[x, 46], [x, 10]], ...[20, 30, 40].flatMap((y) => [[[x - 7, y - 5], [x - 7, y], [x + 7, y], [x + 7, y - 5]] as Pt[]])];

	const DIPPER: Pt[] = [[8, 16], [24, 10], [38, 15], [50, 23], [53, 40], [73, 44], [78, 26]];

	const FIGS: Record<string, Fig> = {
		tigers: {
			lines: [
				[[6, 20], [12, 30], [22, 31], [40, 26], [55, 28], [64, 21], [68, 15], [72, 21], [78, 28], [69, 35], [57, 40], [59, 53]],
				[[57, 40], [38, 42], [22, 31]],
				[[38, 42], [26, 53]],
				[[77, 30], [93, 24]],
				[[93, 22], [96, 15], [91, 9], [97, 2]]
			],
			color: '#f2b25a'
		},
		heaven: {
			lines: [ring(38, 44, 9), [[24, 34], [62, 34], [66, 24], [24, 24], [24, 34]], [[50, 24], [50, 8]], [[34, 8], [66, 8], [60, 3], [40, 3], [34, 8]], [[44, 24], [44, 15]], [[96, -4], [84, 6], [72, 16]]],
			color: '#ffe6a0'
		},
		love: {
			lines: [[[50, 54], [50, 4]], [[50, 30], [38, 16]], [[50, 24], [63, 11]], [[50, 38], [60, 30]], [[30, 54], [30, 36], [41, 39]], ring(30, 31, 3, 6), [[70, 54], [70, 36], [59, 39]], ring(70, 31, 3, 6), [[45, 54], [45, 47]]],
			color: '#ffb8c2'
		},
		wanggum: {
			lines: [[[10, 54], [50, 22], [90, 54]], ring(50, 8, 6), [[50, 22], [50, 15]], [[30, 54], [30, 44]], [[40, 54], [40, 46]], [[60, 54], [60, 46]], [[70, 54], [70, 44]], [[50, 2], [50, -4]], [[58, 8], [66, 8]], [[42, 8], [34, 8]]],
			color: '#ffd36a'
		},
		invasion: {
			lines: [...Array.from({ length: 8 }, (_, i) => [[8 + i * 10, 54], [20 + i * 10, 10], [23 + i * 10, 16]] as Pt[]), [[30, 20], [42, 18], [41, 26], [29, 28]]],
			color: '#ff5a3c'
		},
		refugees: {
			lines: [-2.6, -1.9, -1.1, -0.3, 0.5, 1.2, 2].map((a) => [1, 2, 3, 4].map((d) => [50 + Math.sin(a) * d * 11, 30 - Math.cos(a) * d * 7] as Pt)),
			color: '#cfe0ff'
		},
		crown: {
			lines: [[[22, 50], [78, 50], [78, 44], [22, 44], [22, 50]], ...tree(50), ...tree(30).map((l) => l.map(([x, y]) => [x, y + 6] as Pt)), ...tree(70).map((l) => l.map(([x, y]) => [x, y + 6] as Pt))],
			color: '#ffe08a'
		}
	};
	const COASTLINE = land(COAST);
	const REALM_LINES = Object.fromEntries((Object.keys(REALMS) as RealmId[]).map((id) => [id, land(REALMS[id].shape)])) as Record<RealmId, Pt[]>;
	const MAP_BEATS = ['goguryeo', 'silla', 'baekje', 'samhan', 'century'];
	const DIPPER_BEATS = ['generation', 'every', 'heard', ...EMOTIONS.map((e) => `feel-${e.id}`)];

	let vw = $state(1200);
	let vh = $state(700);
	let canvas: HTMLCanvasElement;

	let emo = $derived(now.beat.emo ? EMOTION[now.beat.emo] : null);
	let emoIndex = $derived(emo ? EMOTIONS.indexOf(emo) : -1);
	/** Sky box to screen. */
	let unit = $derived(Math.min((vw * 0.62) / 100, (vh * 0.58) / 60));
	const sx = (x: number) => vw * 0.5 + (x - 50) * unit;
	const sy = (y: number) => vh * 0.42 + (y - 28) * unit;
	/** While one of the seven is told, the sky is drawn in on its star, which is carried to the lens. */
	let zoom = $derived(emo ? ramp(now.k, 0, 0.16) * (1 - ramp(now.k, 0.9, 1)) : 0);
	let lens = $derived({ x: vw * (vw > 760 ? 0.68 : 0.5), y: vh * (vw > 760 ? 0.44 : 0.36), d: Math.min(vh * 0.56, vw * (vw > 760 ? 0.4 : 0.7)) });
	let lensCut = $derived(now.k < 0.4 ? 0 : now.k < 0.7 ? 1 : 2);

	const prog = (id: string) => {
		const j = now.tl.beats.findIndex((b) => b.id === id);
		return j < 0 || j < now.i ? 1 : j > now.i ? 0 : now.k;
	};

	const field = Array.from({ length: 520 }, (_, i) => {
		const r = Math.sqrt(((i * 7919) % 1000) / 1000);
		return { r, a: (i * 2.39996) % 6.283, m: 0.4 + (((i * 31) % 97) / 97) ** 3 * 1.8, ph: i };
	});

	function strokes(g: CanvasRenderingContext2D, lines: Pt[][], u: number, color: string, alpha: number): void {
		if (alpha <= 0.01 || u <= 0) return;
		const total = lines.reduce((s, l) => s + l.length - 1, 0);
		let budget = u * total;
		g.strokeStyle = color;
		g.fillStyle = '#fffbe8';
		g.shadowColor = color;
		for (const line of lines) {
			if (budget <= 0) break;
			g.globalAlpha = alpha * 0.75;
			g.lineWidth = 1.2;
			g.shadowBlur = 8;
			g.beginPath();
			g.moveTo(sx(line[0][0]), sy(line[0][1]));
			let last = 0;
			for (let i = 1; i < line.length && budget > 0; i++) {
				const part = Math.min(1, budget);
				g.lineTo(sx(lerp(line[i - 1][0], line[i][0], part)), sy(lerp(line[i - 1][1], line[i][1], part)));
				budget -= 1;
				if (part === 1) last = i;
			}
			g.stroke();
			g.globalAlpha = alpha;
			g.shadowBlur = 14;
			for (let i = 0; i <= last; i++) {
				const tw = 1 + Math.sin(now.t * 3 + line[i][0] * 0.7 + line[i][1]) * 0.25;
				g.beginPath();
				g.arc(sx(line[i][0]), sy(line[i][1]), 2.1 * tw, 0, 6.3);
				g.fill();
			}
		}
		g.globalAlpha = 1;
		g.shadowBlur = 0;
	}

	function figure(g: CanvasRenderingContext2D, id: string, u: number, alpha: number): void {
		if (FIGS[id]) return strokes(g, FIGS[id].lines, u, FIGS[id].color ?? '#ffe6a0', alpha);
		if (MAP_BEATS.includes(id)) {
			strokes(g, [COASTLINE], id === 'goguryeo' ? ramp(u, 0, 0.35) : 1, '#9fb0d0', alpha * 0.55);
			for (const r of Object.keys(REALMS) as RealmId[]) {
				const p = id === 'samhan' || id === 'century' ? 1 : prog(r);
				strokes(g, [REALM_LINES[r]], ramp(p, 0.2, 0.75), REALMS[r].color, alpha);
				if (p > 0.6) {
					const c = land([REALMS[r].capital])[0];
					g.globalAlpha = alpha * ramp(p, 0.6, 0.8);
					g.fillStyle = REALMS[r].color;
					g.font = `700 ${Math.max(13, unit * 2.6)}px 'Stele Text', 'Noto Serif KR', serif`;
					g.textAlign = 'center';
					g.fillText(now.ko ? REALMS[r].ko : REALMS[r].en, sx(c[0]), sy(c[1]) + unit * 5);
					g.globalAlpha = 1;
				}
			}
			return;
		}
		if (DIPPER_BEATS.includes(id)) {
			const lit = prog('generation');
			strokes(g, [[...DIPPER, DIPPER[3]]], ramp(lit, 0.6, 1), '#9fb0d0', alpha * 0.6 * (1 - zoom * 0.6));
			EMOTIONS.forEach((e, i) => {
				const on = ramp(lit, i * 0.09, i * 0.09 + 0.12);
				if (on <= 0) return;
				const told = prog(`feel-${e.id}`);
				const [x, y] = [sx(DIPPER[i][0]), sy(DIPPER[i][1])];
				const size = (3 + told * 2.5 + Math.sin(now.t * 2.4 + i) * 0.6) * on;
				g.globalAlpha = alpha * on;
				g.shadowColor = e.color;
				g.shadowBlur = 26;
				g.fillStyle = e.color;
				g.beginPath();
				g.arc(x, y, size * 1.6, 0, 6.3);
				g.fill();
				g.fillStyle = '#fffbe8';
				g.beginPath();
				g.arc(x, y, size * 0.7, 0, 6.3);
				g.fill();
				g.shadowBlur = 0;
				if (told > 0.05 && !emo) {
					g.globalAlpha = alpha * Math.min(1, told * 3);
					g.font = `600 ${Math.max(11, unit * 1.7)}px 'Newsreader', 'Stele Text', 'Noto Serif KR', serif`;
					g.textAlign = 'center';
					g.fillText(now.ko ? e.ko : e.en, x, y + unit * 4.4);
				}
				g.globalAlpha = 1;
			});
		}
	}

	function paint(): void {
		const g = canvas?.getContext('2d');
		if (!g) return;
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		if (canvas.width !== Math.round(vw * dpr) || canvas.height !== Math.round(vh * dpr)) {
			canvas.width = Math.round(vw * dpr);
			canvas.height = Math.round(vh * dpr);
		}
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		const sky = g.createLinearGradient(0, 0, 0, vh);
		const hot = now.beat.act === 'fall' ? ramp(now.k, 0, 0.2) * (now.beat.id === 'invasion' ? 1 : 1 - now.k) : 0;
		sky.addColorStop(0, '#03050d');
		sky.addColorStop(0.7, hot ? `rgb(${Math.round(16 + hot * 50)},${Math.round(24 - hot * 8)},56)` : '#101838');
		sky.addColorStop(1, hot ? '#5a1c18' : '#27305a');
		g.fillStyle = sky;
		g.fillRect(0, 0, vw, vh);

		g.save();
		if (emo) {
			const z = 1 + zoom * 1.3;
			const fx = lerp(sx(DIPPER[emoIndex][0]), lens.x, 0) ;
			const fy = sy(DIPPER[emoIndex][1]);
			g.translate(lerp(0, lens.x - fx, zoom), lerp(0, lens.y - fy, zoom));
			g.translate(fx, fy);
			g.scale(z, z);
			g.translate(-fx, -fy);
		}
		// the turning sky and the rings of the old chart
		const cx = vw * 0.5;
		const cy = vh * 0.42;
		const R = Math.hypot(vw, vh) * 0.62;
		const spin = now.t * 0.012;
		for (const s of field) {
			const a = s.a + spin;
			const x = cx + Math.cos(a) * s.r * R;
			const y = cy + Math.sin(a) * s.r * R * 0.92;
			g.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(now.t * 0.8 + s.ph));
			g.fillStyle = s.ph % 9 === 0 ? '#ffd9a0' : '#e8eeff';
			g.fillRect(x, y, s.m, s.m);
		}
		g.globalAlpha = 1;
		g.strokeStyle = 'rgba(231,197,106,0.16)';
		g.lineWidth = 1;
		const ringR = Math.min(vw, vh) * 0.5;
		for (const f of [0.34, 0.66, 0.98]) {
			g.beginPath();
			g.arc(cx, cy, ringR * f, 0, 6.3);
			g.stroke();
		}
		for (let i = 0; i < 28; i++) {
			const a = (i / 28) * 6.283 + spin;
			g.beginPath();
			g.moveTo(cx + Math.cos(a) * ringR * (i % 7 === 0 ? 0.34 : 0.94), cy + Math.sin(a) * ringR * (i % 7 === 0 ? 0.34 : 0.94));
			g.lineTo(cx + Math.cos(a) * ringR * 0.98, cy + Math.sin(a) * ringR * 0.98);
			g.stroke();
		}

		const fade = now.i > 0 ? ramp(now.local, 0, 0.9) : 1;
		const prev = now.i > 0 ? now.tl.beats[now.i - 1].id : null;
		const kind = (id: string) => (FIGS[id] ? id : MAP_BEATS.includes(id) ? 'map' : DIPPER_BEATS.includes(id) ? 'dipper' : id);
		const same = prev !== null && kind(prev) === kind(now.beat.id);
		if (prev && !same && fade < 1) figure(g, prev, 1, 1 - fade);
		figure(g, now.beat.id === 'title' ? 'crown' : now.beat.id, now.beat.id === 'title' ? 1 : ramp(now.local, 0.2, Math.min(4, now.beat.dur * 0.6)), same ? 1 : fade);
		g.restore();

		// the hills, and the star tower she reads it from
		g.fillStyle = '#04060c';
		g.beginPath();
		g.moveTo(0, vh);
		for (let x = 0; x <= vw; x += 10) g.lineTo(x, vh * 0.9 - Math.sin(x * 0.004 + 1) * vh * 0.03 - Math.sin(x * 0.013) * vh * 0.012);
		g.lineTo(vw, vh);
		g.fill();
		const h = vh * 0.2;
		const bx = vw * 0.1;
		const by = vh * 0.92;
		g.beginPath();
		g.moveTo(bx - h * 0.27, by);
		g.bezierCurveTo(bx - h * 0.27, by - h * 0.5, bx - h * 0.15, by - h * 0.7, bx - h * 0.15, by - h * 0.92);
		g.lineTo(bx - h * 0.18, by - h * 0.92);
		g.lineTo(bx - h * 0.18, by - h);
		g.lineTo(bx + h * 0.18, by - h);
		g.lineTo(bx + h * 0.18, by - h * 0.92);
		g.lineTo(bx + h * 0.15, by - h * 0.92);
		g.bezierCurveTo(bx + h * 0.15, by - h * 0.7, bx + h * 0.27, by - h * 0.5, bx + h * 0.27, by);
		g.fill();
		g.fillStyle = '#e8552b';
		g.fillRect(bx - 2, by - h - 9, 4, 9);
		g.beginPath();
		g.arc(bx, by - h - 11, 2.6, 0, 6.3);
		g.fill();
	}

	$effect(() => {
		void now.t;
		void vw;
		void vh;
		paint();
	});

	onMount(() => preload(EMOTIONS.flatMap((e) => e.stills.slice(0, 3))));
</script>

<div class="stars" bind:clientWidth={vw} bind:clientHeight={vh}>
	<canvas bind:this={canvas}></canvas>
	{#if emo}
		<div class="lens" style:--c={emo.color} style:left="{lens.x}px" style:top="{lens.y}px" style:width="{lens.d}px" style:transform="translate(-50%, -50%) scale({zoom})" style:opacity={Math.min(1, zoom * 1.6)}>
			{#each emo.stills.slice(0, 3) as id, n (id)}
				<img src={still(id)} alt="" style:opacity={n <= lensCut ? 1 : 0} style:transform="scale({1.25 - now.k * 0.12})" />
			{/each}
		</div>
		{#key emo.id}
			<EmotionNotes emotion={emo} k={now.k} ko={now.ko} mark={false} />
		{/key}
	{/if}
	{#if now.beat.id === 'century' || now.beat.id === 'invasion'}
		{@const y = now.beat.id === 'invasion' ? -108 : Math.round(-108 + 740 * ramp(now.k, 0.02, 0.5))}
		<span class="year" style:opacity={ramp(now.k, 0, 0.08) * (1 - ramp(now.k, 0.88, 1))}>{Math.abs(y)}<small>{y < 0 ? 'BC' : 'AD'}</small></span>
	{/if}
	{#if now.beat.id === 'title'}
		<h1 style:opacity={ramp(now.k, 0.1, 0.35)} style:letter-spacing="{0.3 - 0.2 * ramp(now.k, 0, 0.8)}em">{now.ko ? '삼한왕검' : 'The King for All'}<small>{now.ko ? 'The King for All' : '삼한왕검'}</small></h1>
	{/if}
</div>

<style lang="scss">
	.stars,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.lens {
		position: absolute;
		aspect-ratio: 1;
		border-radius: 50%;
		overflow: hidden;
		box-shadow:
			0 0 0 2px var(--c),
			0 0 0 9px rgba(0, 0, 0, 0.55),
			0 0 0 10px rgba(231, 197, 106, 0.5),
			0 0 80px 10px var(--c);
		img {
			position: absolute;
			inset: 0;
			width: 100%;
			height: 100%;
			object-fit: cover;
			transition: opacity 0.5s;
		}
		&::after {
			content: '';
			position: absolute;
			inset: 0;
			border-radius: 50%;
			box-shadow: inset 0 0 60px 20px rgba(0, 0, 0, 0.75);
		}
	}
	.year {
		position: absolute;
		right: 6vw;
		top: 8vh;
		font: 900 clamp(2rem, 7vw, 5rem) / 1 'Playfair Display', serif;
		font-variant-numeric: tabular-nums;
		color: #ffe9b0;
		small {
			margin-left: 0.3em;
			font: 700 0.24em 'Inter', sans-serif;
			letter-spacing: 0.2em;
		}
	}
	h1 {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 15vh;
		margin: 0;
		text-align: center;
		font: 900 clamp(2.2rem, 8vw, 6rem) / 1 'Playfair Display', 'Stele Text', 'Noto Serif KR', serif;
		color: #ffe9b0;
		text-shadow: 0 0 0.6em rgba(255, 200, 90, 0.5);
		small {
			display: block;
			margin-top: 0.7em;
			font: 600 0.22em/1 'Inter', 'Stele Text', 'Noto Serif KR', sans-serif;
			letter-spacing: 0.5em;
			color: #f4efe2;
		}
	}
</style>
