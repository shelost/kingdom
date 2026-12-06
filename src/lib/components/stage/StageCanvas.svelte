<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { ACESFilmicToneMapping, PCFShadowMap, SRGBColorSpace, type WebGLRenderer } from 'three';
	import { createGlRenderer, releaseGlRenderer } from '$lib/three/renderer';
	import GlGate from '$lib/three/GlGate.svelte';
	import type { StageSiteId } from '$lib/stage/sites';
	import { DEFAULT_LAYERS, type CastFactory, type GallerySort, type HallLayout, type Layers, type StageApi, type StageBuilt, type StageDrive, type StageInset } from '$lib/stage/build';
	import type { StageStyle } from '$lib/stage/post';
	import type { StageQuality } from '$lib/stage/quality';
	import type { BattleFit } from '$lib/stage/battle3d';
	import GroundsScene from './GroundsScene.svelte';

	let {
		site,
		year,
		hour,
		view,
		labels,
		style = 'natural',
		people = true,
		boats = true,
		layers = DEFAULT_LAYERS,
		quality = 'medium',
		battle = null,
		phase = 0,
		fit,
		drive,
		cast,
		refocus = 0,
		sort = 'category',
		layout = 'stairs',
		only = false,
		poses = false,
		heights = false,
		sheathed = false,
		groups = [],
		selected = null,
		inset,
		onselect,
		onbusy,
		onbuilt,
		onapi,
		ongo,
		onfail
	}: {
		site: StageSiteId;
		year: number;
		hour: number;
		view: string;
		labels: boolean;
		style?: StageStyle;
		people?: boolean;
		boats?: boolean;
		layers?: Layers;
		quality?: StageQuality;
		battle?: string | null;
		phase?: number;
		fit?: BattleFit;
		drive?: StageDrive;
		/** Figures and props a film brings onto the site. */
		cast?: CastFactory;
		/** Bump to fly to `view` again when it is already the one chosen. */
		refocus?: number;
		/** Gallery sites: how the exhibits line up, the one brought forward, and the part of the canvas a panel covers. */
		sort?: GallerySort;
		/** Gallery sites: terraces, or rooms on one floor. */
		layout?: HallLayout;
		/** Gallery sites: only the one-of-a-kind pieces stand. */
		only?: boolean;
		/** Gallery sites: the figures stand in their signature poses. */
		poses?: boolean;
		/** Gallery sites: every figure at its own height, not all alike. */
		heights?: boolean;
		sheathed?: boolean;
		/** Gallery sites: the wiki groups chosen to stand whole under the sort by group. */
		groups?: string[];
		selected?: string | null;
		inset?: StageInset;
		onselect?: (id: string | null) => void;
		onbusy?: (busy: boolean) => void;
		onbuilt?: (info: StageBuilt | null) => void;
		onapi?: (api: StageApi) => void;
		/** A door or a label that opens another site was clicked. */
		ongo?: (site: string) => void;
		/** The scene cannot be shown here (no WebGL, or it broke). */
		onfail?: (reason: 'no-webgl' | 'error') => void;
	} = $props();

	let renderer: WebGLRenderer | undefined;
	$effect(() => () => releaseGlRenderer(renderer));

	function createRenderer(canvas: HTMLCanvasElement) {
		// An opaque sky, and no multisampling: the grounds are big and the frame budget is spent on shadows.
		renderer = createGlRenderer(canvas, { antialias: false, alpha: false });
		renderer.outputColorSpace = SRGBColorSpace;
		renderer.setClearColor('#cfdbe2');
		return renderer;
	}
</script>

<div class="host">
	<GlGate {onfail}>
		<Canvas {createRenderer} renderMode="always" shadows={PCFShadowMap} toneMapping={ACESFilmicToneMapping} dpr={[1, 2]}>
			<GroundsScene
				{site}
				{year}
				{hour}
				{view}
				{labels}
				{style}
				{people}
				{boats}
				{layers}
				{quality}
				{battle}
				{phase}
				{fit}
				{drive}
				{cast}
				{refocus}
				{sort}
				{layout}
				{only}
				{poses}
				{heights}
				{sheathed}
				{groups}
				{selected}
				{inset}
				{onselect}
				{onbusy}
				{onbuilt}
				{onapi}
				{ongo}
			/>
		</Canvas>
	</GlGate>
</div>

<style lang="scss">
	.host {
		width: 100%;
		height: 100%;
		min-height: 0;
		& :global(canvas) {
			display: block;
			width: 100%;
			height: 100%;
			/* drags belong to the camera, not to the page behind it */
			touch-action: none;
		}
	}
</style>
