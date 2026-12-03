import * as THREE from 'three';
import type { ButtonId, TouchLayout } from './types';

/**
 * One input for every game: keys, mouse, fingers and a gamepad read as the same few things.
 * A stick (`move`), four buttons (`a b c d`), a look drag, a zoom, and taps on the scene.
 * The pointer is never locked or hidden: the cursor stays on screen in every game.
 *
 * Keys, alone:        W A S D or the arrows · Space/J = a · K/F = b · L/E = c · Shift/I/Q = d
 * Two at one board:   player 1 W A S D + F G H R · player 2 arrows + , . / M (or numpad 1 2 3 0)
 */

export type Stick = { x: number; y: number };

export type Pad = {
	/** x right, y forward (up the screen), each -1..1; never longer than 1. */
	readonly move: Stick;
	held(b: ButtonId): boolean;
	/** True only on the frame the button went down. */
	pressed(b: ButtonId): boolean;
	released(b: ButtonId): boolean;
};

export type Tap = { x: number; y: number; ndc: THREE.Vector2 };

export type StickView = { x: number; y: number; dx: number; dy: number };

export type Input = Pad & {
	/** Half the keyboard each, for two at one board. */
	player(n: 1 | 2): Pad;
	/** Pixels dragged since the last frame, for a camera. */
	readonly look: { dx: number; dy: number };
	/** Multiply a camera distance by this: wheel and pinch since the last frame (1 when still). */
	readonly zoom: number;
	readonly pointer: { x: number; y: number; ndc: THREE.Vector2; down: boolean; over: boolean; touch: boolean };
	/** Taps and clicks on the scene this frame (a drag is not a tap). */
	readonly taps: Tap[];
	/** Enter, or Start on a gamepad, this frame. */
	readonly start: boolean;
	key(code: string): boolean;
	keyPressed(code: string): boolean;
	/** A ray from the camera through a point in normalised device coordinates. */
	ray(camera: THREE.Camera, ndc?: THREE.Vector2): THREE.Raycaster;
	/** The shell's touch buttons call this. */
	setButton(id: ButtonId, down: boolean): void;
	/** Where the left thumb is, for the shell to draw the stick. */
	onStick(cb: (v: StickView | null) => void): void;
	/** True once a finger has touched the canvas. */
	readonly touched: boolean;
	begin(): void;
	end(): void;
	dispose(): void;
};

type Map = Record<'up' | 'down' | 'left' | 'right' | ButtonId, string[]>;

const SOLO: Map = {
	up: ['KeyW', 'ArrowUp'],
	down: ['KeyS', 'ArrowDown'],
	left: ['KeyA', 'ArrowLeft'],
	right: ['KeyD', 'ArrowRight'],
	a: ['Space', 'KeyJ', 'Touch:a', 'Pad0:a'],
	b: ['KeyK', 'KeyF', 'Touch:b', 'Pad0:b'],
	c: ['KeyL', 'KeyE', 'Touch:c', 'Pad0:c'],
	d: ['ShiftLeft', 'ShiftRight', 'KeyI', 'KeyQ', 'Touch:d', 'Pad0:d']
};
const P1: Map = {
	up: ['KeyW'],
	down: ['KeyS'],
	left: ['KeyA'],
	right: ['KeyD'],
	a: ['KeyF', 'Space', 'Touch:a', 'Pad0:a'],
	b: ['KeyG', 'Touch:b', 'Pad0:b'],
	c: ['KeyH', 'Touch:c', 'Pad0:c'],
	d: ['KeyR', 'Touch:d', 'Pad0:d']
};
const P2: Map = {
	up: ['ArrowUp'],
	down: ['ArrowDown'],
	left: ['ArrowLeft'],
	right: ['ArrowRight'],
	a: ['Comma', 'Numpad1', 'Pad1:a'],
	b: ['Period', 'Numpad2', 'Pad1:b'],
	c: ['Slash', 'Numpad3', 'Pad1:c'],
	d: ['KeyM', 'Numpad0', 'Pad1:d']
};

const GAME_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Tab']);
const PAD_BUTTONS: [number, ButtonId][] = [
	[0, 'a'],
	[2, 'b'],
	[1, 'c'],
	[3, 'd']
];

