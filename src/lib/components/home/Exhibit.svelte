<script lang="ts">
	/**
	 * One thing in the home gallery you can point at. An invisible box catches the pointer;
	 * while it is hovered the piece lifts a little on a spring, and a click opens it. On first
	 * paint every piece rises into place in turn, so the room assembles itself.
	 */
	import type { Snippet } from 'svelte';
	import { T, useTask, useThrelte } from '@threlte/core';
	import { BoxGeometry, MeshBasicMaterial, type Group } from 'three';

	let {
		id,
		size,
		hovered,
		onhover,
		onpick,
		position = [0, 0, 0],
		rotation = [0, 0, 0],
		lift = 0.035,
		order = 0,
		still = false,
		children
	}: {
		id: string;
		size: [number, number, number];
		hovered: string | null;
		onhover: (id: string | null) => void;
		onpick: (id: string) => void;
		position?: [number, number, number];
		rotation?: [number, number, number];
		lift?: number;
		/** Its place in the entrance, earliest first. */
		order?: number;
		still?: boolean;
		children: Snippet;
	} = $props();

	const { invalidate } = useThrelte();

	const box = $derived(new BoxGeometry(size[0], size[1], size[2]));
	const hidden = new MeshBasicMaterial({ visible: false });
	$effect(() => {
		const used = box;
		return () => used.dispose();
	});
	$effect(() => () => hidden.dispose());

	let raised = $state.raw<Group | undefined>();
	/** Seconds since mount, for the entrance. */
	let age = 0;
	let speed = 0;

	useTask(
		(delta) => {
			if (!raised) return;
			age += delta;
			const entering = still ? 1 : Math.min(1, Math.max(0, (age - 0.15 - order * 0.07) / 0.9));
			/* Ease out of the floor, then settle on a spring while hovered. */
			const rise = 1 - Math.pow(1 - entering, 3);
			const goal = (hovered === id ? lift : 0) - (1 - rise) * 0.22;
			const gap = goal - raised.position.y;
			if (Math.abs(gap) < 1e-5 && Math.abs(speed) < 1e-5 && entering >= 1) return;
			if (still) {
				raised.position.y = goal;
			} else {
				speed += (170 * gap - 2 * Math.sqrt(170) * speed) * Math.min(delta, 1 / 30);
				raised.position.y += speed * Math.min(delta, 1 / 30);
			}
			raised.scale.setScalar(0.92 + 0.08 * rise);
			invalidate();
		},
		{ autoInvalidate: false }
	);
</script>

<T.Group {position} {rotation}>
	<T.Group bind:ref={raised}>
		{@render children()}
	</T.Group>
	<T.Mesh
		geometry={box}
		material={hidden}
		position.y={size[1] / 2}
		onclick={(e: { stopPropagation: () => void }) => {
			e.stopPropagation();
			onpick(id);
		}}
		onpointerenter={(e: { stopPropagation: () => void }) => {
			e.stopPropagation();
			onhover(id);
		}}
		onpointerleave={() => hovered === id && onhover(null)}
	/>
</T.Group>
