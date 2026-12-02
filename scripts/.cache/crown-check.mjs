import { Box3, Vector3 } from 'three';
import { crownMaterials, sillaCrown, baekjeCrown, goguryeoCrown, gayaCrown } from '../../src/lib/stage/build/crownModels.ts';

const mats = crownMaterials();
for (const [name, fn] of [
	['silla', sillaCrown],
	['baekje', baekjeCrown],
	['goguryeo', goguryeoCrown],
	['gaya', gayaCrown]
]) {
	const g = fn(mats);
	let tris = 0;
	let meshes = 0;
	g.traverse((o) => {
		if (!o.geometry) return;
		meshes++;
		const geo = o.geometry;
		const n = geo.index ? geo.index.count / 3 : geo.getAttribute('position').count / 3;
		tris += n * (o.isInstancedMesh ? o.count : 1);
	});
	const box = new Box3().setFromObject(g);
	const s = box.getSize(new Vector3());
	console.log(name, 'meshes', meshes, 'tris', Math.round(tris), 'm', s.x.toFixed(3), s.y.toFixed(3), s.z.toFixed(3));
}
