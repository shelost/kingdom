import * as THREE from 'three';
import { Builder, palette, type Palette, type PaletteOptions } from '$lib/stage/build/kit';

/**
 * Anything the 3D stage can build, lent to a game as a prop. The stage's builders (`box`, `at`, the
 * halls, gates, walls and towers of `stage/build/kit.ts`, the walk's halls through
 * `stage/build/shared.ts`) all draw into a `Builder`; this hands one out and gives back the
 * finished group in the stage's own materials, so a gate in a game is the gate on the stage.
 *
 *   const gate = stageProp((b) => box(b, 'vermilion', at(0, 0, 0), 0, 2, 0, 6, 4, 0.4));
 *   scene.add(gate.group);   …   gate.tick(t) each frame   …   gate.dispose()
 */

export type StageProp = {
	group: THREE.Group;
	palette: Palette;
	/** Each frame: banners wave and water ripples on the stage's clock. */
	tick(t: number): void;
	dispose(): void;
};

export type StagePropOpts = PaletteOptions & {
	/** The ground the prop stands on, so its walls darken toward their foot. Flat at 0 if unset. */
	ground?: (x: number, z: number) => number;
};

export function stageProp(make: (b: Builder) => void, o: StagePropOpts = {}): StageProp {
	const p = palette(o);
	const b = new Builder();
	b.ground = o.ground ?? (() => 0);
	make(b);
	const group = b.build(p);
	group.name = 'stage-prop';
	return {
		group,
		palette: p,
		tick(t) {
			p.time.value = t;
			p.waterTime.value = t;
		},
		dispose() {
			group.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
			group.removeFromParent();
			p.dispose();
		}
	};
}
