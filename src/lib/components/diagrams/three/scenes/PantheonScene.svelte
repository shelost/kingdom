<script lang="ts">
	/**
	 * The pantheon as tiers: Hannim's tall plinth at the back; his office Hanul
	 * and the three realm heads a step lower; their staff lower still and nearer,
	 * each by reporting line and labelled with their grade. Colours are the
	 * departments' (Hanul white, Seochun green, Isung red, Jeosung blue). `realm`
	 * narrows it to one department, Hannim's mandate line, or Tamla; 'realms'
	 * shows the heads only. Data: `$lib/pantheonTree`.
	 */
	import KitTree from '../KitTree.svelte';
	import KitLabel from '../KitLabel.svelte';
	import { HUE, box, getKit, treeLayout, type TreeLayout, type TreeLook, type TreeNode, type Vec3 } from '../kit.svelte';
	import { GOD_DEPARTMENTS } from '$lib/godRanks';
	import {
		normalizePantheonRealm,
		pantheonFoot,
		pantheonNodes,
		type PantheonNode
	} from '$lib/pantheonTree';

	let { step = 'courts', realm }: { step?: string; realm?: string } = $props();

	const kit = getKit();

	const COLOR: Record<PantheonNode['tone'], string> = {
		creator: HUE.gold,
		hanul: GOD_DEPARTMENTS.hanul.color,
		seochun: '#6fdb78',
		isung: '#ff4d4d',
		jeosung: '#4d8eff'
	};

	const focus = $derived(normalizePantheonRealm(realm));
	const items = $derived(pantheonNodes(focus, step));

	const DX = 1.35;
	const DZ = 1.7;

	/**
	 * The full chart as a 2×2 court: Hanul and Seochun at the back, Isung and
	 * Jeosung in front, each department its own small tree, Hannim raised over
	 * the middle. One long row of every god would be too wide to read.
	 */
	function courtLayout(all: PantheonNode[]): TreeLayout<PantheonNode> {
		const top = all.find((n) => !n.parent)!;
		const roots = all.filter((n) => n.parent === top.id);
		const subtree = (root: PantheonNode) => {
			const ids = new Set([root.id]);
			for (let grew = true; grew; ) {
				grew = false;
				for (const n of all)
					if (n.parent && ids.has(n.parent) && !ids.has(n.id)) {
						ids.add(n.id);
						grew = true;
					}
			}
			return all.filter((n) => ids.has(n.id)).map((n) => (n.id === root.id ? { ...n, parent: null } : n));
		};
		const parts = roots.map((r) => treeLayout(subtree(r), { dx: DX, dz: DZ }));
		const GAP = 2.2;
		const rowW = [parts[0].width + parts[1].width, parts[2].width + parts[3].width];
		const backD = Math.max(parts[0].depth, parts[1].depth);
		const frontD = Math.max(parts[2].depth, parts[3].depth);
		const total = backD + frontD + DZ * 2.8;
		const zBack = -total / 2 + 1.2 + backD / 2;
		const zFront = zBack + backD / 2 + DZ * 2.8 + frontD / 2;

		const nodes: TreeLayout<PantheonNode>['nodes'] = [];
		const links: TreeLayout<PantheonNode>['links'] = [];
		const Y = 0.02;
		const hz = -total / 2 - 0.4;
		nodes.push({ item: top, id: top.id, depth: 0, order: 0, x: 0, z: hz });
		parts.forEach((part, i) => {
			const row = i < 2 ? 0 : 1;
			const w = rowW[row] + GAP;
			const x0 = i % 2 === 0 ? -w / 2 + part.width / 2 : w / 2 - part.width / 2;
			const z0 = row === 0 ? zBack : zFront;
			for (const n of part.nodes)
				nodes.push({ ...n, depth: n.depth + 1, order: nodes.length, x: n.x + x0, z: n.z + z0 });
			for (const l of part.links)
				links.push({ ...l, depth: l.depth + 1, points: l.points.map(([x, y, z]) => [x + x0, y, z + z0] as Vec3) });
			const root = nodes.find((n) => n.id === roots[i].id)!;
			const side = root.x < 0 ? -1 : 1;
			const lane = row === 0 ? root.z : hz + 0.6;
			links.push({
				from: top.id,
				to: root.id,
				depth: 1,
				points:
					row === 0
						? [[0, Y, hz], [0, Y, lane], [root.x, Y, lane]]
						: [[0, Y, hz], [0, Y, hz + 0.6], [side * (w / 2 + 0.4), Y, hz + 0.6], [side * (w / 2 + 0.4), Y, root.z], [root.x, Y, root.z]]
			});
		});
		const width = Math.max(rowW[0], rowW[1]) + GAP + 1;
		return { nodes, links, width, depth: total + 1.2, maxDepth: Math.max(...nodes.map((n) => n.depth)) };
	}

	const layout = $derived(
		!focus && step !== 'realms' ? courtLayout(items) : treeLayout(items, { dx: 1.45, dz: 1.8 })
	);
	const HEIGHTS = [2.0, 1.4, 0.9, 0.6];

	$effect(() => {
		const half = Math.max(2.6, layout.width / 2 + 0.2);
		const d = layout.depth / 2;
		kit.fit(box(-half, half, -d - 0.9, d + 1.3, 2.8));
	});

	const look = (n: TreeNode<PantheonNode>): TreeLook => ({
		shape: n.item.tone === 'creator' && n.depth === 0 ? 'disc' : 'slab',
		size: n.item.tone === 'creator' && n.depth === 0 ? [0.6] : n.depth <= 1 ? [1.2, 0.85] : [1.0, 0.7],
		height: HEIGHTS[Math.min(n.depth + (focus && focus !== 'heaven' ? 1 : 0), 3)] * (n.item.retired ? 0.7 : 1),
		tone: n.depth === 0 ? 'hot' : 'accent',
		color: COLOR[n.item.tone],
		glow: n.depth === 0 ? 0.3 : 0
	});

	const front = $derived(Math.max(...layout.nodes.map((n) => n.z)));
	const foot = $derived(pantheonFoot(focus));
	const enOf = (n: PantheonNode) => {
		const dept = n.id.startsWith('dept:') && n.tone !== 'creator' ? GOD_DEPARTMENTS[n.tone] : null;
		if (dept) return `${dept.hanja} ${n.en}`;
		return n.grade ? `${n.en} · ${n.grade}` : n.en;
	};
</script>

{#key items.map((i) => i.id).join()}
	<KitTree {layout} {look} linkTone="base">
		{#snippet label(n, h)}
			<KitLabel
				at={[n.x, h + 0.36, n.z]}
				ko={n.item.ko}
				en={enOf(n.item)}
				size={n.depth === 0 ? 'md' : n.depth === 1 ? 'sm' : 'xs'}
				tone={n.depth === 0 ? 'strong' : 'accent'}
				accent={COLOR[n.item.tone]}
				delay={n.depth * 260 + n.order * 35 + 200}
			/>
		{/snippet}
	</KitTree>
{/key}

<KitLabel
	at={[0, 0.05, front + 1.0]}
	ko={foot.ko}
	en={foot.en}
	size="xs"
	tone="note"
	accent={HUE.pantheon}
	delay={step !== 'realms' || focus ? 1100 : 500}
/>