export function makeInput(canvas: HTMLCanvasElement, layout: TouchLayout = {}): Input {
	const down = new Set<string>();
	const went = new Set<string>();
	const left = new Set<string>();
	const look = { dx: 0, dy: 0 };
	let lookAcc = { dx: 0, dy: 0 };
	let zoom = 1;
	let zoomAcc = 1;
	let taps: Tap[] = [];
	let tapAcc: Tap[] = [];
	let start = false;
	let startAcc = false;
	let touched = false;
	let stickCb: ((v: StickView | null) => void) | null = null;
	const pointer = { x: 0, y: 0, ndc: new THREE.Vector2(), down: false, over: false, touch: false };
	const analog: Stick[] = [
		{ x: 0, y: 0 },
		{ x: 0, y: 0 }
	];
	const thumb: Stick = { x: 0, y: 0 };
	const caster = new THREE.Raycaster();

	const press = (code: string) => {
		if (!down.has(code)) went.add(code);
		down.add(code);
	};
	const lift = (code: string) => {
		if (down.has(code)) left.add(code);
		down.delete(code);
	};
	const any = (set: Set<string>, codes: string[]) => {
		for (const c of codes) if (set.has(c)) return true;
		return false;
	};

	const makePad = (map: Map, sticks: Stick[]): Pad => {
		const move: Stick = { x: 0, y: 0 };
		return {
			get move() {
				let x = (any(down, map.right) ? 1 : 0) - (any(down, map.left) ? 1 : 0);
				let y = (any(down, map.up) ? 1 : 0) - (any(down, map.down) ? 1 : 0);
				for (const s of sticks) {
					if (Math.hypot(s.x, s.y) > Math.hypot(x, y)) {
						x = s.x;
						y = s.y;
					}
				}
				const l = Math.hypot(x, y);
				if (l > 1) {
					x /= l;
					y /= l;
				}
				move.x = x;
				move.y = y;
				return move;
			},
			held: (b) => any(down, map[b]),
			pressed: (b) => any(went, map[b]),
			released: (b) => any(left, map[b])
		};
	};
	const solo = makePad(SOLO, [thumb, analog[0]]);
	const one = makePad(P1, [thumb, analog[0]]);
	const two = makePad(P2, [analog[1]]);

	/* ---------------------------------------------------------- keys */

	const typing = (e: KeyboardEvent) => {
		const el = e.target as HTMLElement | null;
		return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
	};
	const onKeyDown = (e: KeyboardEvent) => {
		if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
		if (GAME_KEYS.has(e.code)) e.preventDefault();
		if (e.repeat) return;
		press(e.code);
		if (e.code === 'Enter' || e.code === 'NumpadEnter') startAcc = true;
	};
	const onKeyUp = (e: KeyboardEvent) => lift(e.code);
	const onBlur = () => {
		for (const c of [...down]) lift(c);
		pointer.down = false;
	};

	/* ---------------------------------------------------------- pointer: mouse, pen, fingers */

	type Track = { id: number; x0: number; y0: number; x: number; y: number; t: number; moved: number; role: 'stick' | 'look' };
	const tracks = new Map<number, Track>();
	let pinch = 0;

	const place = (e: PointerEvent | WheelEvent) => {
		const r = canvas.getBoundingClientRect();
		pointer.x = e.clientX - r.left;
		pointer.y = e.clientY - r.top;
		pointer.ndc.set((pointer.x / Math.max(1, r.width)) * 2 - 1, -(pointer.y / Math.max(1, r.height)) * 2 + 1);
		return r;
	};
	const lookers = () => [...tracks.values()].filter((t) => t.role === 'look');
	const spread = () => {
		const l = lookers();
		return l.length >= 2 ? Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) : 0;
	};

	const onPointerDown = (e: PointerEvent) => {
		const r = place(e);
		const finger = e.pointerType === 'touch';
		pointer.touch = finger;
		if (finger) touched = true;
		const stickFree = ![...tracks.values()].some((t) => t.role === 'stick');
		const role: Track['role'] = finger && layout.stick && stickFree && e.clientX - r.left < r.width * 0.45 ? 'stick' : 'look';
		tracks.set(e.pointerId, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, role });
		if (role === 'stick') stickCb?.({ x: e.clientX - r.left, y: e.clientY - r.top, dx: 0, dy: 0 });
		else {
			pointer.down = true;
			pinch = spread();
		}
		try {
			canvas.setPointerCapture(e.pointerId);
		} catch {
			/* a synthetic pointer has no capture */
		}
		if (finger) e.preventDefault();
	};
	const onPointerMove = (e: PointerEvent) => {
		const r = place(e);
		pointer.over = true;
		const tr = tracks.get(e.pointerId);
		if (!tr) return;
		const mx = e.clientX - tr.x;
		const my = e.clientY - tr.y;
		tr.x = e.clientX;
		tr.y = e.clientY;
		tr.moved += Math.abs(mx) + Math.abs(my);
		if (tr.role === 'stick') {
			const R = 52;
			let dx = (tr.x - tr.x0) / R;
			let dy = (tr.y - tr.y0) / R;
			const l = Math.hypot(dx, dy);
			if (l > 1) {
				dx /= l;
				dy /= l;
			}
			thumb.x = dx;
			thumb.y = -dy;
			stickCb?.({ x: tr.x0 - r.left, y: tr.y0 - r.top, dx, dy });
			return;
		}
		const l = lookers();
		if (l.length >= 2) {
			const now = spread();
			if (pinch > 0 && now > 0) zoomAcc *= pinch / now;
			pinch = now;
		} else {
			const k = e.pointerType === 'touch' ? 1.8 : 1;
			lookAcc.dx += mx * k;
			lookAcc.dy += my * k;
		}
	};
	const onPointerUp = (e: PointerEvent) => {
		const tr = tracks.get(e.pointerId);
		tracks.delete(e.pointerId);
		if (!tr) return;
		if (tr.role === 'stick') {
			thumb.x = thumb.y = 0;
			stickCb?.(null);
			return;
		}
		pinch = spread();
		if (!lookers().length) pointer.down = false;
		if (e.type === 'pointerup' && tr.moved < 10 && performance.now() - tr.t < 450) {
			place(e);
			tapAcc.push({ x: pointer.x, y: pointer.y, ndc: pointer.ndc.clone() });
		}
	};
	const onLeave = () => (pointer.over = false);
	const onWheel = (e: WheelEvent) => {
		e.preventDefault();
		place(e);
		// a trackpad sends many small steps and a wheel a few large ones: scale by the travel, within reason
		const step = Math.max(-1, Math.min(1, e.deltaY / 100));
		zoomAcc *= Math.pow(1.12, step);
	};
	const noMenu = (e: Event) => e.preventDefault();

	window.addEventListener('keydown', onKeyDown);
	window.addEventListener('keyup', onKeyUp);
	window.addEventListener('blur', onBlur);
	canvas.addEventListener('pointerdown', onPointerDown);
	canvas.addEventListener('pointermove', onPointerMove);
	canvas.addEventListener('pointerup', onPointerUp);
	canvas.addEventListener('pointercancel', onPointerUp);
	canvas.addEventListener('pointerleave', onLeave);
	canvas.addEventListener('wheel', onWheel, { passive: false });
	canvas.addEventListener('contextmenu', noMenu);

	/* ---------------------------------------------------------- gamepads */

	const pollPads = () => {
		const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
		for (let i = 0; i < 2; i++) {
			const p = pads[i];
			const s = analog[i];
			if (!p) {
				s.x = s.y = 0;
				continue;
			}
			const dead = (v: number) => (Math.abs(v) < 0.18 ? 0 : v);
			s.x = dead(p.axes[0] ?? 0) + ((p.buttons[15]?.pressed ? 1 : 0) - (p.buttons[14]?.pressed ? 1 : 0));
			s.y = -dead(p.axes[1] ?? 0) + ((p.buttons[12]?.pressed ? 1 : 0) - (p.buttons[13]?.pressed ? 1 : 0));
			for (const [n, id] of PAD_BUTTONS) {
				if (p.buttons[n]?.pressed) press(`Pad${i}:${id}`);
				else lift(`Pad${i}:${id}`);
			}
			if (p.buttons[9]?.pressed) {
				if (!down.has(`Pad${i}:start`)) startAcc = true;
				down.add(`Pad${i}:start`);
			} else down.delete(`Pad${i}:start`);
			if (i === 0) {
				lookAcc.dx += dead(p.axes[2] ?? 0) * 14;
				lookAcc.dy += dead(p.axes[3] ?? 0) * 10;
			}
		}
	};

	return {
		get move() {
			return solo.move;
		},
		held: solo.held,
		pressed: solo.pressed,
		released: solo.released,
		player: (n) => (n === 1 ? one : two),
		look,
		get zoom() {
			return zoom;
		},
		pointer,
		get taps() {
			return taps;
		},
		get start() {
			return start;
		},
		key: (code) => down.has(code),
		keyPressed: (code) => went.has(code),
		ray(camera, ndc = pointer.ndc) {
			caster.setFromCamera(ndc, camera);
			return caster;
		},
		setButton(id, on) {
			touched = true;
			if (on) press(`Touch:${id}`);
			else lift(`Touch:${id}`);
		},
		onStick(cb) {
			stickCb = cb;
		},
		get touched() {
			return touched;
		},
		begin() {
			pollPads();
			look.dx = lookAcc.dx;
			look.dy = lookAcc.dy;
			lookAcc = { dx: 0, dy: 0 };
			zoom = zoomAcc;
			zoomAcc = 1;
			taps = tapAcc;
			tapAcc = [];
			start = startAcc;
			startAcc = false;
		},
		end() {
			went.clear();
			left.clear();
		},
		dispose() {
			window.removeEventListener('keydown', onKeyDown);
			window.removeEventListener('keyup', onKeyUp);
			window.removeEventListener('blur', onBlur);
			canvas.removeEventListener('pointerdown', onPointerDown);
			canvas.removeEventListener('pointermove', onPointerMove);
			canvas.removeEventListener('pointerup', onPointerUp);
			canvas.removeEventListener('pointercancel', onPointerUp);
			canvas.removeEventListener('pointerleave', onLeave);
			canvas.removeEventListener('wheel', onWheel);
			canvas.removeEventListener('contextmenu', noMenu);
		}
	};
}
