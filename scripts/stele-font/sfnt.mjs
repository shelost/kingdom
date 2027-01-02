/**
 * A small TrueType and WOFF writer for Stele: simple glyphs made of straight-edged contours,
 * every advance one em, a format-4 cmap. Enough for a CJK web font and nothing more.
 */
import { deflateSync, inflateSync } from 'node:zlib';

const UPM = 1000;
const ASCENT = 880;
const DESCENT = -120;

const u8 = (v) => Buffer.from([v & 0xff]);
const u16 = (v) => { const b = Buffer.alloc(2); b.writeUInt16BE(v & 0xffff); return b; };
const i16 = (v) => { const b = Buffer.alloc(2); b.writeInt16BE(v); return b; };
const u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32BE(v >>> 0); return b; };
const i64date = (date) => {
	// Seconds since 1904-01-01.
	const s = BigInt(Math.floor(date.getTime() / 1000) + 2082844800);
	const b = Buffer.alloc(8);
	b.writeBigInt64BE(s);
	return b;
};
const pad4 = (buf) => (buf.length % 4 ? Buffer.concat([buf, Buffer.alloc(4 - (buf.length % 4))]) : buf);

function checksum(buf) {
	const b = pad4(buf);
	let sum = 0;
	for (let i = 0; i < b.length; i += 4) sum = (sum + b.readUInt32BE(i)) >>> 0;
	return sum;
}

/** One simple glyph. `contours` are flat [x0,y0,x1,y1,…] arrays of on-curve points. */
function glyphRecord(contours) {
	if (!contours.length) return { data: Buffer.alloc(0), xMin: 0, yMin: 0, xMax: 0, yMax: 0, points: 0 };
	let xMin = Infinity, yMin = Infinity, xMax = -Infinity, yMax = -Infinity;
	const ends = [], flags = [], xs = [], ys = [];
	let n = 0, px = 0, py = 0;
	for (const c of contours) {
		for (let i = 0; i < c.length; i += 2) {
			const x = c[i], y = c[i + 1];
			xMin = Math.min(xMin, x); xMax = Math.max(xMax, x);
			yMin = Math.min(yMin, y); yMax = Math.max(yMax, y);
			const dx = x - px, dy = y - py;
			let f = 0x01; // on curve
			if (dx === 0) f |= 0x10;
			else if (Math.abs(dx) < 256) { f |= 0x02 | (dx > 0 ? 0x10 : 0); xs.push(u8(Math.abs(dx))); }
			else xs.push(i16(dx));
			if (dy === 0) f |= 0x20;
			else if (Math.abs(dy) < 256) { f |= 0x04 | (dy > 0 ? 0x20 : 0); ys.push(u8(Math.abs(dy))); }
			else ys.push(i16(dy));
			flags.push(f);
			px = x; py = y; n++;
		}
		ends.push(n - 1);
	}
	// Run-length the flags.
	const packed = [];
	for (let i = 0; i < flags.length; ) {
		let run = 0;
		while (i + run + 1 < flags.length && flags[i + run + 1] === flags[i] && run < 255) run++;
		if (run > 0) { packed.push(flags[i] | 0x08, run); i += run + 1; }
		else { packed.push(flags[i]); i++; }
	}
	const data = Buffer.concat([
		i16(contours.length), i16(xMin), i16(yMin), i16(xMax), i16(yMax),
		...ends.map(u16), u16(0), Buffer.from(packed), ...xs, ...ys
	]);
	return { data, xMin, yMin, xMax, yMax, points: n };
}

function nameTable(names) {
	const records = [], strings = [];
	let offset = 0;
	for (const [id, text] of Object.entries(names).sort((a, b) => a[0] - b[0])) {
		const s = Buffer.from(text, 'utf16le').swap16();
		records.push(Buffer.concat([u16(3), u16(1), u16(0x409), u16(Number(id)), u16(s.length), u16(offset)]));
		strings.push(s);
		offset += s.length;
	}
	return Buffer.concat([u16(0), u16(records.length), u16(6 + 12 * records.length), ...records, ...strings]);
}

function cmapTable(codes) {
	// codes are sorted; glyph id of codes[i] is i + 1. Consecutive runs share one segment.
	const segs = [];
	for (let i = 0; i < codes.length; ) {
		let j = i;
		while (j + 1 < codes.length && codes[j + 1] === codes[j] + 1) j++;
		segs.push({ start: codes[i], end: codes[j], delta: (i + 1 - codes[i]) & 0xffff });
		i = j + 1;
	}
	segs.push({ start: 0xffff, end: 0xffff, delta: 1 });
	const segX2 = segs.length * 2;
	const search = 2 * 2 ** Math.floor(Math.log2(segs.length));
	const sub = Buffer.concat([
		u16(4), u16(16 + segs.length * 8), u16(0),
		u16(segX2), u16(search), u16(Math.floor(Math.log2(segs.length))), u16(segX2 - search),
		...segs.map((s) => u16(s.end)), u16(0),
		...segs.map((s) => u16(s.start)),
		...segs.map((s) => u16(s.delta)),
		...segs.map(() => u16(0))
	]);
	return Buffer.concat([u16(0), u16(2), u16(0), u16(3), u32(20), u16(3), u16(1), u32(20), sub]);
}

