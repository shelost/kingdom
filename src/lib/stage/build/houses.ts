import * as THREE from 'three';
import { glbHouses } from '../glbWall';
import type { Palette, Town } from './kit';

/** The footprint and height the Blender houses were made at (scripts/blender/silla-house.py). */
const W = 11.5;
const H = 4.2;
const D = 6.5;
const fit = (w: number, h: number, d: number) => new THREE.Vector3(w / W, h / H, d / D);

/**
 * The town's tiled and thatched houses as Blender's models near the camera (a tiled house on a stone
 * platform with bar windows and plank doors; a clay-walled house under coursed straw), and as the
 * town's plain blocks beyond. Takes those houses out of `town`, so call it once the town is laid out
 * and add the group to the stage root before it is assembled. Houses in era layers stay as they were.
 */
export function townHouses(town: Town, p: Palette, near = 120): THREE.Group {
	return glbHouses(
		town.takeOut(['tile', 'thatch']),
		{
			tile: { path: '/models/scenes/silla-house-tile.glb', scale: fit },
			thatch: { path: '/models/scenes/silla-house-thatch.glb', scale: fit }
		},
		(t) => {
			t.plain = true;
			return t.build(p);
		},
		{ near }
	);
}
