/**
 * How hard the stage works, per frame and per build. It follows the app's level ($lib/level):
 * the corner indicator and the stage's own switch set the same thing.
 *
 * Low is a simpler model, not the same model drawn slowly: the land is a coarser lattice and
 * the water lies still. Clothes, crowns and relics are never simplified.
 */
import type { BuildDetail } from './build/detail';

export type StageQuality = 'low' | 'medium' | 'high';

export type QualitySettings = {
	/** Highest pixel ratio a still camera renders at. */
	dpr: number;
	/** Ambient occlusion in the creases (it draws the scene a second time). */
	ao: boolean;
	/** MSAA samples on the scene render. */
	samples: number;
	/** Sun shadow map size, per side. */
	shadow: number;
	/** Scales every near/far switch distance on the ground and the trees. */
	detail: number;
	/** How much of the site is modelled at all (`build/detail`). A change here rebuilds the site. */
	build: BuildDetail;
	/** Ripples drifting on the water. */
	ripples: boolean;
	/** Frames drawn a second at most; 0 draws every frame the display offers. The scene still moves at full rate. */
	fps: number;
};

export const QUALITY: Record<StageQuality, QualitySettings> = {
	low: { dpr: 1, ao: false, samples: 0, shadow: 2048, detail: 0.55, build: 'simple', ripples: false, fps: 30 },
	medium: { dpr: 1.5, ao: true, samples: 4, shadow: 4096, detail: 1, build: 'full', ripples: true, fps: 0 },
	high: { dpr: 2, ao: true, samples: 4, shadow: 4096, detail: 1.7, build: 'full', ripples: true, fps: 0 }
};

export const STAGE_QUALITIES: { id: StageQuality; en: string; ko: string }[] = [
	{ id: 'low', en: 'Low', ko: '낮음' },
	{ id: 'medium', en: 'Medium', ko: '보통' },
	{ id: 'high', en: 'High', ko: '높음' }
];

export function isStageQuality(v: unknown): v is StageQuality {
	return v === 'low' || v === 'medium' || v === 'high';
}