/**
 * Build a TrueType font.
 * @param {{ glyphs: Map<number, number[][]>, names: Record<number,string>, weight?: number, bold?: boolean }} font
 *   glyphs: code point -> contours (flat point arrays, font units, any winding: they are put right here).
 */
export function buildTTF({ glyphs, names, weight = 400, bold = false }) {
	const codes = [...glyphs.keys()].sort((a, b) => a - b);
	// The page traces with the ink on the right in screen space; flipping y puts it on the left,
	// so every contour is reversed to give TrueType's clockwise outer contours.
	const records = [glyphRecord([])].concat(
		codes.map((c) =>
			glyphRecord(
				glyphs.get(c).map((flat) => {
					const out = [];
					for (let i = flat.length - 2; i >= 0; i -= 2) out.push(flat[i], flat[i + 1]);
					return out;
				})
			)
		)
	);
	const numGlyphs = records.length;
	const glyf = [], loca = [];
	let off = 0;
	for (const r of records) {
		loca.push(u32(off));
		const d = pad4(r.data);
		glyf.push(d);
		off += d.length;
	}
	loca.push(u32(off));
	const inked = records.filter((r) => r.points);
	const xMin = Math.min(...inked.map((r) => r.xMin)), yMin = Math.min(...inked.map((r) => r.yMin));
	const xMax = Math.max(...inked.map((r) => r.xMax)), yMax = Math.max(...inked.map((r) => r.yMax));
	const maxPoints = Math.max(...records.map((r) => r.points));
	const maxContours = Math.max(...records.map((r) => (r.data.length ? r.data.readInt16BE(0) : 0)));
	// A fixed date, so the same glyphs always give the same file (and the same hashed name).
	const now = new Date('2026-12-11T00:00:00Z');

	const head = Buffer.concat([
		u32(0x00010000), u32(0x00010000), u32(0), u32(0x5f0f3cf5), u16(0x000b), u16(UPM),
		i64date(now), i64date(now), i16(xMin), i16(yMin), i16(xMax), i16(yMax),
		u16(0), u16(8), i16(2), i16(1), i16(0)
	]);
	const hhea = Buffer.concat([
		u32(0x00010000), i16(ASCENT), i16(DESCENT), i16(0), u16(UPM),
		i16(xMin), i16(UPM - xMax), i16(xMax),
		i16(1), i16(0), i16(0), i16(0), i16(0), i16(0), i16(0), i16(0), u16(numGlyphs)
	]);
	const maxp = Buffer.concat([
		u32(0x00010000), u16(numGlyphs), u16(maxPoints), u16(maxContours),
		u16(0), u16(0), u16(2), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0)
	]);
	const os2 = Buffer.concat([
		u16(4), i16(UPM), u16(weight), u16(5), u16(0),
		i16(650), i16(600), i16(0), i16(75), i16(650), i16(600), i16(0), i16(350),
		i16(50), i16(300), i16(0), Buffer.alloc(10),
		u32(0), u32(0), u32(1 << 27), u32(0), // ulUnicodeRange3 bit 59: CJK Unified Ideographs
		Buffer.from('NONE'), u16((bold ? 0x20 : 0x40) | 0x80),
		u16(Math.min(codes[0], 0xffff)), u16(Math.min(codes[codes.length - 1], 0xffff)),
		i16(ASCENT), i16(DESCENT), i16(0), u16(Math.max(ASCENT, yMax)), u16(Math.max(-DESCENT, -yMin)),
		u32((1 << 19) | (1 << 20)), u32(0), // code pages: Korean Wansung, Chinese Traditional
		i16(0), i16(0), u16(0), u16(32), u16(1)
	]);
	const hmtx = Buffer.concat(records.map((r) => Buffer.concat([u16(UPM), i16(r.points ? r.xMin : 0)])));
	const post = Buffer.concat([u32(0x00030000), u32(0), i16(-100), i16(50), u32(0), u32(0), u32(0), u32(0), u32(0)]);

	const tables = {
		'OS/2': os2, cmap: cmapTable(codes), glyf: Buffer.concat(glyf), head, hhea, hmtx,
		loca: Buffer.concat(loca), maxp, name: nameTable(names), post
	};
	const tags = Object.keys(tables).sort();
	const numTables = tags.length;
	const es = Math.floor(Math.log2(numTables)), sr = 2 ** es * 16;
	const header = Buffer.concat([u32(0x00010000), u16(numTables), u16(sr), u16(es), u16(numTables * 16 - sr)]);
	let offset = 12 + 16 * numTables;
	const dir = [], body = [];
	for (const tag of tags) {
		const data = tables[tag];
		dir.push(Buffer.concat([Buffer.from(tag.padEnd(4, ' ')), u32(checksum(data)), u32(offset), u32(data.length)]));
		body.push(pad4(data));
		offset += pad4(data).length;
	}
	const font = Buffer.concat([header, ...dir, ...body]);
	// head.checkSumAdjustment
	const headOffset = dir[tags.indexOf('head')].readUInt32BE(8);
	font.writeUInt32BE((0xb1b0afba - checksum(font)) >>> 0, headOffset + 8);
	return font;
}

