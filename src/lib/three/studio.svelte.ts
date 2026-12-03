import { useThrelte } from '@threlte/core';
import { PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Soft studio reflections for a scene: a blurred room environment, so gold, lacquer and
 * glazed paper catch light the way they do under gallery lamps instead of looking flat.
 * Call it once while a scene component initialises; it cleans up when the scene goes.
 */
export function useStudio(intensity = 0.5): void {
	const { renderer, scene, invalidate } = useThrelte();
	const pmrem = new PMREMGenerator(renderer);
	const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	const before = { env: scene.environment, k: scene.environmentIntensity };
	scene.environment = env;
	scene.environmentIntensity = intensity;
	invalidate();
	$effect(() => () => {
		scene.environment = before.env;
		scene.environmentIntensity = before.k;
		env.dispose();
		pmrem.dispose();
	});
}
