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
		rise = 0.22,
		order = 0,
		still = false,
		hit = true,
		focused = false,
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
		/** How far below its place it starts its entrance. */
		rise?: number;
		/** Its place in the entrance, earliest first. */
		order?: number;
		still?: boolean;
		/** Whether the piece catches the pointer as one box. Off when its parts take the pointer themselves. */
		hit?: boolean;
		/** Picked: it floats up and out toward the camera while the page tells its story. */
		focused?: boolean;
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
			const up = 1 - Math.pow(1 - entering, 3);
			const goal = (focused ? Math.max(lift * 2.4, 0.04) : hovered === id ? lift : 0) - (1 - up) * rise;
			const gap = goal - raised.position.y;
			const out = focused ? 0.06 : 0;
			const drift = out - raised.position.z;
			if (Math.abs(gap) < 1e-5 && Math.abs(speed) < 1e-5 && Math.abs(drift) < 1e-5 && entering >= 1) return;
			raised.position.z += still ? drift : drift * Math.min(1, delta * 7);
			if (still) {
				raised.position.y = goal;
			} else {
				speed += (170 * gap - 2 * Math.sqrt(170) * speed) * Math.min(delta, 1 / 30);
				raised.position.y += speed * Math.min(delta, 1 / 30);
			}
			raised.scale.setScalar(0.92 + 0.08 * up);
			invalidate();
		},
		{ autoInvalidate: false }
	);
</script>

<T.Group {position} {rotation}>
	<T.Group bind:ref={raised}>
		{@render children()}
	</T.Group>
	{#if hit}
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
	{/if}
</T.Group>
