import * as THREE from 'three';

/**
 * Words that follow things in the scene: a name over a head, a number over a blow. They are plain
 * DOM in a layer above the canvas, placed each frame from the camera.
 */

export type Label = {
	el: HTMLElement;
	set(text: string): void;
	/** Show or hide without removing. */
	show(on: boolean): void;
	remove(): void;
};

export type LabelOpts = {
	/** Metres above the anchor. */
	lift?: number;
	/** A class on the element: `name`, `hit`, `mark`, or your own. */
	kind?: string;
	color?: string;
	/** Seconds until it floats up and goes; forever if unset. */
	life?: number;
	/** Hidden beyond this many metres from the camera. */
	far?: number;
};

export type Labels = {
	add(at: THREE.Object3D | THREE.Vector3, text: string, opts?: LabelOpts): Label;
	/** A number or a word that rises from a point and fades. */
	pop(at: THREE.Vector3, text: string, color?: string): void;
	update(camera: THREE.Camera, dt: number): void;
	clear(): void;
};

type Item = { el: HTMLElement; at: THREE.Object3D | THREE.Vector3; lift: number; life: number; age: number; far: number; on: boolean; dead: boolean };

export function makeLabels(layer: HTMLElement): Labels {
	const items: Item[] = [];
	const v = new THREE.Vector3();

	const add: Labels['add'] = (at, text, o = {}) => {
		const el = document.createElement('span');
		el.className = `gl ${o.kind ?? 'name'}`;
		el.textContent = text;
		if (o.color) el.style.setProperty('--c', o.color);
		layer.appendChild(el);
		const it: Item = { el, at: at instanceof THREE.Vector3 ? at.clone() : at, lift: o.lift ?? 0, life: o.life ?? Infinity, age: 0, far: o.far ?? Infinity, on: true, dead: false };
		items.push(it);
		return {
			el,
			set: (s) => {
				if (el.textContent !== s) el.textContent = s;
			},
			show: (on) => (it.on = on),
			remove: () => (it.dead = true)
		};
	};

	return {
		add,
		pop(at, text, color) {
			add(at, text, { kind: 'hit', color, life: 0.9 });
		},
		update(camera, dt) {
			const w = layer.clientWidth;
			const h = layer.clientHeight;
			for (let i = items.length - 1; i >= 0; i--) {
				const it = items[i];
				it.age += dt;
				if (it.dead || it.age > it.life) {
					it.el.remove();
					items.splice(i, 1);
					continue;
				}
				if (it.at instanceof THREE.Vector3) v.copy(it.at);
				else it.at.getWorldPosition(v);
				v.y += it.lift + (it.life < Infinity ? it.age * 0.9 : 0);
				const dist = v.distanceTo(camera.position);
				v.project(camera);
				const seen = it.on && v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && dist < it.far;
				if (!seen) {
					it.el.style.display = 'none';
					continue;
				}
				it.el.style.display = '';
				it.el.style.transform = `translate(-50%, -100%) translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
				if (it.life < Infinity) it.el.style.opacity = String(Math.max(0, 1 - it.age / it.life));
			}
		},
		clear() {
			for (const it of items) it.el.remove();
			items.length = 0;
		}
	};
}
