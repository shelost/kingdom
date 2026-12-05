<script lang="ts">
	/**
	 * One volume as the read page draws it (`books/VolumeBook.svelte`): a page block between two
	 * cloth boards, the cover on the front board, the number and title on the spine. Kept apart
	 * from that component because it imports the whole chronicle through `$lib/books`.
	 */
	import { T, useThrelte } from '@threlte/core';
	import { CanvasTexture, Color, MeshStandardMaterial, SRGBColorSpace } from 'three';
	import type { HomeVolume } from '$lib/server/home';
	import { picture } from './homePicture';

	let {
		volume,
		ko,
		/** Whether to load the cover picture onto the front board. */
		withCover = false,
		onhover,
		onleave,
		onpick
	}: {
		volume: HomeVolume;
		ko: boolean;
		withCover?: boolean;
		onhover?: () => void;
		onleave?: () => void;
		onpick?: () => void;
	} = $props();

	const { invalidate } = useThrelte();
	const BOARD = 0.0028;
	const PAGE_IN = 0.006;
	const w = $derived(volume.size[0]);
	const h = $derived(volume.size[1]);
	const d = $derived(volume.size[2]);

	const cloth = $derived(new Color(volume.spine));
	const paper = new MeshStandardMaterial({ color: '#ede4d1', roughness: 0.92 });
	const coverMat = new MeshStandardMaterial({ roughness: 0.38, metalness: 0.04 });
	const backMat = new MeshStandardMaterial({ roughness: 0.48, metalness: 0.05 });
	const spineMat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, metalness: 0.04, emissiveIntensity: 0.14 });

	$effect(() => {
		coverMat.color.copy(cloth);
		backMat.color.copy(cloth);
		spineMat.emissive.copy(cloth);
		invalidate();
	});

	/** The read page's spine: number at the head, title running down, dark rules at the edges. */
	function paintSpine(v: HomeVolume, korean: boolean): CanvasTexture {
		const c = document.createElement('canvas');
		c.width = 96;
		c.height = 512;
		const ctx = c.getContext('2d')!;
		ctx.fillStyle = v.spine;
		ctx.fillRect(0, 0, 96, 512);
		ctx.fillStyle = 'rgba(0,0,0,0.18)';
		ctx.fillRect(0, 0, 7, 512);
		ctx.fillRect(89, 0, 7, 512);
		ctx.fillStyle = v.ink || '#f4efe4';
		ctx.textAlign = 'center';
		ctx.font = korean ? '700 34px "Black Han Sans", "Noto Sans KR", sans-serif' : '700 28px Inter, "Noto Sans KR", sans-serif';
		ctx.fillText(String(v.number).padStart(2, '0'), 48, 64);
		const label = (korean ? v.title.ko : v.title.en).replace(/\s+/g, ' ');
		const split = !korean ? label.indexOf(', ') : -1;
		const name = split > 0 ? label.slice(0, split) : label.length > 18 ? label.slice(0, 18) : label;
		const sub = split > 0 ? label.slice(split + 2) : '';
		ctx.save();
		ctx.translate(48, 308);
		ctx.rotate(-Math.PI / 2);
		ctx.font = korean
			? `${name.length > 8 ? 600 : 700} ${name.length > 8 ? 22 : 28}px "Black Han Sans", "Noto Sans KR", sans-serif`
			: `${name.length > 8 ? 500 : 600} ${name.length > 8 ? 20 : 24}px Platypi, "Noto Serif KR", serif`;
		ctx.fillText(name, 0, sub ? -6 : 8);
		if (sub) {
			ctx.font = '500 15px Platypi, "Noto Serif KR", serif';
			ctx.fillText(sub, 0, 16);
		}
		ctx.restore();
		const t = new CanvasTexture(c);
		t.colorSpace = SRGBColorSpace;
		t.anisotropy = 8;
		return t;
	}

	$effect(() => {
		const v = volume;
		const korean = ko;
		let gone = false;
		const apply = () => {
			if (gone) return;
			const prev = spineMat.map;
			spineMat.map = paintSpine(v, korean);
			spineMat.needsUpdate = true;
			prev?.dispose();
			invalidate();
		};
		apply();
		void Promise.all([document.fonts.load('600 24px Platypi'), document.fonts.load('700 28px Inter'), document.fonts.load('700 28px "Black Han Sans"')]).then(apply);
		return () => {
			gone = true;
		};
	});

	/* The cover goes on once it has loaded; until then (or if it never does) the board stays cloth. */
	$effect(() => {
		if (!withCover || !volume.cover) return;
		let gone = false;
		picture(volume.cover, (t) => {
			if (gone) return;
			coverMat.map = t;
			coverMat.color.set('#ffffff');
			coverMat.needsUpdate = true;
			invalidate();
		});
		return () => {
			gone = true;
		};
	});

	$effect(() => () => {
		spineMat.map?.dispose();
		for (const m of [paper, coverMat, backMat, spineMat]) m.dispose();
	});

	const handlers = $derived({
		onpointerenter: (e: { stopPropagation: () => void }) => {
			if (!onhover) return;
			e.stopPropagation();
			onhover();
		},
		onpointerleave: () => onleave?.(),
		onclick: (e: { stopPropagation: () => void }) => {
			if (!onpick) return;
			e.stopPropagation();
			onpick();
		}
	});
</script>

<T.Mesh castShadow receiveShadow material={paper} {...handlers}>
	<T.BoxGeometry args={[w - PAGE_IN, h - PAGE_IN, d]} />
</T.Mesh>
<T.Mesh castShadow receiveShadow position={[0, 0, d / 2 + BOARD / 2]} material={coverMat} {...handlers}>
	<T.BoxGeometry args={[w, h, BOARD]} />
</T.Mesh>
<T.Mesh castShadow receiveShadow position={[0, 0, -(d / 2 + BOARD / 2)]} material={backMat} {...handlers}>
	<T.BoxGeometry args={[w, h, BOARD]} />
</T.Mesh>
<T.Mesh castShadow receiveShadow position={[-(w / 2 + BOARD / 2), 0, 0]} rotation.y={Math.PI / 2} material={spineMat} {...handlers}>
	<T.BoxGeometry args={[d, h, BOARD]} />
</T.Mesh>
