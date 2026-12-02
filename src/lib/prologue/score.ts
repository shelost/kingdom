/**
 * A small synthesised score: a low drone under everything, and a drum, a gong or a
 * bell struck as each beat lands. No samples; it starts on the click that opens a version.
 */
import type { Beat } from './script';

type Kit = { ctx: AudioContext; out: GainNode; drone: GainNode; filter: BiquadFilterNode };

let kit: Kit | null = null;

function noise(ctx: AudioContext, seconds: number): AudioBufferSourceNode {
	const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
	const data = buf.getChannelData(0);
	for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
	const src = ctx.createBufferSource();
	src.buffer = buf;
	return src;
}

export function startScore(): void {
	if (kit || typeof AudioContext === 'undefined') return;
	const ctx = new AudioContext();
	const out = ctx.createGain();
	out.gain.value = 0.7;
	const squash = ctx.createDynamicsCompressor();
	out.connect(squash).connect(ctx.destination);
	const drone = ctx.createGain();
	drone.gain.value = 0;
	const filter = ctx.createBiquadFilter();
	filter.type = 'lowpass';
	filter.frequency.value = 220;
	filter.Q.value = 4;
	// D and the fifth above it, each doubled a few cents apart so the pair beats slowly
	for (const [f, g] of [[73.4, 0.5], [73.9, 0.5], [110.2, 0.28], [146.6, 0.16]]) {
		const osc = ctx.createOscillator();
		osc.type = 'sawtooth';
		osc.frequency.value = f;
		const gain = ctx.createGain();
		gain.gain.value = g;
		osc.connect(gain).connect(filter);
		osc.start();
	}
	filter.connect(drone).connect(out);
	drone.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 3);
	kit = { ctx, out, drone, filter };
}

export function stopScore(): void {
	if (!kit) return;
	const { ctx, out } = kit;
	out.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
	setTimeout(() => ctx.close().catch(() => {}), 500);
	kit = null;
}

export function setMuted(muted: boolean): void {
	if (!kit) return;
	kit.out.gain.linearRampToValueAtTime(muted ? 0 : 0.7, kit.ctx.currentTime + 0.2);
}

/** A buk: a pitched thud with a skin of noise on the attack. */
function drum(k: Kit, when: number, power = 1): void {
	const { ctx, out } = k;
	const osc = ctx.createOscillator();
	const gain = ctx.createGain();
	osc.frequency.setValueAtTime(150, when);
	osc.frequency.exponentialRampToValueAtTime(42, when + 0.22);
	gain.gain.setValueAtTime(0.9 * power, when);
	gain.gain.exponentialRampToValueAtTime(0.001, when + 0.7);
	osc.connect(gain).connect(out);
	osc.start(when);
	osc.stop(when + 0.75);
	const skin = noise(ctx, 0.08);
	const sg = ctx.createGain();
	const hp = ctx.createBiquadFilter();
	hp.type = 'bandpass';
	hp.frequency.value = 900;
	sg.gain.setValueAtTime(0.35 * power, when);
	sg.gain.exponentialRampToValueAtTime(0.001, when + 0.08);
	skin.connect(hp).connect(sg).connect(out);
	skin.start(when);
}

/** Inharmonic partials with long tails: low and slow for a jing, high and short for a bell. */
function metal(k: Kit, when: number, base: number, length: number, level: number): void {
	const { ctx, out } = k;
	for (const [ratio, g] of [[1, 1], [1.48, 0.55], [2.09, 0.4], [2.76, 0.22], [3.92, 0.12]]) {
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.frequency.setValueAtTime(base * ratio * 1.012, when);
		osc.frequency.exponentialRampToValueAtTime(base * ratio, when + 0.5);
		gain.gain.setValueAtTime(0.0001, when);
		gain.gain.exponentialRampToValueAtTime(level * g, when + 0.012);
		gain.gain.exponentialRampToValueAtTime(0.0001, when + length / ratio ** 0.5);
		osc.connect(gain).connect(out);
		osc.start(when);
		osc.stop(when + length);
	}
}

/** Strike what the beat asks for (`after` seconds from now), and open or close the drone to suit its act. */
export function strike(beat: Pick<Beat, 'act' | 'sound'>, after = 0): void {
	if (!kit) return;
	const now = kit.ctx.currentTime + 0.02 + after;
	const bright = { myth: 260, fall: 620, three: 340, age: 300, feel: 520, crown: 700 }[beat.act];
	kit.filter.frequency.linearRampToValueAtTime(bright, now + 1.2);
	if (beat.sound === 'drum') drum(kit, now);
	else if (beat.sound === 'gong') metal(kit, now, 98, 5, 0.3);
	else if (beat.sound === 'bell') metal(kit, now, 587, 2.6, 0.1);
	else if (beat.sound === 'roll') for (let i = 0; i < 7; i++) drum(kit, now + i * (0.2 - i * 0.012), 0.35 + i * 0.1);
}

/** One loose hit, for a version that cuts inside a beat. */
export function hit(power = 0.7): void {
	if (kit) drum(kit, kit.ctx.currentTime + 0.01, power);
}
