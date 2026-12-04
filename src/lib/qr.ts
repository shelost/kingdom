/**
 * A small QR encoder for short strings (staff-card links): byte mode, error
 * level L, versions 1–5, mask 0. Real, scannable codes without a dependency.
 * Follows Nayuki's reference construction; checked against segno in tests.
 */

/** Data codewords and EC codewords per version at level L (one block each for 1–5). */
const CAP: Record<number, { data: number; ecc: number }> = {
	1: { data: 19, ecc: 7 },
	2: { data: 34, ecc: 10 },
	3: { data: 55, ecc: 15 },
	4: { data: 80, ecc: 20 },
	5: { data: 108, ecc: 26 }
};

function mul(x: number, y: number): number {
	let z = 0;
	for (let i = 7; i >= 0; i--) {
		z = (z << 1) ^ ((z >>> 7) * 0x11d);
		z ^= ((y >>> i) & 1) * x;
	}
	return z & 0xff;
}

function divisor(degree: number): number[] {
	const out = new Array<number>(degree).fill(0);
	out[degree - 1] = 1;
	let root = 1;
	for (let i = 0; i < degree; i++) {
		for (let j = 0; j < out.length; j++) {
			out[j] = mul(out[j], root);
			if (j + 1 < out.length) out[j] ^= out[j + 1];
		}
		root = mul(root, 0x02);
	}
	return out;
}

function remainder(data: number[], div: number[]): number[] {
	const out = new Array<number>(div.length).fill(0);
	for (const b of data) {
		const factor = b ^ (out.shift() as number);
		out.push(0);
		div.forEach((c, i) => (out[i] ^= mul(c, factor)));
	}
	return out;
}

/** The module grid (true = dark), without the quiet zone. */
export function qrMatrix(text: string): boolean[][] {
	const bytes = [...new TextEncoder().encode(text)];
	const version = [1, 2, 3, 4, 5].find((v) => 4 + 8 + bytes.length * 8 <= CAP[v].data * 8);
	if (!version) throw new Error(`qrMatrix: "${text}" is too long`);
	const { data: dataLen, ecc } = CAP[version];

	// Bit stream: mode, count, bytes, terminator, padding.
	const bits: number[] = [];
	const put = (v: number, n: number) => {
		for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1);
	};
	put(0b0100, 4);
	put(bytes.length, 8);
	for (const b of bytes) put(b, 8);
	const cap = dataLen * 8;
	put(0, Math.min(4, cap - bits.length));
	put(0, (8 - (bits.length % 8)) % 8);
	for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
	const data: number[] = [];
	for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
	const codewords = [...data, ...remainder(data, divisor(ecc))];

	const size = version * 4 + 17;
	const dark: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
	const fixed: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
	const set = (x: number, y: number, on: boolean) => {
		dark[y][x] = on;
		fixed[y][x] = true;
	};

	for (let i = 0; i < size; i++) {
		set(6, i, i % 2 === 0);
		set(i, 6, i % 2 === 0);
	}
	const finder = (cx: number, cy: number) => {
		for (let dy = -4; dy <= 4; dy++)
			for (let dx = -4; dx <= 4; dx++) {
				const d = Math.max(Math.abs(dx), Math.abs(dy));
				const x = cx + dx;
				const y = cy + dy;
				if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
			}
	};
	finder(3, 3);
	finder(size - 4, 3);
	finder(3, size - 4);
	if (version >= 2) {
		const p = size - 7;
		for (let dy = -2; dy <= 2; dy++)
			for (let dx = -2; dx <= 2; dx++) set(p + dx, p + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
	}

	// Format bits: level L (01), mask 0.
	const fmt = (() => {
		const d = (0b01 << 3) | 0;
		let rem = d;
		for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
		return ((d << 10) | rem) ^ 0x5412;
	})();
	const bit = (i: number) => ((fmt >>> i) & 1) === 1;
	for (let i = 0; i <= 5; i++) set(8, i, bit(i));
	set(8, 7, bit(6));
	set(8, 8, bit(7));
	set(7, 8, bit(8));
	for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
	for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
	for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
	set(8, size - 8, true);

	// Codewords in the zigzag, then mask 0 over everything that is not fixed.
	let i = 0;
	for (let right = size - 1; right >= 1; right -= 2) {
		if (right === 6) right = 5;
		for (let vert = 0; vert < size; vert++)
			for (let j = 0; j < 2; j++) {
				const x = right - j;
				const up = ((right + 1) & 2) === 0;
				const y = up ? size - 1 - vert : vert;
				if (!fixed[y][x] && i < codewords.length * 8) {
					dark[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
					i++;
				}
			}
	}
	for (let y = 0; y < size; y++)
		for (let x = 0; x < size; x++) if (!fixed[y][x] && (x + y) % 2 === 0) dark[y][x] = !dark[y][x];
	return dark;
}

/** One SVG path (unit modules) for the dark cells, for a `viewBox="0 0 size size"`. */
export function qrPath(matrix: boolean[][]): string {
	let d = '';
	matrix.forEach((row, y) => row.forEach((on, x) => on && (d += `M${x} ${y}h1v1h-1z`)));
	return d;
}
