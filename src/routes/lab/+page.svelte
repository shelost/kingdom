<script lang="ts">
	// TEMPORARY model lab: one relic or figure alone, from several sides, for checking a model fast. Not committed.
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

	let host: HTMLDivElement;
	let note = $state('loading');

	onMount(async () => {
		const q = new URLSearchParams(location.search);
		if (q.get('painted')) (await import('$lib/stage/build/bodyFace')).STYLE.painted = true;
		if (q.get('wind')) {
			const { WIND } = await import('$lib/stage/build/relicSurface');
			WIND.k.value = 1;
			WIND.t.value = Number(q.get('wind'));
		}
		const ids = (q.get('id') ?? 'gesomun-helm').split(',');
		const kind = q.get('kind') ?? 'relic';
		const yaws = (q.get('yaws') ?? '0,40,90,180').split(',').map(Number);
		const pitch = Number(q.get('pitch') ?? 8);
		const zoom = Number(q.get('zoom') ?? 1);
		const cols = Number(q.get('cols') ?? Math.min(4, yaws.length * ids.length));
		const bg = q.get('bg') ?? '#6f7479';
		const W = innerWidth;
		const H = innerHeight;
		const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
		renderer.setPixelRatio(1);
		renderer.setSize(W, H);
		renderer.outputColorSpace = THREE.SRGBColorSpace;
		renderer.toneMapping = THREE.ACESFilmicToneMapping;
		renderer.shadowMap.enabled = true;
		renderer.shadowMap.type = THREE.PCFShadowMap;
		host.appendChild(renderer.domElement);
		const scene = new THREE.Scene();
		scene.background = new THREE.Color(bg);
		const pm = new THREE.PMREMGenerator(renderer);
		scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
		scene.environmentIntensity = 0.9;
		const sun = new THREE.DirectionalLight('#fff4e2', 2.4);
		sun.position.set(1.2, 2.4, 2.0);
		sun.castShadow = true;
		sun.shadow.mapSize.set(2048, 2048);
		sun.shadow.bias = -0.0004;
		scene.add(sun);
		scene.add(new THREE.HemisphereLight('#dfe8f2', '#5a5048', 0.5));

		const [{ relic }, { castMats }] = await Promise.all([import('$lib/stage/build/crownHall'), import('$lib/games/cast/kits')]);
		const mats = castMats();
		const made: THREE.Object3D[] = [];
		if (kind === 'hall') {
			// a whole hall under one sort, from above and from the front
			const { buildSite, prepareSite } = await import('$lib/stage/build');
			await prepareSite((q.get('site') ?? 'attire') as never);
			const b = buildSite((q.get('site') ?? 'attire') as never, { year: 660, light: 'day' } as never)!;
			const gal = b.gallery!;
			gal.setLayout((q.get('layout') ?? 'museum') as never);
			if (q.get('only')) gal.setOnly(true);
			if (q.get('groups')) gal.setGroups?.(q.get('groups')!.split(','));
			gal.arrange((q.get('sort') ?? 'clan') as never, true);
			for (let i = 0; i < 120; i++) b.tick?.(600 + i * 0.1, 0.1);
			scene.add(b.root);
			const plan = gal.plan();
			const pick = q.get('room');
			const rooms = pick ? plan.rooms.filter((r, i) => pick.split(',').includes(String(i))) : plan.rooms;
			const x0 = Math.min(...rooms.map((r) => r.x)), x1 = Math.max(...rooms.map((r) => r.x + r.w));
			const z0 = Math.min(...rooms.map((r) => r.z)), z1 = Math.max(...rooms.map((r) => r.z + r.d));
			const c = new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2);
			const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 2000);
			const span = Math.max((x1 - x0) / cam.aspect, z1 - z0) / 2 + 1;
			const dist = span / Math.tan((15 * Math.PI) / 180) / zoom;
			const pt = (pitch * Math.PI) / 180;
			cam.position.set(c.x, Math.sin(pt) * dist, c.z + Math.cos(pt) * dist);
			cam.lookAt(c);
			sun.position.set(c.x + 30, 80, c.z + 40);
			sun.target.position.copy(c);
			scene.add(sun.target);
			sun.castShadow = false;
			// lift the roof off: hide whatever stands over head height above the floor
			if (!q.get('roof')) {
				b.root.updateMatrixWorld(true);
				const cut = Number(q.get('cut') ?? 3.4);
				b.root.traverse((o) => {
					const m = o as THREE.Mesh;
					if (!m.isMesh) return;
					const bb = new THREE.Box3().setFromObject(m);
					if (bb.min.y > cut || bb.max.y > 12) m.visible = false;
				});
			}
			renderer.render(scene, cam);
			await new Promise((r) => setTimeout(r, 1500));
			for (let i = 0; i < 20; i++) b.tick?.(700 + i * 0.1, 0.1);
			renderer.render(scene, cam);
			note = `ok hall ${plan.rooms.length} rooms: ` + plan.rooms.map((r, i) => `${i}:${r.en}(${r.count})`).join(' | ');
			(globalThis as unknown as { __lab: string }).__lab = note;
			return;
		}
		for (const id of ids) {
			let g: THREE.Object3D;
			if (kind === 'glb') {
				// a model file as it is, for comparing base bodies
				const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
				const gltf = await new GLTFLoader().loadAsync(id);
				g = gltf.scene;
				g.traverse((o) => {
					const m = o as THREE.Mesh;
					if (!m.isMesh) return;
					const fix = (mat: THREE.Material) => {
						const std = mat as THREE.MeshStandardMaterial;
						if (std.map) return mat;
						const n = mat.name;
						return new THREE.MeshStandardMaterial({ color: n === 'eye' ? '#f4f1ec' : n === 'teeth' ? '#efe9dc' : n === 'tongue' ? '#b0605c' : n === 'lash' ? '#1a1410' : '#d9b08c', roughness: n === 'eye' ? 0.15 : 0.62 });
					};
					m.material = Array.isArray(m.material) ? m.material.map(fix) : fix(m.material);
				});
				const bb = new THREE.Box3().setFromObject(g);
				g.scale.multiplyScalar(1.72 / (bb.max.y - bb.min.y));
				made.push(g);
				continue;
			}
			if (kind === 'body' || kind === 'measure') {
				// the bare mannequin of one build: id is m:heroic, w:curvy and so on
				const [{ loadBodies, bodyShape }, { dressFigure }] = await Promise.all([import('$lib/stage/build/attireBody'), import('$lib/stage/build/attire')]);
				await loadBodies(q.get('body') === 'ubc' ? '/models/ubc/' : undefined);
				const [sex, build, tall] = id.split(':');
				const high = tall ? Number(tall) : undefined;
				if (kind === 'measure') {
					const sh = bodyShape(sex === 'w', (build || 'average') as never, high ?? 1.72)!;
					const at = (y: number) => sh.trunk.reduce((a, r) => (Math.abs(r[0] - y) < Math.abs(a[0] - y) ? r : a));
					const f = (n: number) => +n.toFixed(3);
					(globalThis as unknown as { __m: unknown[] }).__m ??= [];
					(globalThis as unknown as { __m: unknown[] }).__m.push({ id, headK: f(sh.headK), stature: f(sh.stature), k: f(sh.k), chin: f(sh.chin), neck: f(sh.neck), eyeY: f(sh.eyeY), shoulder: sh.shoulder.toArray().map(f), upper: f(sh.upper), fore: f(sh.fore), hand: f(sh.hand), ankle: sh.ankle.toArray().map(f), fork: f(sh.fork), heel: f(sh.heel), toe: f(sh.toe), band: sh.head.reduce((a, r) => (Math.abs(r[0] - 1.657) < Math.abs(a[0] - 1.657) ? r : a)).map(f), mid: sh.head.reduce((a, r) => (Math.abs(r[0] - 1.6) < Math.abs(a[0] - 1.6) ? r : a)).map(f), headW: f(Math.max(...sh.head.map((r) => r[1]))), headD: f(Math.max(...sh.head.map((r) => r[2]))), trunk: [1.45, 1.4, 1.35, 1.27, 1.18, 1.08, 0.98, 0.9, 0.82].map((y) => at(y).map(f)) });
				}
				g = dressFigure(mats, { woman: sex === 'w', build: (build || 'average') as never, hair: 'none' as never, height: high });
				if (q.get('even')) g.scale.setScalar(1);
			} else if (kind === 'base') {
				// one of the four bare bodies: id is man, woman:1.6, boy::run, man:1.72:kneel:heroic
				const [{ loadBodies }, { bare }] = await Promise.all([import('$lib/stage/build/attireBody'), import('$lib/stage/build/bodyHall')]);
				await loadBodies();
				const [who, tall, pose, build, skin, people, eyes, face, style, mood, hair] = id.split(':');
				if (who.startsWith('hair-')) g = (await import('$lib/stage/build/bodyHall')).bodyPiece(who)!.make(mats);
				else if (hair) g = (await import('$lib/stage/build/bodyHall')).hairBust(mats, { kind: who as never, hair: hair as never, people: (people || undefined) as never });
				else g = bare(mats, { kind: who as never, height: tall ? Number(tall) : undefined, pose: (pose || undefined) as never, build: (build || undefined) as never, skin: skin ? `#${skin}` : undefined, people: (people || undefined) as never, eyes: (eyes || undefined) as never, face: (face || undefined) as never, painted: style ? style === 'p' : undefined, bust: !!q.get('bust'), mood: (mood || undefined) as never, drawn: !!q.get('drawn') });
				if (q.get('even')) g.scale.setScalar(1);
			} else if (kind === 'figure') {
				const [{ loadBodies }, { castKit }] = await Promise.all([import('$lib/stage/build/attireBody'), import('$lib/stage/build/attireHall')]);
				await loadBodies(q.get('body') === 'ubc' ? '/models/ubc/' : undefined);
				const k = castKit(id);
				if (!k) continue;
				g = (q.get('posed') && k.spec.posed ? k.spec.posed : k.spec.make)(mats);
				g.scale.multiplyScalar(k.spec.scale ?? 1);
				if (q.get('even')) g.scale.setScalar(1);
			} else {
				const ex = relic(id);
				g = ex.make(mats);
				g.scale.multiplyScalar(ex.scale ?? 1);
			}
			g.traverse((o) => {
				if ((o as THREE.Mesh).isMesh) {
					o.castShadow = true;
					o.receiveShadow = !((o as THREE.Mesh).material as THREE.Material).userData?.flat && o.renderOrder !== 1;
				}
			});
			made.push(g);
		}
		const cells = made.flatMap((g) => yaws.map((yaw) => ({ g, yaw })));
		const rows = Math.ceil(cells.length / cols);
		const cw = Math.floor(W / cols);
		const ch = Math.floor(H / rows);
		const cam = new THREE.PerspectiveCamera(26, cw / ch, 0.01, 100);
		renderer.setScissorTest(true);
		renderer.autoClear = false;
		const y0 = q.get('y0') ? Number(q.get('y0')) : null;
		const y1 = q.get('y1') ? Number(q.get('y1')) : null;
		const draw = () => {
			renderer.setScissor(0, 0, W, H);
			renderer.setViewport(0, 0, W, H);
			renderer.clear();
			cells.forEach(({ g, yaw }, i) => {
				for (const m of made) m.visible = m === g;
				scene.add(g);
				g.rotation.y = 0;
				g.updateMatrixWorld(true);
				const box = new THREE.Box3().setFromObject(g);
				if (y0 != null) box.min.y = y0;
				if (y1 != null) box.max.y = y1;
				if (q.get('head')) {
					let face: THREE.Mesh | null = null;
					g.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.renderOrder === 1 && o.userData.body) face = o as THREE.Mesh; });
					if (face) {
						box.setFromObject(face);
						const h = box.max.y - box.min.y;
						box.min.y -= h * 0.25;
						box.max.y += h * 0.55;
						box.min.x -= h * 0.2;
						box.max.x += h * 0.2;
					}
				}
				const c = box.getCenter(new THREE.Vector3());
				if (q.get('cz')) c.z += Number(q.get('cz'));
				const size = box.getSize(new THREE.Vector3());
				const r = Math.max(size.y, Math.hypot(size.x, size.z) / cam.aspect) / 2;
				const dist = (r / Math.tan((cam.fov * Math.PI) / 360)) * 1.1 / zoom;
				const a = (yaw * Math.PI) / 180;
				const p = (pitch * Math.PI) / 180;
				cam.position.set(c.x + Math.sin(a) * Math.cos(p) * dist, c.y + Math.sin(p) * dist, c.z + Math.cos(a) * Math.cos(p) * dist);
				cam.lookAt(c);
				sun.position.set(cam.position.x + 0.6 * dist, cam.position.y + 1.2 * dist, cam.position.z + 0.3 * dist).sub(c).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.5).add(c);
				sun.target.position.copy(c);
				sun.target.updateMatrixWorld();
				const cam2 = sun.shadow.camera;
				cam2.left = cam2.bottom = -r * 1.6;
				cam2.right = cam2.top = r * 1.6;
				cam2.near = 0.01;
				cam2.far = dist * 6;
				cam2.updateProjectionMatrix();
				const x = (i % cols) * cw;
				const y = H - (Math.floor(i / cols) + 1) * ch;
				renderer.setScissor(x, y, cw, ch);
				renderer.setViewport(x, y, cw, ch);
				renderer.render(scene, cam);
			});
		};
		draw();
		await new Promise((r) => setTimeout(r, 600));
		draw();
		let tris = 0;
		for (const g of made) g.traverse((o) => {
			const m = o as THREE.Mesh;
			if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
		});
		note = `ok ${Math.round(tris)} tris` + (kind === 'measure' ? ' ' + JSON.stringify((globalThis as unknown as { __m: unknown[] }).__m) : '');
		(globalThis as unknown as { __lab: string }).__lab = note;
	});
</script>

<div class="lab" bind:this={host}></div>
<p class="note">{note}</p>

<style>
	.lab {
		position: fixed;
		inset: 0;
		z-index: 9999;
		background: #6f7479;
	}
	.note {
		position: fixed;
		left: 8px;
		bottom: 4px;
		z-index: 10000;
		font: 11px monospace;
		color: #fff;
	}
</style>
