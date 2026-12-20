<script lang="ts">
	/**
	 * The wiki as a graph, after Obsidian's graph view: every entry a dot, every [[link]] in its note
	 * (docs/wiki/<shelf>/<id>.md) a line. Built by scripts/wiki-notes.mjs into wiki-graph.json.
	 * `?id=` opens the local graph around one entry; `depth` widens it to two steps.
	 * A bond (a relationship entry) is drawn as the line between its two people, not as a dot:
	 * the line is the entry, and hovering or clicking it opens the bond.
	 */
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { forceSimulation, forceLink, forceManyBody, forceX, forceY, forceCollide, type Simulation } from 'd3-force';
	import { select } from 'd3-selection';
	import { zoom as d3zoom, zoomIdentity, type ZoomTransform } from 'd3-zoom';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import WikiPeek from '$lib/components/WikiPeek.svelte';
	import { koChrome } from '$lib/uiLang';

	type Raw = { types: string[]; nodes: [string, string, string, string, string, number][]; links: [number, number, number][] };
	type N = { i: number; id: string; name: string; ko: string; shelf: string; eps: number; r: number; x?: number; y?: number; vx?: number; vy?: number; fx?: number | null; fy?: number | null };
	/** `entry` marks a line that is itself a wiki entry: a bond between its two people. */
	type L = { source: N; target: N; type: string; entry?: N };

	/** Every dot is a circle; its kind shows as its colour and as the icon before its name (Material Symbols). */
	const SHELVES: { id: string; en: string; ko: string; color: string; icon: string }[] = [
		{ id: 'characters', en: 'Characters', ko: '인물', color: '#d8b26a', icon: 'person' },
		{ id: 'gods', en: 'Gods', ko: '신', color: '#e07a5f', icon: 'auto_awesome' },
		{ id: 'places', en: 'Places', ko: '장소', color: '#6fa8dc', icon: 'location_on' },
		{ id: 'items', en: 'Items', ko: '물건', color: '#c9a0dc', icon: 'diamond' },
		{ id: 'bonds', en: 'Bonds', ko: '관계', color: '#e88fb0', icon: 'favorite' },
		{ id: 'groups', en: 'Groups', ko: '무리', color: '#93c47d', icon: 'groups' },
		{ id: 'clans', en: 'Clans', ko: '가문', color: '#b6d7a8', icon: 'family_history' },
		{ id: 'organizations', en: 'Orders', ko: '조직', color: '#76a5af', icon: 'account_balance' },
		{ id: 'nations', en: 'Nations', ko: '나라', color: '#f6b26b', icon: 'flag' },
		{ id: 'peoples', en: 'Peoples', ko: '겨레', color: '#ffd966', icon: 'diversity_3' },
		{ id: 'animals', en: 'Animals', ko: '동물', color: '#a2c4c9', icon: 'pets' },
		{ id: 'flowers', en: 'Flowers', ko: '꽃', color: '#ea9999', icon: 'local_florist' },
		{ id: 'events', en: 'Events', ko: '사건', color: '#cc6666', icon: 'event' },
		{ id: 'concepts', en: 'Ideas', ko: '개념', color: '#b4a7d6', icon: 'lightbulb' },
		{ id: 'culture', en: 'Culture', ko: '문화', color: '#d5a6bd', icon: 'palette' },
		{ id: 'languages', en: 'Tongues', ko: '말', color: '#9fc5e8', icon: 'translate' },
		{ id: 'other', en: 'Other', ko: '기타', color: '#999999', icon: 'more_horiz' }
	];
	const COLOR = new Map(SHELVES.map((s) => [s.id, s.color]));
	const ICON = new Map(SHELVES.map((s) => [s.id, s.icon]));
	const ICON_FONT = '"Material Symbols Outlined"';
	/** Rest length and pull of each kind of link: kin and bonds hold close, a nation holds loosely, so its people cluster round it. */
	const LINK_DISTANCE: Record<string, number> = { family: 22, between: 40, owner: 22, maker: 26, place: 30, member: 34, note: 30, nation: 70, mention: 46, scene: 52 };
	const LINK_STRENGTH: Record<string, number> = { family: 0.5, between: 0.5, owner: 0.5, maker: 0.4, place: 0.3, member: 0.2, note: 0.3, nation: 0.12, mention: 0.06, scene: 0.04 };
	const LINK_TYPES: { id: string; en: string; ko: string; on: boolean }[] = [
		{ id: 'family', en: 'Family', ko: '가족', on: true },
		{ id: 'between', en: 'Bonds', ko: '관계', on: true },
		{ id: 'owner', en: 'Held by', ko: '소유', on: true },
		{ id: 'maker', en: 'Made by', ko: '제작', on: true },
		{ id: 'place', en: 'Where', ko: '장소', on: true },
		{ id: 'member', en: 'Belongs to', ko: '소속', on: true },
		{ id: 'note', en: 'Written links', ko: '손으로 쓴 링크', on: true },
		{ id: 'nation', en: 'Nation', ko: '나라', on: true },
		/* The two loose kinds start off: with them on, the whole graph is one hairball. */
		{ id: 'mention', en: 'Named in its entry', ko: '본문에 나옴', on: false },
		{ id: 'scene', en: 'Same episodes', ko: '같은 회차', on: false }
	];

	let ko = $derived(koChrome());
	let canvas = $state<HTMLCanvasElement>();
	let wrap = $state<HTMLDivElement>();
	let raw = $state<Raw | null>(null);
	let shelvesOn = $state(new Set(SHELVES.map((s) => s.id)));
	let typesOn = $state(new Set(LINK_TYPES.filter((t) => t.on).map((t) => t.id)));
	let query = $state('');
	let hover = $state<N | null>(null);
	let hoverEdge = $state<L | null>(null);
	let w = $state(800);
	let h = $state(600);

	const focusId = $derived(page.url.searchParams.get('id'));
	/* A click opens the entry's wiki page beside the graph, as the wiki does; closing it keeps the local graph. */
	let peekShut = $state(false);
	let peekFull = $state(false);
	$effect(() => {
		void focusId;
		peekShut = false;
		peekFull = false;
	});
	const peeking = $derived(!!focusId && !peekShut);
	const depth = $derived(page.url.searchParams.get('depth') === '2' ? 2 : 1);

	/** How many entries each kind has, for the chips. */
	let shelfCount = $state<Record<string, number>>({});
	/** Once the reader pans or zooms, the view stops fitting itself to the graph. */
	let userMoved = false;

	let nodes: N[] = [];
	let links: L[] = [];
	/** Each bond entry and the line that stands for it. */
	let bondLine = new Map<N, L>();
	let adj = new Map<N, Set<N>>();
	let shown = $state.raw<{ nodes: N[]; links: L[] }>({ nodes: [], links: [] });
	let sim: Simulation<N, L> | null = null;
	let transform: ZoomTransform = zoomIdentity;
	let zoomer: ReturnType<typeof d3zoom<HTMLCanvasElement, unknown>> | null = null;

	const focus = $derived(raw && focusId ? (nodes.find((n) => n.id === focusId) ?? null) : null);
	const focusLine = $derived(focus ? (bondLine.get(focus) ?? null) : null);
	const neighbours = $derived.by(() => {
		void shown;
		if (!focus) return [];
		if (focusLine) return [focusLine.source, focusLine.target];
		return [...(adj.get(focus) ?? [])].sort((a, b) => b.eps - a.eps || a.name.localeCompare(b.name));
	});
	const hits = $derived.by(() => {
		void raw;
		const q = query.trim().toLowerCase();
		if (!q) return [];
		return nodes
			.filter((n) => n.name.toLowerCase().includes(q) || n.ko.includes(q) || n.id.includes(q))
			.sort((a, b) => b.eps - a.eps)
			.slice(0, 8);
	});

	onMount(() => {
		import('$lib/data/wiki-graph.json').then((m) => {
			const g = m.default as unknown as Raw;
			nodes = g.nodes.map(([id, name, ko, shelf, , eps], i) => ({ i, id, name, ko, shelf, eps, r: 3 }));
			/* A bond with its two people becomes the line between them; its other links stay in its note. */
			const pair = new Map<N, N[]>();
			for (const [a, b, t] of g.links) {
				if (g.types[t] !== 'between') continue;
				const [bond, person] = nodes[a].shelf === 'bonds' ? [nodes[a], nodes[b]] : [nodes[b], nodes[a]];
				if (bond.shelf === 'bonds' && person.shelf !== 'bonds') (pair.get(bond) ?? pair.set(bond, []).get(bond)!).push(person);
			}
			bondLine = new Map();
			for (const [bond, ps] of pair) if (ps.length === 2) bondLine.set(bond, { source: ps[0], target: ps[1], type: 'between', entry: bond });
			links = g.links
				.filter(([a, b]) => !bondLine.has(nodes[a]) && !bondLine.has(nodes[b]))
				.map(([a, b, t]) => ({ source: nodes[a], target: nodes[b], type: g.types[t] }));
			links.push(...bondLine.values());
			const count: Record<string, number> = {};
			for (const n of nodes) count[n.shelf] = (count[n.shelf] ?? 0) + 1;
			shelfCount = count;
			raw = g;
		});
		/* The icons draw on the canvas only once the font has come. */
		document.fonts
			?.load(`16px ${ICON_FONT}`, 'person')
			.then(() => {
				iconsReady = [...document.fonts].some((f) => f.family.includes('Material Symbols') && f.status === 'loaded');
				draw();
			})
			.catch(() => {});
		const ro = new ResizeObserver(() => {
			if (!wrap) return;
			w = wrap.clientWidth;
			h = wrap.clientHeight;
			draw();
		});
		if (wrap) ro.observe(wrap);
		return () => {
			ro.disconnect();
			sim?.stop();
		};
	});

	/* Rebuild what is shown when the data, filters or focus change. */
	$effect(() => {
		if (!raw || !canvas) return;
		const sOn = shelvesOn;
		const tOn = typesOn;
		const fid = focusId;
		const d = depth;
		let keep = new Set(nodes.filter((n) => sOn.has(n.shelf) && !bondLine.has(n)));
		let ls = links.filter((l) => tOn.has(l.type) && keep.has(l.source) && keep.has(l.target) && (!l.entry || sOn.has('bonds')));
		adj = new Map();
		for (const l of ls) {
			(adj.get(l.source) ?? adj.set(l.source, new Set()).get(l.source)!).add(l.target);
			(adj.get(l.target) ?? adj.set(l.target, new Set()).get(l.target)!).add(l.source);
		}
		const picked = fid ? nodes.find((n) => n.id === fid) : null;
		/* A bond's local graph is its two people and what surrounds them. */
		const line = picked ? bondLine.get(picked) : undefined;
		const f = line ? line.source : picked;
		if (f) {
			const local = new Set(line ? [line.source, line.target] : [f]);
			let ring = [...local];
			for (let k = 0; k < d; k++) {
				const next: N[] = [];
				for (const n of ring) for (const m of adj.get(n) ?? []) if (!local.has(m)) (local.add(m), next.push(m));
				ring = next;
			}
			keep = local;
			ls = ls.filter((l) => keep.has(l.source) && keep.has(l.target));
		}
		/* As in Obsidian, a dot grows with its links: Silla, Goguryeo and Baekje become the three hubs. */
		const deg = new Map<N, number>();
		for (const l of ls) {
			deg.set(l.source, (deg.get(l.source) ?? 0) + 1);
			deg.set(l.target, (deg.get(l.target) ?? 0) + 1);
		}
		for (const n of keep) n.r = 3 + Math.sqrt(deg.get(n) ?? 0) * 1.35;
		shown = { nodes: [...keep], links: ls };
		start(f ?? null, line?.target);
	});

	function start(f: N | null, g?: N) {
		sim?.stop();
		const { nodes: ns, links: ls } = shown;
		const local = !!f;
		for (const n of ns) {
			n.fx = null;
			n.fy = null;
		}
		if (f) {
			f.fx = g ? -90 : 0;
			f.fy = 0;
			if (g) {
				g.fx = 90;
				g.fy = 0;
			}
		} else {
			seed(ns, ls);
			/* In the whole graph the three kingdoms hold the corners of a triangle, and their people gather round each. */
			for (const [n, [x, y]] of CORNERS) {
				n.fx = x;
				n.fy = y;
			}
		}
		sim = forceSimulation<N, L>(ns)
			.force(
				'link',
				forceLink<N, L>(ls)
					.distance((l) => (LINK_DISTANCE[l.type] ?? 30) * (local ? 2.2 : 1) + l.source.r + l.target.r)
					.strength((l) => (LINK_STRENGTH[l.type] ?? 0.3) * (local || (l.type !== 'mention' && l.type !== 'scene') ? 1 : 0.08))
			)
			.force('charge', forceManyBody<N>().strength((n) => (local ? -380 : -40) - n.r * n.r * (local ? 0.5 : 1.6)).distanceMax(local ? 700 : 900))
			.force('x', forceX<N>(0).strength(local ? 0.02 : 0.012))
			.force('y', forceY<N>(0).strength(local ? 0.02 : 0.012))
			.force('collide', forceCollide<N>((n) => n.r + 2))
			.force('home', local ? null : clusterForce(ns, ls))
			.alphaDecay(0.02)
			.on('tick', () => {
				draw();
				// While the layout settles, keep it in frame until the reader takes over.
				if (!userMoved && sim && sim.alpha() > 0.05 && ++ticks % 12 === 0) fit(false);
			})
			.on('end', () => {
				if (!userMoved) fit(false);
			});
		ticks = 0;
		userMoved = false;
		if (!zoomer && canvas) {
			zoomer = d3zoom<HTMLCanvasElement, unknown>()
				.scaleExtent([0.05, 8])
				/* A press on a dot drags the dot (below); anywhere else pans. */
				.filter((ev: MouseEvent) => !ev.button && !(ev.type === 'mousedown' && nodeAt(ev)))
				.on('zoom', (e) => {
					transform = e.transform;
					if (e.sourceEvent) userMoved = true;
					draw();
				});
			select(canvas).call(zoomer);
		}
		if (canvas && zoomer) select(canvas).call(zoomer.transform, zoomIdentity.translate(local && peeking ? Math.max(w / 2 - 200, w * 0.3) : w / 2, h / 2).scale(local ? 0.9 : 0.28));
	}

	let ticks = 0;
	/** Zoom so every shown entry fits the stage, with a margin (and the open entry panel kept clear). */
	function fit(byHand = true) {
		if (!canvas || !zoomer || !shown.nodes.length) return;
		if (byHand) userMoved = false;
		let x0 = Infinity,
			y0 = Infinity,
			x1 = -Infinity,
			y1 = -Infinity;
		for (const n of shown.nodes) {
			x0 = Math.min(x0, n.x! - n.r);
			y0 = Math.min(y0, n.y! - n.r);
			x1 = Math.max(x1, n.x! + n.r);
			y1 = Math.max(y1, n.y! + n.r);
		}
		const pad = 48;
		const room = peeking ? Math.max(w * 0.55, w - 420) : w;
		const k = Math.min(4, Math.max(0.05, Math.min((room - pad * 2) / Math.max(1, x1 - x0), (h - pad * 2) / Math.max(1, y1 - y0))));
		const t = zoomIdentity.translate(room / 2 - ((x0 + x1) / 2) * k, h / 2 - ((y0 + y1) / 2) * k).scale(k);
		select(canvas).call(zoomer.transform, t);
	}
	function zoomBy(f: number) {
		if (!canvas || !zoomer) return;
		userMoved = true;
		select(canvas).call(zoomer.scaleBy, f, [w / 2, h / 2]);
	}

	/* The first time the whole graph is laid out, the nations start apart and each entry starts by its own. */
	let seeded = false;
	/** Until the icon font has come, a canvas icon would draw as its name in letters; leave it out. */
	let iconsReady = false;
	const CORNERS = new Map<N, [number, number]>();
	function seed(ns: N[], ls: L[]) {
		if (seeded) return;
		seeded = true;
		const hubs = ns.filter((n) => n.shelf === 'nations').sort((a, b) => b.r - a.r);
		hubs.forEach((h, i) => {
			const a = (i / hubs.length) * Math.PI * 2 - Math.PI / 2;
			const d = i < 3 ? 520 : 900;
			h.x = Math.cos(a + (i < 3 ? 0 : 0.5)) * d;
			h.y = Math.sin(a + (i < 3 ? 0 : 0.5)) * d;
		});
		/* The three kingdoms take the corners of a triangle. */
		const three = ['nation-silla', 'nation-goguryeo', 'nation-baekje'].map((id) => ns.find((n) => n.id === id)).filter((n): n is N => !!n);
		/* Goguryeo north, Silla south-east, Baekje south-west, as on the map. */
		const at: Record<string, number> = { 'nation-goguryeo': -Math.PI / 2, 'nation-silla': Math.PI / 6, 'nation-baekje': (5 * Math.PI) / 6 };
		for (const h of three) {
			h.x = Math.cos(at[h.id]) * 620;
			h.y = Math.sin(at[h.id]) * 620;
			CORNERS.set(h, [h.x, h.y]);
		}
		const home = new Map<N, N>();
		for (const l of ls) if (l.type === 'nation' && !home.has(l.source)) home.set(l.source, l.target);
		for (const n of ns) {
			if (n.shelf === 'nations') continue;
			const h = home.get(n);
			const a = Math.random() * Math.PI * 2;
			const d = Math.random() * 160;
			n.x = (h?.x ?? 0) + Math.cos(a) * d;
			n.y = (h?.y ?? 0) + Math.sin(a) * d;
		}
	}

	/* Each entry leans toward its nation, so Silla, Goguryeo and Baekje gather their own clusters. */
	function clusterForce(ns: N[], ls: L[]) {
		const home = new Map<N, N>();
		for (const l of ls) if (l.type === 'nation' && !home.has(l.source)) home.set(l.source, l.target);
		const force = (alpha: number) => {
			for (const n of ns) {
				const h = home.get(n);
				if (!h || h === n) continue;
				n.vx! += (h.x! - n.x!) * 0.16 * alpha;
				n.vy! += (h.y! - n.y!) * 0.16 * alpha;
			}
		};
		return force;
	}

	function css(name: string, fallback: string) {
		return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
	}

	function draw() {
		if (!canvas) return;
		const dpr = devicePixelRatio || 1;
		if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
		if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
		const c = canvas.getContext('2d')!;
		c.setTransform(dpr, 0, 0, dpr, 0, 0);
		c.clearRect(0, 0, w, h);
		c.translate(transform.x, transform.y);
		c.scale(transform.k, transform.k);
		const lit = hover ?? focus;
		const near = lit ? (adj.get(lit) ?? new Set<N>()) : null;
		const fg = css('--fg', '#ece9e4');
		const faint = css('--fg-faint', '#7f7a72');
		const bg = css('--bg', '#141312');
		/** With something lit, what is not next to it steps back, as in Obsidian. */
		const ring = lit ? new Set<N>([lit, ...(near ?? [])]) : null;

		/* Each nation glows faintly behind its people, so the clusters read at a glance. */
		if (!focus) {
			for (const n of shown.nodes) {
				if (n.shelf !== 'nations' || n.r < 8) continue;
				const rad = n.r * 9;
				const g = c.createRadialGradient(n.x!, n.y!, 0, n.x!, n.y!, rad);
				g.addColorStop(0, 'rgba(246, 178, 107, 0.10)');
				g.addColorStop(1, 'rgba(246, 178, 107, 0)');
				c.fillStyle = g;
				c.globalAlpha = ring && !ring.has(n) ? 0.3 : 1;
				c.beginPath();
				c.arc(n.x!, n.y!, rad, 0, Math.PI * 2);
				c.fill();
			}
		}

		const thin = 0.6 / Math.sqrt(transform.k);
		const litLine = hoverEdge ?? focusLine;
		const bondColor = COLOR.get('bonds')!;
		for (const l of shown.links) {
			const on = lit && (l.source === lit || l.target === lit);
			if (l.entry) {
				/* A bond is an entry of its own: drawn thicker, in the bond colour. */
				c.strokeStyle = bondColor;
				c.lineWidth = (l === litLine ? 3.2 : 1.6) / Math.sqrt(transform.k);
				c.globalAlpha = l === litLine ? 1 : on ? 0.95 : lit ? 0.12 : 0.6;
			} else {
				c.strokeStyle = on ? COLOR.get(lit!.shelf)! : faint;
				c.lineWidth = on ? thin * 2 : thin;
				c.globalAlpha = on ? 0.9 : lit ? 0.05 : l.type === 'scene' || l.type === 'mention' ? 0.16 : 0.3;
			}
			c.beginPath();
			c.moveTo(l.source.x!, l.source.y!);
			c.lineTo(l.target.x!, l.target.y!);
			c.stroke();
		}
		for (const n of shown.nodes) {
			c.globalAlpha = ring && !ring.has(n) ? 0.16 : 1;
			c.fillStyle = COLOR.get(n.shelf) ?? '#999';
			c.beginPath();
			c.arc(n.x!, n.y!, n.r, 0, Math.PI * 2);
			c.fill();
			// A thin ring of the ground keeps touching dots apart.
			c.strokeStyle = bg;
			c.lineWidth = 0.8 / transform.k;
			c.stroke();
			if (n === lit || (litLine && (n === litLine.source || n === litLine.target))) {
				c.strokeStyle = fg;
				c.lineWidth = 1.5 / transform.k;
				c.stroke();
			}
		}
		/* Names: the big ones always, the rest once zoomed in, the lit one's circle always. */
		c.fillStyle = fg;
		c.textAlign = 'center';
		c.textBaseline = 'top';
		const size = 11 / Math.min(transform.k, 1.5);
		c.font = `${size}px system-ui, sans-serif`;
		/* Names never pile up: the lit entry and its neighbours first, then the biggest; a name that
		   would land on one already written waits until the reader zooms in. */
		const rank = (n: N) => (n === lit ? 1e6 : 0) + (near?.has(n) ? 1e5 : 0) + n.r;
		const order = [...shown.nodes].sort((a, b) => rank(b) - rank(a));
		const boxes: [number, number, number, number][] = [];
		for (const n of order) {
			// Collisions keep names apart, so more of them can show at every zoom.
			const show = n === lit || near?.has(n) || n.r * transform.k > 1.7 || transform.k > 1.2;
			if (!show) continue;
			if (ring && !ring.has(n)) continue;
			c.globalAlpha = n === lit ? 1 : 0.85;
			const big = n.r > 14;
			const fs = big ? size * 1.5 : size;
			const label = ko && n.ko ? n.ko : n.name;
			const font = `${big ? 600 : 400} ${fs}px system-ui, sans-serif`;
			c.font = font;
			const tw = c.measureText(label).width;
			const iw = iconsReady ? fs * 1.15 : 0;
			const x0 = n.x! - (tw + iw) / 2;
			const y0 = n.y! + n.r + 2 / transform.k;
			const box: [number, number, number, number] = [x0, y0, x0 + tw + iw, y0 + fs * 1.15];
			if (n !== lit && boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
			boxes.push(box);
			// A dark band under each name keeps it legible over the lines.
			c.save();
			c.globalAlpha *= 0.7;
			c.fillStyle = bg;
			c.fillRect(box[0] - 2 / transform.k, box[1], box[2] - box[0] + 4 / transform.k, box[3] - box[1]);
			c.restore();
			c.textAlign = 'left';
			c.font = `${fs}px ${ICON_FONT}`;
			c.fillStyle = COLOR.get(n.shelf) ?? fg;
			if (iconsReady) c.fillText(ICON.get(n.shelf) ?? '', x0, y0);
			c.font = font;
			c.fillStyle = fg;
			c.fillText(label, x0 + iw, y0);
			c.textAlign = 'center';
		}
		/* A bond's name sits on its line when it is lit, or once zoomed well in. */
		c.font = `italic ${size}px system-ui, sans-serif`;
		c.fillStyle = bondColor;
		c.textBaseline = 'bottom';
		for (const l of shown.links) {
			if (!l.entry || !(l === litLine || transform.k > 2.2)) continue;
			c.globalAlpha = 1;
			const e = l.entry;
			c.fillText(ko && e.ko ? e.ko : e.name, (l.source.x! + l.target.x!) / 2, (l.source.y! + l.target.y!) / 2 - 2 / transform.k);
		}
		c.globalAlpha = 1;
	}

	function nodeAt(ev: MouseEvent): N | null {
		if (!canvas) return null;
		const rect = canvas.getBoundingClientRect();
		const [x, y] = transform.invert([ev.clientX - rect.left, ev.clientY - rect.top]);
		let best: N | null = null;
		let bestD = Infinity;
		for (const n of shown.nodes) {
			const d = Math.hypot(n.x! - x, n.y! - y);
			if (d < Math.max(n.r + 3 / transform.k, 6 / transform.k) && d < bestD) (best = n), (bestD = d);
		}
		return best;
	}

	/* Drag a dot and the graph follows it, as in Obsidian; a press without a drag opens the entry. */
	let dragging: { n: N; x: number; y: number; moved: boolean } | null = null;
	function onDown(ev: PointerEvent) {
		const n = nodeAt(ev);
		if (!n || ev.button) return;
		dragging = { n, x: ev.clientX, y: ev.clientY, moved: false };
		canvas?.setPointerCapture(ev.pointerId);
		n.fx = n.x;
		n.fy = n.y;
		sim?.alphaTarget(0.25).restart();
	}
	function onDrag(ev: PointerEvent) {
		if (!dragging || !canvas) return;
		if (Math.hypot(ev.clientX - dragging.x, ev.clientY - dragging.y) > 4) dragging.moved = true;
		const rect = canvas.getBoundingClientRect();
		const [x, y] = transform.invert([ev.clientX - rect.left, ev.clientY - rect.top]);
		dragging.n.fx = x;
		dragging.n.fy = y;
	}
	function onUp(ev: PointerEvent) {
		if (!dragging) return;
		const { n, moved } = dragging;
		dragging = null;
		canvas?.releasePointerCapture(ev.pointerId);
		sim?.alphaTarget(0);
		if (n !== focus) {
			n.fx = null;
			n.fy = null;
		}
		if (!moved) open(n.id);
	}

	/** The bond line under the pointer, if no dot is. */
	function edgeAt(ev: MouseEvent): L | null {
		if (!canvas) return null;
		const rect = canvas.getBoundingClientRect();
		const [x, y] = transform.invert([ev.clientX - rect.left, ev.clientY - rect.top]);
		let best: L | null = null;
		let bestD = 5 / transform.k;
		for (const l of shown.links) {
			if (!l.entry) continue;
			const ax = l.source.x!, ay = l.source.y!, bx = l.target.x!, by = l.target.y!;
			const dx = bx - ax, dy = by - ay;
			const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
			const d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
			if (d < bestD) (best = l), (bestD = d);
		}
		return best;
	}

	function onMove(ev: MouseEvent) {
		if (dragging) return;
		const n = nodeAt(ev);
		const e = n ? null : edgeAt(ev);
		if (n !== hover || e !== hoverEdge) {
			hover = n;
			hoverEdge = e;
			if (canvas) canvas.style.cursor = n || e ? 'pointer' : '';
			if (!sim || sim.alpha() < 0.02) draw();
		}
	}

	function open(id: string | null, d = depth) {
		const u = new URL(page.url);
		if (id) u.searchParams.set('id', id);
		else u.searchParams.delete('id');
		if (d === 2) u.searchParams.set('depth', '2');
		else u.searchParams.delete('depth');
		query = '';
		goto(u, { keepFocus: true, noScroll: true });
	}

	function toggle(set: Set<string>, id: string) {
		const next = new Set(set);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		return next;
	}

	/* "/" finds an entry; Escape leaves the local graph. */
	let findInput = $state<HTMLInputElement>();
	function onKey(e: KeyboardEvent) {
		const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
		if (e.key === '/' && !typing) {
			e.preventDefault();
			findInput?.focus();
		} else if (e.key === 'Escape') {
			if (query) query = '';
			else if (focusId && !typing) open(null);
		}
	}
	/** Double-click a kind to see it alone; double-click it again to see every kind. */
	function only(id: string) {
		shelvesOn = shelvesOn.size === 1 && shelvesOn.has(id) ? new Set(SHELVES.map((x) => x.id)) : new Set([id]);
	}

	const wikiHref = (id: string) => resolve(`/wiki?id=${encodeURIComponent(id)}`);
	const shelfName = (id: string) => {
		const s = SHELVES.find((x) => x.id === id);
		return s ? (ko ? s.ko : s.en) : id;
	};
</script>

<svelte:head>
	<title>{focus ? `${focus.name} · Graph` : 'Graph · Wiki · King for All'}</title>
	<meta name="description" content="Every wiki entry and every link between them: people, gods, places, items, bonds and groups." />
</svelte:head>

<svelte:window onkeydown={onKey} />

<main class="graph">
	<SiteNavSpace />
	<header class="top">
		<a class="back" href={resolve('/wiki')}><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span>{ko ? '위키' : 'Wiki'}</a>
		<h1>{ko ? '연결도' : 'Graph'}</h1>
		<label class="find">
			<span class="sr">{ko ? '찾기' : 'Find an entry'}</span>
			<input type="search" bind:this={findInput} bind:value={query} placeholder={ko ? '찾기' : 'Find an entry'} autocomplete="off" spellcheck="false" onkeydown={(e) => e.key === 'Enter' && hits[0] && open(hits[0].id)} />
			{#if hits.length}
				<ul class="hits">
					{#each hits as n (n.id)}
						<li><button type="button" onclick={() => open(n.id)}><span class="material-symbols-outlined kind" style:color={COLOR.get(n.shelf)} aria-hidden="true">{ICON.get(n.shelf)}</span>{ko && n.ko ? n.ko : n.name}<small>{shelfName(n.shelf)}</small></button></li>
					{/each}
				</ul>
			{/if}
		</label>
	</header>

	<div class="body">
		<div class="stage" bind:this={wrap}>
			<canvas
				bind:this={canvas}
				onmousemove={onMove}
				onmouseleave={() => ((hover = null), (hoverEdge = null), draw())}
				onclick={(e) => {
					if (nodeAt(e)) return;
					const l = edgeAt(e);
					if (l?.entry) open(l.entry.id);
				}}
				onpointerdown={onDown}
				onpointermove={onDrag}
				onpointerup={onUp}
				onpointercancel={onUp}
				aria-label={ko ? '위키 연결도' : 'Graph of the wiki'}
			></canvas>
			{#if !raw}<p class="loading">{ko ? '불러오는 중…' : 'Loading…'}</p>{/if}
			{#if hoverEdge?.entry && hoverEdge !== focusLine}
				<p class="tip"><span class="material-symbols-outlined kind" style:color={COLOR.get('bonds')} aria-hidden="true">favorite</span>{hoverEdge.entry.name}{hoverEdge.entry.ko ? ` ${hoverEdge.entry.ko}` : ''} · {shelfName('bonds')}</p>
			{:else if hover && hover !== focus}
				<p class="tip"><span class="material-symbols-outlined kind" style:color={COLOR.get(hover.shelf)} aria-hidden="true">{ICON.get(hover.shelf)}</span>{hover.name}{hover.ko ? ` ${hover.ko}` : ''} · {shelfName(hover.shelf)}</p>
			{/if}
			<div class="zoom" role="group" aria-label={ko ? '확대' : 'Zoom'}>
				<button type="button" onclick={() => zoomBy(1.5)} aria-label={ko ? '확대' : 'Zoom in'}><span class="material-symbols-outlined" aria-hidden="true">add</span></button>
				<button type="button" onclick={() => zoomBy(1 / 1.5)} aria-label={ko ? '축소' : 'Zoom out'}><span class="material-symbols-outlined" aria-hidden="true">remove</span></button>
				<button type="button" onclick={() => fit()} aria-label={ko ? '전체 맞춤' : 'Fit to view'}><span class="material-symbols-outlined" aria-hidden="true">fit_screen</span></button>
			</div>
			<p class="count">{shown.nodes.length} {ko ? '항목' : 'entries'} · {shown.links.length} {ko ? '링크' : 'links'}</p>
		</div>

		<aside class="side">
			{#if focus}
				<section class="card">
					<p class="eyebrow"><span class="material-symbols-outlined kind" style:color={COLOR.get(focus.shelf)} aria-hidden="true">{ICON.get(focus.shelf)}</span>{shelfName(focus.shelf)}</p>
					<h2>{focus.name} {#if focus.ko}<span class="ko">{focus.ko}</span>{/if}</h2>
					<p class="row">
						<a href={wikiHref(focus.id)}>{ko ? '위키에서 읽기' : 'Open in the wiki'}</a>
						<button type="button" class:on={depth === 2} onclick={() => open(focus.id, depth === 2 ? 1 : 2)}>{ko ? '두 걸음' : 'Two steps'}</button>
						<button type="button" onclick={() => open(null)}>{ko ? '전체' : 'Whole graph'}</button>
					</p>
					<p class="note">{ko ? '규칙 노트' : 'Rules note'}: <code>docs/wiki/{focus.shelf}/{focus.id}.md</code></p>
					{#if neighbours.length}
						<ul class="near">
							{#each neighbours as n (n.id)}
								<li><button type="button" onclick={() => open(n.id)}><span class="material-symbols-outlined kind" style:color={COLOR.get(n.shelf)} aria-hidden="true">{ICON.get(n.shelf)}</span>{ko && n.ko ? n.ko : n.name}</button></li>
							{/each}
						</ul>
					{/if}
				</section>
			{:else}
				<p class="lede">
					{ko
						? '위키의 모든 항목과 그 사이의 모든 링크. 관계는 두 사람 사이의 분홍 선이다. 점이나 선을 누르면 그 둘레만 보인다.'
						: 'Every wiki entry, and every link between them. A bond is the pink line between its two people. Click a dot or a line to see only what surrounds it.'}
				</p>
				<p class="keys">
					{ko ? '/ 찾기 · Esc 전체로 · 종류를 두 번 누르면 그것만' : '/ to find · Esc for the whole graph · double-click a kind to see it alone'}
				</p>
			{/if}

			<fieldset>
				<legend>{ko ? '항목' : 'Entries'}</legend>
				{#each SHELVES as s (s.id)}
					<button type="button" class="chip" class:on={shelvesOn.has(s.id)} aria-pressed={shelvesOn.has(s.id)} onclick={() => (shelvesOn = toggle(shelvesOn, s.id))}
						ondblclick={() => only(s.id)}
						><span class="material-symbols-outlined kind" style:color={s.color} aria-hidden="true">{s.icon}</span>{ko ? s.ko : s.en}{#if shelfCount[s.id]}<span class="n">{shelfCount[s.id]}</span>{/if}</button
					>
				{/each}
			</fieldset>
			<fieldset>
				<legend>{ko ? '링크' : 'Links'}</legend>
				{#each LINK_TYPES as t (t.id)}
					<button type="button" class="chip" class:on={typesOn.has(t.id)} aria-pressed={typesOn.has(t.id)} onclick={() => (typesOn = toggle(typesOn, t.id))}>{ko ? t.ko : t.en}</button>
				{/each}
			</fieldset>
		</aside>
	</div>
</main>

{#if focusId && !peekShut}
	<WikiPeek
		docked
		selectedId={focusId}
		expanded={peekFull}
		onBack={() => (peekFull ? (peekFull = false) : (peekShut = true))}
		onOpen={(id) => open(id)}
		onExpand={() => (peekFull = true)}
		onCollapse={() => (peekFull = false)}
	/>
{/if}

<style lang="scss">
	.graph {
		display: flex;
		flex-direction: column;
		height: 100dvh;
		color: var(--fg);
	}
	.top {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.5rem 1.25rem 0.75rem;
		h1 {
			margin: 0;
			font-family: var(--serif);
			font-size: 1.6rem;
			font-weight: 500;
			letter-spacing: -0.02em;
			color: var(--fg-strong);
		}
	}
	.back {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		font-family: var(--ui);
		font-size: 0.8rem;
		padding: 0.3rem 0.65rem 0.3rem 0.45rem;
		border-radius: 999px;
		color: var(--fg-dim);
		text-decoration: none;
		transition: color 160ms var(--ease), background-color 160ms var(--ease);
		.material-symbols-outlined {
			font-size: 1rem;
		}
		&:hover {
			color: var(--fg-strong);
			background: color-mix(in srgb, var(--fg) 6%, transparent);
		}
	}
	.find {
		position: relative;
		margin-left: auto;
		width: min(18rem, 45vw);
		input {
			width: 100%;
			height: 2.3rem;
			padding: 0 0.95rem;
			border: 1px solid color-mix(in srgb, var(--fg) 9%, transparent);
			border-radius: var(--radius-pill);
			background: color-mix(in srgb, var(--panel) 70%, transparent);
			color: var(--fg);
			font: inherit;
			font-size: 0.85rem;
			outline: none;
			transition: border-color 160ms var(--ease), box-shadow 200ms var(--ease-out);
			&:focus {
				border-color: color-mix(in srgb, var(--gold) 45%, transparent);
				box-shadow: 0 0 0 4px color-mix(in srgb, var(--gold) 12%, transparent);
			}
		}
	}
	.hits {
		position: absolute;
		z-index: 3;
		top: calc(100% + 0.3rem);
		left: 0;
		right: 0;
		margin: 0;
		padding: 0.3rem;
		list-style: none;
		background: var(--panel);
		border: 1px solid var(--hairline);
		border-radius: 14px;
		box-shadow: 0 18px 40px -16px rgba(0, 0, 0, 0.45);
		animation: hits-in 160ms var(--ease-out);
		transform-origin: top center;
		button {
			display: flex;
			align-items: center;
			gap: 0.45rem;
			width: 100%;
			padding: 0.35rem 0.5rem;
			border: 0;
			border-radius: var(--radius);
			background: transparent;
			color: var(--fg);
			font: inherit;
			font-size: 0.85rem;
			text-align: left;
			cursor: pointer;
			&:hover {
				background: var(--bg-raised);
			}
		}
		small {
			margin-left: auto;
			color: var(--fg-faint);
			font-size: 0.72rem;
		}
	}
	.kind {
		flex: 0 0 auto;
		margin-right: 0.3rem;
		font-size: 1.05em;
		line-height: 1;
		vertical-align: -0.15em;
	}
	.body {
		flex: 1 1 auto;
		display: grid;
		grid-template-columns: 1fr 19rem;
		min-height: 0;
	}
	.stage {
		position: relative;
		min-height: 0;
		overflow: hidden;
		margin: 0 0 0.75rem 0.75rem;
		border: 1px solid var(--hairline);
		border-radius: 18px;
		background: color-mix(in srgb, var(--panel) 35%, transparent);
		canvas {
			display: block;
			width: 100%;
			height: 100%;
			touch-action: none;
		}
	}
	.loading,
	.tip,
	.count {
		position: absolute;
		margin: 0;
		font-family: var(--ui);
		font-size: 0.78rem;
		color: var(--fg-dim);
		pointer-events: none;
	}
	.loading {
		inset: 45% 0 auto;
		text-align: center;
	}
	.tip {
		left: 1rem;
		top: 0.8rem;
		padding: 0.35rem 0.75rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-pill);
		background: color-mix(in srgb, var(--panel) 85%, transparent);
		backdrop-filter: blur(10px);
		color: var(--fg);
	}
	.count {
		right: 1rem;
		bottom: 0.7rem;
		font-variant-numeric: tabular-nums;
		color: var(--fg-faint);
	}
	.side {
		overflow-y: auto;
		padding: 0.4rem 1.25rem 2rem;
		font-family: var(--ui);
		font-size: 0.85rem;
	}
	.lede {
		margin: 0 0 1rem;
		color: var(--fg-dim);
		line-height: 1.5;
	}
	.card {
		margin-bottom: 1.2rem;
		h2 {
			margin: 0.2rem 0 0.5rem;
			font-family: var(--serif);
			font-size: 1.3rem;
			color: var(--fg-strong);
		}
		.ko {
			font-size: 0.95rem;
			color: var(--fg-dim);
		}
	}
	.eyebrow {
		display: flex;
		align-items: center;
		margin: 0;
		font-size: 0.78rem;
		font-weight: 500;
		color: var(--fg-faint);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		align-items: center;
		margin: 0 0 0.6rem;
		a {
			color: var(--gold);
		}
		button {
			padding: 0.2rem 0.6rem;
			border: 0;
			border-radius: var(--radius-pill);
			background: color-mix(in srgb, var(--fg) 5%, transparent);
			color: var(--fg-dim);
			font: inherit;
			font-size: 0.78rem;
			cursor: pointer;
			transition: background-color 160ms var(--ease), color 160ms var(--ease);
			&.on,
			&:hover {
				color: var(--fg-strong);
				background: color-mix(in srgb, var(--fg) 11%, transparent);
			}
		}
	}
	.note {
		margin: 0 0 0.6rem;
		color: var(--fg-faint);
		font-size: 0.74rem;
		code {
			font-size: 0.72rem;
			word-break: break-all;
		}
	}
	.near {
		margin: 0;
		padding: 0;
		list-style: none;
		max-height: 40vh;
		overflow-y: auto;
		button {
			display: flex;
			align-items: center;
			width: 100%;
			padding: 0.22rem 0.3rem;
			border: 0;
			border-radius: var(--radius);
			background: transparent;
			color: var(--fg);
			font: inherit;
			text-align: left;
			cursor: pointer;
			&:hover {
				background: var(--bg-raised);
			}
		}
	}
	fieldset {
		margin: 0 0 1rem;
		padding: 0;
		border: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		legend {
			margin-bottom: 0.5rem;
			font-size: 0.78rem;
			font-weight: 500;
			color: var(--fg-faint);
		}
	}
	.chip {
		display: inline-flex;
		align-items: center;
		height: 1.85rem;
		padding: 0 0.7rem;
		border: 1px solid transparent;
		border-radius: var(--radius-pill);
		background: transparent;
		color: var(--fg-faint);
		font: inherit;
		font-size: 0.78rem;
		cursor: pointer;
		transition:
			background-color 160ms var(--ease),
			color 160ms var(--ease),
			transform 140ms var(--ease-out);
		.kind {
			opacity: 0.35;
			transition: opacity 160ms var(--ease);
		}
		&:hover:not(.on) {
			color: var(--fg-dim);
			background: color-mix(in srgb, var(--fg) 5%, transparent);
		}
		&:active {
			transform: scale(0.97);
		}
		&:focus-visible {
			outline: 2px solid var(--gold);
			outline-offset: 2px;
		}
		&.on {
			color: var(--fg-strong);
			background: color-mix(in srgb, var(--fg) 9%, transparent);
			.kind {
				opacity: 1;
			}
		}
	}
	.chip .n {
		margin-left: 0.35rem;
		font-size: 0.7rem;
		font-variant-numeric: tabular-nums;
		color: var(--fg-faint);
	}
	.keys {
		margin: -0.4rem 0 1rem;
		font-size: 0.72rem;
		color: var(--fg-faint);
	}
	.zoom {
		position: absolute;
		left: 0.75rem;
		bottom: 0.75rem;
		display: flex;
		flex-direction: column;
		padding: 0.2rem;
		border: 1px solid var(--hairline);
		border-radius: 14px;
		background: color-mix(in srgb, var(--panel) 85%, transparent);
		backdrop-filter: blur(10px);
		button {
			display: grid;
			place-items: center;
			width: 2rem;
			height: 2rem;
			border: 0;
			border-radius: 10px;
			background: transparent;
			color: var(--fg-dim);
			cursor: pointer;
			transition:
				background-color 160ms var(--ease),
				color 160ms var(--ease),
				transform 140ms var(--ease-out);
			.material-symbols-outlined {
				font-size: 1.15rem;
			}
			&:hover {
				color: var(--fg-strong);
				background: color-mix(in srgb, var(--fg) 8%, transparent);
			}
			&:active {
				transform: scale(0.94);
			}
			&:focus-visible {
				outline: 2px solid var(--gold);
				outline-offset: 1px;
			}
		}
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
	@keyframes hits-in {
		from {
			opacity: 0;
			transform: translateY(-4px) scale(0.98);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.hits {
			animation: none;
		}
		.chip,
		.row button,
		.find input,
		.zoom button {
			transition: none;
		}
	}
	@media (max-width: 760px) {
		.stage {
			margin: 0 0.5rem;
		}
		.body {
			grid-template-columns: 1fr;
			grid-template-rows: 62dvh auto;
		}
		.side {
			border-left: 0;
		}
	}
</style>
