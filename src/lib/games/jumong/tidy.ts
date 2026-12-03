import type * as THREE from 'three';

/**
 * Put a figure away and leave nothing of it on the graphics card.
 *
 * The cast kit's own `dispose` leaves the geometry of a figure's dress behind (3 buffers for a man
 * of Buyeo in white, 16 for Jumong, 34 for Deso), so a ride begun again grew by 62 every time.
 * Until the kit frees them itself, they are freed here. The materials are the hall's own and are
 * shared between figures, so they are left alone; a geometry the hall still wants is only sent to
 * the card again the next time it is drawn.
 */
export function freeActor(actor: { root: THREE.Object3D; dispose(): void }): void {
	const worn = new Set<THREE.BufferGeometry>();
	actor.root.traverse((o) => {
		const geo = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
		if (geo) worn.add(geo);
	});
	actor.dispose();
	for (const geo of worn) geo.dispose();
}
