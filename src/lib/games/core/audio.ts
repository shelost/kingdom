import { playLeitmotif, stopLeitmotif } from '$lib/leitmotifs';

/**
 * Sound without files: a few synthesised effects every game shares, and the chronicle's own
 * leitmotifs for music. The audio context wakes on the first key or touch, as browsers require.
 */

type Wave = OscillatorType | 'noise';

export type Sound = {
	/** A raw tone or a burst of noise: pitch in Hz, length in seconds. */
	tone(freq: number, len: number, gain?: number, wave?: Wave, slide?: number): void;
	play(name: SoundName, power?: number): void;
	/** Start a character's or a kingdom's motif (`src/lib/leitmotifs.ts`); it plays once. Returns its length in ms. */
	music(id: string | null): number;
	readonly muted: boolean;
	setMuted(on: boolean): void;
	dispose(): void;
};

export type SoundName =
	| 'tick'
	| 'select'
	| 'step'
	| 'jump'
	| 'land'
	| 'swing'
	| 'hit'
	| 'heavy'
	| 'block'
	| 'clash'
	| 'arrow'
	| 'splash'
	| 'coin'
	| 'good'
	| 'bad'
	| 'win'
	| 'lose'
	| 'drum'
	| 'gong'
	| 'stone'
	| 'wood'
	| 'bell';

const MUTE_KEY = 'kfa.games.muted';

export function makeSound(): Sound {
	let ac: AudioContext | null = null;
	let out: GainNode | null = null;
	let noiseBuf: AudioBuffer | null = null;
	let muted = false;
	try {
		muted = localStorage.getItem(MUTE_KEY) === '1';
	} catch {
		/* private mode */
	}

	const wake = () => {
		if (ac) {
			if (ac.state === 'suspended') void ac.resume();
			return ac;
		}
		const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
		if (!AC) return null;
		try {
			ac = new AC();
		} catch {
			return null;
		}
		out = ac.createGain();
		out.gain.value = muted ? 0 : 0.9;
		out.connect(ac.destination);
		noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
		const d = noiseBuf.getChannelData(0);
		for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
		return ac;
	};
	const onGesture = () => wake();
	window.addEventListener('pointerdown', onGesture);
	window.addEventListener('keydown', onGesture);

	const tone: Sound['tone'] = (freq, len, gain = 0.12, wave = 'sine', slide = 0) => {
		if (muted || !ac || !out || ac.state !== 'running') return;
		const t0 = ac.currentTime;
		const g = ac.createGain();
		g.gain.setValueAtTime(0.0001, t0);
		g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.008);
		g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
		g.connect(out);
		if (wave === 'noise') {
			const src = ac.createBufferSource();
			src.buffer = noiseBuf;
			src.loop = true;
			const f = ac.createBiquadFilter();
			f.type = 'bandpass';
			f.frequency.setValueAtTime(freq, t0);
			if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t0 + len);
			f.Q.value = 0.8;
			src.connect(f).connect(g);
			src.start(t0, Math.random() * 0.5);
			src.stop(t0 + len + 0.02);
		} else {
			const o = ac.createOscillator();
			o.type = wave;
			o.frequency.setValueAtTime(freq, t0);
			if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t0 + len);
			o.connect(g);
			o.start(t0);
			o.stop(t0 + len + 0.02);
		}
	};

	const play: Sound['play'] = (name, p = 1) => {
		switch (name) {
			case 'tick':
				tone(880, 0.04, 0.05 * p, 'triangle');
				break;
			case 'select':
				tone(660, 0.07, 0.08 * p, 'triangle');
				setTimeout(() => tone(990, 0.09, 0.07 * p, 'triangle'), 60);
				break;
			case 'step':
				tone(220, 0.05, 0.035 * p, 'noise', 0.5);
				break;
			case 'jump':
				tone(300, 0.14, 0.07 * p, 'sine', 1.9);
				break;
			case 'land':
				tone(140, 0.09, 0.09 * p, 'noise', 0.4);
				break;
			case 'swing':
				tone(1400, 0.13, 0.07 * p, 'noise', 0.35);
				break;
			case 'hit':
				tone(520, 0.09, 0.16 * p, 'noise', 0.3);
				tone(150, 0.1, 0.14 * p, 'sine', 0.5);
				break;
			case 'heavy':
				tone(320, 0.2, 0.22 * p, 'noise', 0.2);
				tone(80, 0.24, 0.24 * p, 'sine', 0.5);
				break;
			case 'block':
				tone(900, 0.07, 0.1 * p, 'square', 0.7);
				tone(2600, 0.05, 0.05 * p, 'noise');
				break;
			case 'clash':
				tone(1900, 0.22, 0.09 * p, 'triangle', 0.82);
				tone(2840, 0.16, 0.06 * p, 'sine', 0.9);
				tone(3200, 0.05, 0.07 * p, 'noise');
				break;
			case 'arrow':
				tone(2400, 0.18, 0.05 * p, 'noise', 0.3);
				break;
			case 'splash':
				tone(700, 0.3, 0.1 * p, 'noise', 0.3);
				break;
			case 'coin':
				tone(1320, 0.07, 0.07 * p, 'triangle');
				setTimeout(() => tone(1760, 0.12, 0.07 * p, 'triangle'), 55);
				break;
			case 'good':
				tone(523, 0.1, 0.08 * p, 'triangle');
				setTimeout(() => tone(784, 0.16, 0.08 * p, 'triangle'), 90);
				break;
			case 'bad':
				tone(220, 0.16, 0.09 * p, 'sawtooth', 0.7);
				break;
			case 'win':
				[392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.3, 0.09 * p, 'triangle'), i * 120));
				break;
			case 'lose':
				[392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.34, 0.08 * p, 'triangle'), i * 150));
				break;
			case 'drum':
				tone(95, 0.3, 0.3 * p, 'sine', 0.5);
				tone(240, 0.06, 0.1 * p, 'noise', 0.4);
				break;
			case 'gong':
				tone(110, 1.6, 0.16 * p, 'sine', 0.97);
				tone(277, 1.2, 0.06 * p, 'sine', 0.98);
				tone(415, 0.9, 0.04 * p, 'triangle', 0.99);
				break;
			case 'stone':
				tone(1500, 0.035, 0.12 * p, 'square', 0.6);
				tone(420, 0.05, 0.08 * p, 'noise', 0.5);
				break;
			case 'wood':
				tone(520, 0.05, 0.12 * p, 'triangle', 0.6);
				tone(900, 0.03, 0.06 * p, 'noise', 0.5);
				break;
			case 'bell':
				tone(1046, 0.7, 0.07 * p, 'sine', 0.995);
				tone(2093, 0.4, 0.03 * p, 'sine');
				break;
		}
	};

	return {
		tone,
		play,
		music(id) {
			if (!id || muted) {
				stopLeitmotif();
				return 0;
			}
			try {
				return playLeitmotif(id);
			} catch {
				return 0;
			}
		},
		get muted() {
			return muted;
		},
		setMuted(on) {
			muted = on;
			if (out) out.gain.value = on ? 0 : 0.9;
			if (on) stopLeitmotif();
			try {
				localStorage.setItem(MUTE_KEY, on ? '1' : '0');
			} catch {
				/* private mode */
			}
		},
		dispose() {
			window.removeEventListener('pointerdown', onGesture);
			window.removeEventListener('keydown', onGesture);
			stopLeitmotif();
			void ac?.close();
			ac = null;
		}
	};
}