/** Wrap a TrueType font as WOFF 1.0, each table deflated when that makes it smaller. */
export function toWOFF(ttf) {
	const numTables = ttf.readUInt16BE(4);
	const entries = [];
	for (let i = 0; i < numTables; i++) {
		const p = 12 + 16 * i;
		const tag = ttf.subarray(p, p + 4);
		const sum = ttf.readUInt32BE(p + 4), off = ttf.readUInt32BE(p + 8), len = ttf.readUInt32BE(p + 12);
		const raw = ttf.subarray(off, off + len);
		const z = deflateSync(raw, { level: 9 });
		entries.push({ tag, sum, len, data: z.length < len ? z : raw });
	}
	let offset = 44 + 20 * numTables;
	const dir = [], body = [];
	for (const e of entries) {
		dir.push(Buffer.concat([e.tag, u32(offset), u32(e.data.length), u32(e.len), u32(e.sum)]));
		body.push(pad4(e.data));
		offset += pad4(e.data).length;
	}
	const header = Buffer.concat([
		Buffer.from('wOFF'), u32(0x00010000), u32(offset), u16(numTables), u16(0),
		u32(ttf.length), u16(1), u16(0), u32(0), u32(0), u32(0), u32(0), u32(0)
	]);
	return Buffer.concat([header, ...dir, ...body]);
}

/** Read back a WOFF written here: code point -> contours, in the form `buildTTF` takes. */
export function readWOFF(woff) {
	const table = {};
	for (let i = 0; i < woff.readUInt16BE(12); i++) {
		const p = 44 + 20 * i;
		const off = woff.readUInt32BE(p + 4), packed = woff.readUInt32BE(p + 8), len = woff.readUInt32BE(p + 12);
		const data = woff.subarray(off, off + packed);
		table[woff.toString('latin1', p, p + 4).trim()] = packed < len ? inflateSync(data) : data;
	}
	const { cmap, loca, glyf } = table;
	const sub = cmap.subarray(20), segX2 = sub.readUInt16BE(6);
	const out = new Map();
	for (let s = 0; s < segX2; s += 2) {
		const end = sub.readUInt16BE(14 + s), start = sub.readUInt16BE(16 + segX2 + s), delta = sub.readUInt16BE(16 + 2 * segX2 + s);
		if (start === 0xffff) continue;
		for (let code = start; code <= end; code++) {
			const id = (code + delta) & 0xffff;
			out.set(code, contoursOf(glyf.subarray(loca.readUInt32BE(id * 4), loca.readUInt32BE(id * 4 + 4))));
		}
	}
	return out;
}

/** The contours of one simple glyph, turned back from TrueType's winding. */
function contoursOf(g) {
	const count = g.readInt16BE(0), ends = Array.from({ length: count }, (_, i) => g.readUInt16BE(10 + 2 * i));
	const n = ends[count - 1] + 1;
	let p = 10 + 2 * count + 2;
	const flags = [];
	while (flags.length < n) {
		const f = g[p++];
		flags.push(f);
		if (f & 0x08) for (let r = g[p++]; r > 0; r--) flags.push(f);
	}
	const axis = (short, same) => {
		let v = 0;
		return flags.map((f) => {
			if (f & short) v += f & same ? g[p++] : -g[p++];
			else if (!(f & same)) (v += g.readInt16BE(p)), (p += 2);
			return v;
		});
	};
	const xs = axis(0x02, 0x10), ys = axis(0x04, 0x20);
	let from = 0;
	return ends.map((end) => {
		const flat = [];
		for (let i = end; i >= from; i--) flat.push(xs[i], ys[i]);
		from = end + 1;
		return flat;
	});
}
