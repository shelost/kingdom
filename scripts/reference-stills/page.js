// Runs inside the stage page. Keeps the dev handle with the renderer even after a hall replaces it.
(() => {
	let cur; const K = (window.__k = { r: null, look: null });
	Object.defineProperty(window, '__stage', { configurable: true, get: () => cur, set: (v) => { cur = v; if (v && v.renderer) K.r = v; if (v && v.look) K.look = v; } });
	const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
	K.frames = async (n) => { for (let i = 0; i < n; i++) await raf(); };
	K.three = () => (K.T ??= import('/node_modules/.vite/deps/three.js'));
	K.ready = () => !!(K.r && K.r.post && K.r.camera && K.r.controls);
	K.free = () => { const c = K.r.controls; c.maxPolarAngle = Math.PI; c.minPolarAngle = 0; c.minDistance = 0; c.maxDistance = 1e6; c.enableDamping = false; };
	K.cam = () => ({ p: K.r.camera.position.toArray(), t: K.r.controls.target.toArray(), fov: K.r.camera.fov });
	// what a ray meets first, skipping sky, haze and sprites
	K.ray = async (o, d, far = 1e5) => {
		const T = await K.three();
		const rc = (K.rc ??= new T.Raycaster());
		rc.camera = K.r.camera; rc.set(new T.Vector3(...o), new T.Vector3(...d).normalize()); rc.far = far; rc.near = 0;
		const list = []; K.r.scene.traverseVisible((x) => { if ((x.isMesh || x.isInstancedMesh) && !x.isSkinnedMesh && x.geometry && !K.skip(x)) list.push(x); });
		let best = null;
		for (const m of list) { try { const h = rc.intersectObject(m, false)[0]; if (h && (!best || h.distance < best.distance)) best = h; } catch {} }
		return best ? { d: best.distance, y: best.point.y, name: best.object.name } : null;
	};
	K.skip = (x) => { for (let p = x; p; p = p.parent) { if (p === K.r.scene) break; if (/sky|dome|atmos|cloud|haze|star|rain|snow|mist|fog/i.test(p.name || '') || /Sky/.test(p.type)) return true; } const g = x.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere.radius > 30000 || x.material?.transparent && x.material?.depthWrite === false; };
	K.ground = async (x, z, top) => { const h = await K.ray([x, top, z], [0, -1, 0]); return h ? h.y : null; };
	K.set = (p, t, fov, near) => { const c = K.r.camera, o = K.r.controls; c.position.set(...p); o.target.set(...t); c.fov = fov; c.near = near ?? 0.3; c.up.set(0, 1, 0); c.lookAt(...t); c.updateProjectionMatrix(); c.updateMatrixWorld(true); };
	K.shot = async (p, t, fov, near, w = 1920, h = 1080, settle = 3) => {
		K.free(); K.set(p, t, fov, near); await K.frames(settle); K.set(p, t, fov, near);
		const R = K.r.renderer, post = K.r.post, cam = K.r.camera, T = await K.three();
		const prev = R.getSize(new T.Vector2()), ratio = R.getPixelRatio(), aspect = cam.aspect, zoom = cam.zoom;
		R.setPixelRatio(1); R.setSize(w, h, false); post.setSize(w, h, 1); cam.aspect = w / h; cam.zoom = 1; cam.clearViewOffset(); cam.updateProjectionMatrix();
		post.camera = cam; post.render(0);
		const url = R.domElement.toDataURL('image/jpeg', 0.93);
		R.setPixelRatio(ratio); R.setSize(prev.x, prev.y, false); post.setSize(prev.x, prev.y, ratio); cam.aspect = aspect; cam.zoom = zoom; cam.updateProjectionMatrix();
		return url;
	};
})();
(() => {
	const K = window.__k;
	K.settle = async (ms = 500, max = 7000) => { const t0 = performance.now(); let last = JSON.stringify(K.cam()), since = performance.now(); while (performance.now() - t0 < max) { await K.frames(4); const now = JSON.stringify(K.cam()); if (now !== last) { last = now; since = performance.now(); } else if (performance.now() - since > ms) break; } return K.cam(); };
	// a standing place near a view's subject: on open ground, with the subject in sight
	K.stand = async (p, t) => {
		const top = Math.max(p[1], t[1]) + 600;
		let dx = p[0] - t[0], dz = p[2] - t[2]; const hd = Math.hypot(dx, dz); if (hd < 1) { dx = 0; dz = 1; } else { dx /= hd; dz /= hd; }
		const gT = (await K.ground(t[0], t[2], top)) ?? t[1];
		const H0 = Math.max(4, Math.max(gT, t[1]) - ((await K.ground(t[0] + dx * 30, t[2] + dz * 30, top)) ?? gT));
		const base = Math.min(Math.max(hd, 14), Math.min(120, Math.max(22, H0 * 2.8 + 14)));
		let fallback = null;
		for (const k of [1, 1.4, 0.7, 2, 2.8, 0.5]) for (const a of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3]) {
			const d = base * k, ca = Math.cos(a), sa = Math.sin(a);
			const x = t[0] + (dx * ca - dz * sa) * d, z = t[2] + (dx * sa + dz * ca) * d;
			const gh = await K.ray([x, top, z], [0, -1, 0]); if (!gh) continue; const g = gh.y;
			const c = { x, z, g, d, gT, on: gh.name }; fallback ??= c;
			if (!/ground|terrain|land|chunk|earth|hill|shore|beach|sand|snow|ice|water|river|sea|lake|pond|road|path|pav|court|yard|floor|deck|plaza|field/i.test(gh.name || '')) { const under = await K.ray([x, g - 0.3, z], [0, -1, 0], 60); if (under) continue; } // on a roof or a tree
			const over = await K.ray([x, g + 1.7, z], [0, 1, 0], 40); if (over) continue; // under a roof
			const aim = [t[0], Math.max(t[1], gT) + 1, t[2]], eye = [x, g + 1.7, z];
			const v = [aim[0] - eye[0], aim[1] - eye[1], aim[2] - eye[2]], len = Math.hypot(...v);
			const hit = await K.ray(eye, v, len); if (hit && hit.d < len * 0.55) continue;
			return { ...c, ok: true };
		}
		return fallback && { ...fallback, ok: false };
	};
	K.site = async (skip = /^(Plan)$/i) => {
		const out = []; const btns = [...document.querySelectorAll('.seg.views button')];
		for (const b of btns) {
			const en = (b.querySelector('.lbl')?.textContent ?? [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('') ?? '').trim() || b.textContent.trim().replace(/^\S+\s+/, '');
			if (skip.test(en)) continue;
			K.r.controls.maxPolarAngle = Math.PI / 2.04; b.click(); await K.frames(6); const v = await K.settle();
			const shots = { wide: await K.shot(v.p, v.t, v.fov, 2) };
			const lineup = /dress|lineup|wardrobe/i.test(en);
			let s = null;
			if (!lineup) {
				s = await K.stand(v.p, v.t);
				if (s) {
					const H = Math.max(4, Math.max(s.gT, v.t[1]) - s.g);
					shots.eye = await K.shot([s.x, s.g + 1.7, s.z], [v.t[0], s.g + 1.7 + Math.min(Math.max(H * 0.4 - 1.7, 0), s.d * 0.18), v.t[2]], 45, 0.3);
					const hx = v.t[0] + (s.x - v.t[0]) * 0.8, hz = v.t[2] + (s.z - v.t[2]) * 0.8, hg = (await K.ground(hx, hz, s.g + 600)) ?? s.g;
					const low = Math.abs(hg - s.g) < 3 ? [hx, hg + 0.8, hz] : [s.x, s.g + 0.8, s.z];
					shots.hero = await K.shot(low, [v.t[0], low[1] + Math.min(Math.max(H * 0.6, 3), s.d * 0.4), v.t[2]], 58, 0.2);
				}
			}
			out.push({ en, view: v, stand: s, shots });
		}
		return out;
	};
	K.exhibits = () => { const ids = []; K.r.scene.traverse((o) => { if (/^exhibit-/.test(o.name)) ids.push(o.name.slice(8)); }); return ids; };
	// an indoor hall becomes a plain studio: only the pieces themselves are drawn, on one flat backdrop
	K.studio = async (hex = '#b9b5ae') => {
		const T = await K.three(); const keep = new Set();
		K.r.scene.traverse((o) => { if (/^exhibit-/.test(o.name)) { const pv = o.children.find((c) => c.rotation && c.rotation.order === 'YXZ'); if (pv) pv.traverse((m) => keep.add(m)); } });
		let n = 0; K.r.scene.traverse((m) => { if ((m.isMesh || m.isSprite || m.isLine || m.isPoints) && !keep.has(m)) { m.visible = false; n++; } });
		K.r.scene.background = new T.Color(hex); K.r.scene.fog = null; K.isStudio = true; return n;
	};
	K.piece = async (id) => {
		const T = await K.three(); const units = []; K.r.scene.traverse((o) => { if (/^exhibit-/.test(o.name)) units.push(o); });
		const u = units.find((o) => o.name === 'exhibit-' + id); if (!u) return null;
		const was = units.map((o) => o.visible); units.forEach((o) => (o.visible = o === u));
		try {
			const box = new T.Box3(); u.updateWorldMatrix(true, true);
			(u.children.find((x) => x.rotation && x.rotation.order === 'YXZ') ?? u).traverseVisible((m) => { if ((m.isMesh || m.isInstancedMesh) && m.material && m.material.visible !== false && !m.userData.exhibit) { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox.clone(); if (m.isInstancedMesh) { if (!m.boundingBox) m.computeBoundingBox(); bb.copy(m.boundingBox); } bb.applyMatrix4(m.matrixWorld); box.union(bb); } });
			if (box.isEmpty()) return null;
			const c = box.getCenter(new T.Vector3()), sz = box.getSize(new T.Vector3());
			K.look.look(id, { dist: 10, turn: 0, up: 0.5 }); await K.frames(2);
			const q = K.cam(); const yaw = Math.atan2(q.p[0] - q.t[0], q.p[2] - q.t[2]);
			const r = Math.max(0.05, sz.length() / 2), fov = 30, d = (r / Math.sin((fov * Math.PI) / 360)) * (K.isStudio ? 1.0 : 0.74);
			const at = (a, e, k = 1) => [c.x + Math.sin(a) * Math.cos(e) * d * k, c.y + Math.sin(e) * d * k, c.z + Math.cos(a) * Math.cos(e) * d * k];
			const shots = {};
			shots.front = await K.shot(at(yaw, 0.06), [c.x, c.y, c.z], fov, d / 40);
			shots.threeq = await K.shot(at(yaw + 0.75, 0.22), [c.x, c.y, c.z], fov, d / 40);
			let lp = null;
			for (const off of [0.4, -0.4, 0.9, -0.9, 0, 1.6, -1.6, 2.4, -2.4, 3.1]) {
				const q2 = at(yaw + off, 0, 0.9); const gy = await K.ground(q2[0], q2[2], box.max.y + 200);
				q2[1] = Math.max(box.min.y + sz.y * 0.06, (gy ?? -1e9) + Math.max(0.03, sz.y * 0.04));
				lp ??= [q2[0], box.min.y + sz.y * 0.06, q2[2]];
				if (q2[1] > c.y + sz.y * 0.2) continue; // a bank or wall stands higher than the piece's middle
				const v = [c.x - q2[0], c.y - q2[1], c.z - q2[2]], len = Math.hypot(...v); const hit = await K.ray(q2, v, len);
				lp ??= q2; if (!hit || hit.d > len - r * 1.15) { lp = q2; break; }
			}
			shots.low = await K.shot(lp, [c.x, c.y + sz.y * 0.15, c.z], 38, d / 60);
			return { size: sz.toArray(), shots };
		} finally { units.forEach((o, i) => (o.visible = was[i])); }
	};
})();
