// The simple clan crests (mon) for every house in the chronicle: the Eight Great Clans of Baekje, the Buyeo and
// Gwishil houses, the six village houses and royal Kim of Silla, the Gaya Kim, and the Go and Yeon of Goguryeo.
//   static/crests/clans/<slug>.svg + .png    one bold motif on a field, a thin ring of the house's name round it
//   static/crests/clans/sheet.png            all of them, with names
// Simpler than the great crests in static/crests/baekje-clans (those keep the samtaegeuk ground and the
// curled ring): these are what the wiki and the chronicle show at small sizes.
// Every motif is INVENTION in how it is drawn. What each follows (a real object, a place name, a record) is in
// docs/brain/world/clan-crests.md. Modern Korean clan crests are recent; none of them is used here.
// CLI: node scripts/clan-mon.mjs
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
	f, polar, blade, relief, circle, turnAll, flipX, both, tint, ringGlyph, samtaegeuk, png, chromePNG,
	STATIC, LOCAL, GOLD, SILVER, CREAM, GLYPHS, CLANS as BAEKJE_EIGHT, SIMPLE
} from './baekje-clan-crests.mjs';

const OUT = STATIC + 'crests/clans/';

// ── small helpers ─────────────────────────────────────────────────────────────

const oval = (cx, cy, rx, ry) => {
	const kx = rx * 0.5523, ky = ry * 0.5523;
	return `M${f(cx)} ${f(cy - ry)}C${f(cx + kx)} ${f(cy - ry)} ${f(cx + rx)} ${f(cy - ky)} ${f(cx + rx)} ${f(cy)}C${f(cx + rx)} ${f(cy + ky)} ${f(cx + kx)} ${f(cy + ry)} ${f(cx)} ${f(cy + ry)}C${f(cx - kx)} ${f(cy + ry)} ${f(cx - rx)} ${f(cy + ky)} ${f(cx - rx)} ${f(cy)}C${f(cx - rx)} ${f(cy - ky)} ${f(cx - kx)} ${f(cy - ry)} ${f(cx)} ${f(cy - ry)}Z`;
};
const wave = (x1, x2, y, amp, n) => {
	const step = (x2 - x1) / n;
	let d = `M${x1} ${y}`;
	for (let i = 0; i < n; i++) {
		const xa = x1 + step * i, s = i % 2 ? -1 : 1;
		d += `C${f(xa + step / 3)} ${f(y - amp * s)} ${f(xa + (2 * step) / 3)} ${f(y - amp * s)} ${f(xa + step)} ${y}`;
	}
	return d;
};
/** A crenellated top edge from x0 to x1: `n` merlons, standing `h` above yTop. Returns path points left to right (no M). */
const crenel = (x0, x1, yTop, h, n) => {
	const w = (x1 - x0) / (2 * n - 1);
	let d = '';
	for (let i = 0; i < n; i++) {
		const a = x0 + 2 * i * w, b = a + w;
		d += `L${f(a)} ${yTop}L${f(a)} ${yTop - h}L${f(b)} ${yTop - h}L${f(b)} ${yTop}`;
	}
	return d;
};
/** Scale a path of absolute points about (cx, cy). */
const sc = (d, k, cx = 500, cy = 540) => d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (_, x, y) => `${f(cx + (+x - cx) * k)} ${f(cy + (+y - cy) * k)}`);
/** Mirror a path built for the left half. */
const mirror = (d) => d + flipX(d);

// ── the motifs (1000 × 1000, currentColor) ───────────────────────────────────

/** Gyeongju Kim: the Silla gold crown, the tree-shaped uprights (出) and the two antlers; Cheonmachong, Geumgwanchong, Hwangnamdaechong. */
function mCrown(id) {
	let stems = '', tips = '';
	for (const [x, top, rows] of [[500, 130, 4], [330, 250, 3], [670, 250, 3]]) {
		stems += `M${x} 800V${top}`;
		for (let i = 0; i < rows; i++) {
			const y = 700 - i * 112, s = i % 2 ? 1 : -1;
			stems += `M${x} ${y}H${x + s * 66}V${y - 64}`;
			tips += circle(x + s * 66, y - 74, 20);
		}
		tips += circle(x, top - 14, 24);
	}
	const antlers = both('M205 790C130 690 170 560 130 440M160 640C100 610 70 570 62 520M190 700C240 650 250 600 240 540');
	return relief(id, [
		{ d: 'M170 790H830V870H170Z' },
		{ stroke: stems, w: 42 },
		{ stroke: antlers, w: 34 },
		{ d: tips }
	], [{ fill: Array.from({ length: 9 }, (_, i) => circle(230 + i * 67, 830, 11)).join('') }]);
}

/** Surabol Lee: Mount Yang and the Alcheon stream below it (알천 양산촌). */
function mStream(id) {
	return relief(id, [
		{ d: 'M110 560C290 520 390 260 500 150C610 260 710 520 890 560Z' },
		{ stroke: wave(120, 880, 660, 30, 4), w: 38 },
		{ stroke: wave(120, 880, 780, 30, 4), w: 38 },
		{ stroke: wave(120, 880, 900, 30, 4), w: 38 }
	], [{ d: 'M500 330C470 400 440 450 400 500M500 330C530 400 560 450 600 500', w: 14 }]);
}

/** Surabol Choi: a tiger's face, after the tiger of the Silla zodiac guardians and the tiger that gave Alcheon his seat. */
function mTiger(id) {
	return relief(id, [
		{ d: circle(262, 270, 96) },
		{ d: circle(738, 270, 96) },
		{ d: oval(500, 560, 345, 300) }
	], [
		{ fill: circle(262, 276, 44) }, { fill: circle(738, 276, 44) },
		{ d: 'M500 310V440M430 330C432 370 440 410 450 440M570 330C568 370 560 410 550 440', w: 20 },
		{ d: 'M170 510L300 540M180 600L305 600M210 690L315 650M830 510L700 540M820 600L695 600M790 690L685 650', w: 20 },
		{ fill: 'M330 520C370 490 430 500 440 540C400 560 350 555 330 520Z' },
		{ fill: 'M670 520C630 490 570 500 560 540C600 560 650 555 670 520Z' },
		{ fill: oval(500, 725, 135, 90) }
	], [
		{ d: 'M450 640H550L500 705Z' },
		{ stroke: 'M500 705V765M500 765C470 800 430 800 405 770M500 765C530 800 570 800 595 770', w: 16 },
		{ d: circle(385, 522, 14) }, { d: circle(615, 522, 14) }
	]);
}

/** Surabol Jeong: a bundle of wooden slips tied with cord, after the wooden documents (목간) of Anapji and Hamanseong; the house keeps the registers (본피부). */
function mSlips(id) {
	const xs = [250, 375, 500, 625, 750];
	const slips = xs.map((x, i) => {
		const top = i === 2 ? 150 : i % 2 ? 230 : 200;
		return `M${x - 52} 850V${top + 50}Q${x - 52} ${top} ${x} ${top}Q${x + 52} ${top} ${x + 52} ${top + 50}V850Z`;
	}).join('');
	return relief(id, [
		{ d: slips },
		{ stroke: 'M170 400H830', w: 30, gap: 7, cap: 'butt' },
		{ stroke: 'M170 690H830', w: 30, gap: 7, cap: 'butt' }
	], [
		...xs.map((x) => ({ d: `M${x} 290V360M${x} 440V650M${x} 730V820`, w: 12, dash: '14 22' }))
	]);
}

/** Surabol Son: Daesu-chon, the Great Tree village: a broad crown on a stout trunk. */
function mGreatTree(id) {
	return relief(id, [
		{ d: circle(500, 290, 200) + circle(320, 420, 150) + circle(680, 420, 150) + circle(250, 330, 90) + circle(750, 330, 90) },
		{ d: 'M435 520H565L600 790H400Z' },
		{ stroke: 'M410 780C340 790 280 820 230 880M590 780C660 790 720 820 770 880', w: 40 },
		{ stroke: 'M120 890H880', w: 34 }
	], [
		{ d: 'M360 300C400 250 470 250 510 290M560 200C610 210 650 250 660 300M330 430C370 400 420 410 440 440', w: 14 }
	]);
}

/** Surabol Bae: Gumsan Gari-chon, the Gold Mountain and the wall of its hill fort. */
function mGoldPeak(id) {
	const wall = `M70 870V690${crenel(70, 930, 740, 55, 7)}L930 870Z`;
	return relief(id, [
		{ d: 'M90 720L370 310L490 450L650 220L910 720Z' },
		{ d: circle(780, 200, 70) },
		{ d: wall, gap: 12 }
	], [{ fill: 'M440 870V800C440 750 560 750 560 800V870Z' }]);
}

/** Surabol Seol: Myeonghwalsan Goya-chon: a long-necked Silla jar, and the one smoke the six hearths of the house share. */
function mJar(id) {
	const half = 'M380 250H500V850H420C330 850 270 790 245 720C215 640 235 570 290 510C340 455 385 400 380 330Z';
	return relief(id, [
		{ d: half + flipX(half) },
		{ d: 'M390 862H610V905H390Z' },
		{ stroke: 'M500 190C430 150 570 100 500 40', w: 30 },
		{ stroke: 'M400 200C350 170 360 120 410 110M600 200C650 170 640 120 590 110', w: 22 }
	], [
		{ d: 'M262 560C390 610 610 610 738 560M250 680C390 730 610 730 750 680', w: 14 }
	]);
}

/** Geumgwan Kim: the twin fish of Gaya, and below them an iron ingot (덩이쇠), the money and metal of Golden Gaya. */
function mFishPair(id) {
	const fish = [
		blade([330, 640], [330, 190], 92, 0),
		blade([330, 630], [250, 780], 40, 0.12), blade([330, 630], [410, 780], 40, -0.12),
		blade([290, 400], [220, 310], 30, 0.15)
	].join('');
	return relief(id, [
		{ d: fish + flipX(fish) },
		{ d: circle(500, 480, 64) },
		{ d: 'M200 810L380 840H620L800 810V910L620 880H380L200 910Z' }
	], [
		{ d: 'M500 428V532M448 480H552M463 443L537 517M537 443L463 517', w: 13 },
		{ fill: circle(500, 480, 13) },
		{ fill: circle(342, 262, 15) + circle(658, 262, 15) },
		{ d: 'M290 380C330 400 370 380 380 350M290 460C330 480 370 460 380 430M290 540C330 560 370 540 380 510M710 380C670 400 630 380 620 350M710 460C670 480 630 460 620 430M710 540C670 560 630 540 620 510', w: 10 }
	]);
}

/** Go: the sun and its three-legged crow (삼족오), after the Goguryeo tomb murals at Gangseo, Anak and Jian. */
function mSunCrow(id) {
	const rays = turnAll(12, blade([500, 150], [500, 50], 26, 0));
	const k = 1.3;
	const S = (d) => sc(d, k);
	return relief(id, [
		{ stroke: circle(500, 500, 330), w: 32 },
		{ d: rays },
		{ d: S(oval(505, 540, 135, 70)) },
		{ d: S(circle(385, 440, 52)) },
		{ d: S('M345 430L255 462L348 478Z') },
		{ d: S(blade([610, 560], [740, 650], 38, 0.12)) },
		{ d: S(blade([520, 510], [660, 360], 62, 0.22)), gap: 8 },
		{ d: S(blade([470, 495], [545, 320], 50, 0.2)), gap: 8 },
		{ stroke: S('M455 585L420 665M505 600L505 680M555 590L590 670'), w: 22 },
		{ stroke: S('M395 672H445M480 688H530M570 678H620'), w: 20 }
	], [{ fill: circle(f(500 + (375 - 500) * k), f(540 + (432 - 540) * k), 11) }]);
}

/** Yeon: a crow in the ring of a ring-pommel sword (환두대도), above its grip and guard; "salt, iron, crow-stamped blades". */
function mRingCrow(id) {
	return relief(id, [
		{ stroke: circle(500, 290, 175), w: 58 },
		{ d: 'M395 335C395 275 440 238 505 240C555 242 590 262 602 292L650 303L602 322C592 360 555 388 505 388C445 388 395 372 395 335Z' },
		{ d: 'M452 465H548V625H452Z' },
		{ d: 'M320 650C320 625 400 612 500 612C600 612 680 625 680 650C680 678 600 690 500 690C400 690 320 678 320 650Z' },
		{ d: 'M452 700H548L500 965Z' }
	], [
		{ fill: circle(540, 288, 11) },
		{ d: 'M452 500H548M452 545H548M452 590H548', w: 10 }
	]);
}

/** Gwishil: a hill-fort wall with a beacon fire on its tower, after the mountain forts and beacon posts (봉수) the Restoration Army held. */
function mBeacon(id) {
	const wall = `M70 880V680${crenel(70, 370, 690, 50, 3)}L370 560${crenel(370, 630, 560, 50, 4)}L630 690${crenel(630, 930, 690, 50, 3)}L930 880Z`;
	return relief(id, [
		{ d: wall },
		{ d: blade([500, 470], [500, 90], 78, 0) },
		{ d: blade([420, 480], [350, 260], 50, 0.2) },
		{ d: blade([580, 480], [650, 260], 50, -0.2) }
	], [
		{ fill: 'M440 880V790C440 730 560 730 560 790V880Z' },
		{ d: 'M500 410V200', w: 8 }
	]);
}

/** Bolder cuts of the three finest Baekje motifs, for the small crests. */
function bPhoenix(id) {
	const tail = [blade([430, 640], [120, 860], 40, 0.16), blade([440, 650], [210, 780], 36, 0.12), blade([450, 660], [300, 890], 34, 0.18)].join('');
	const wing = Array.from({ length: 4 }, (_, i) => blade([560, 540], [190 + i * 58, 330 + i * 90], 52, 0.1)).join('');
	return relief(id, [
		{ d: 'M290 920L450 850L520 872L610 840L740 920Z' },
		{ stroke: 'M505 700L492 830M565 700L586 830', w: 28, gap: 6 },
		{ d: tail, gap: 5 },
		{ d: oval(560, 600, 150, 100), gap: 5 },
		{ d: wing, gap: 5 },
		{ stroke: 'M640 540C720 520 730 440 690 400C660 370 660 330 690 300', w: 46, gap: 4 },
		{ d: circle(700, 262, 52), gap: 4 },
		{ d: 'M745 258L830 300L745 305Z' },
		{ d: blade([680, 215], [620, 100], 24, 0.1) + blade([700, 212], [700, 80], 24, 0) + blade([720, 215], [780, 110], 24, -0.1) }
	], [{ fill: circle(716, 258, 11) }]);
}
function bSilver(id) {
	const flame = 'M500 70C440 190 290 280 290 470C290 590 370 650 500 700C630 650 710 590 710 470C710 280 560 190 500 70Z';
	return relief(id, [
		{ d: flame },
		{ d: 'M390 720H610L640 800H360Z' },
		{ d: 'M430 810H570V880H430Z' }
	], [
		{ d: 'M500 250V690', w: 18 },
		{ d: 'M500 380C430 380 390 430 410 480C430 520 480 500 475 465M500 380C570 380 610 430 590 480C570 520 520 500 525 465', w: 18 },
		{ d: 'M500 560C440 560 410 600 430 635C450 665 490 645 485 615M500 560C560 560 590 600 570 635C550 665 510 645 515 615', w: 18 }
	]);
}
function bSwallow(id) {
	// a swallow in flight from above: wings swept back, a long forked tail
	const wing = 'M486 380C400 370 220 420 30 620C170 595 340 565 486 530ZM486 540C400 550 280 600 100 730C250 715 400 670 486 620Z';
	const tail = [blade([500, 610], [400, 950], 34, 0.05), blade([500, 610], [600, 950], 34, -0.05)].join('');
	return relief(id, [
		{ d: wing + flipX(wing), gap: 6 },
		{ d: tail, gap: 6 },
		{ d: oval(500, 460, 62, 175) },
		{ d: circle(500, 250, 62) },
		{ d: 'M478 215L500 140L522 215Z' }
	], []);
}
function bChiljido(id) {
	let br = '';
	[[1, 300], [-1, 400], [1, 500], [-1, 600], [1, 700]].forEach(([s, y]) => {
		br += `M500 ${y + 40}C${500 + s * 110} ${y + 20} ${500 + s * 150} ${y - 40} ${500 + s * 140} ${y - 140}`;
	});
	return relief(id, [{ d: blade([500, 880], [500, 60], 52) }, { stroke: br, w: 44 }, { d: 'M410 850H590V900H410Z' }], [{ d: 'M500 780V200', w: 8, dash: '22 16' }]);
}

// ── the houses ───────────────────────────────────────────────────────────────

const INKY = '#2a2420';
const PAPER = '#f6f1e4';
/** `motif`: a draw function (own) or a key of SIMPLE (Baekje's own). `ring`: the characters round the rim. */
const MON = [
	// Silla
	{ slug: 'gyeongju-kim', id: 'clan-gyeongju-kim', en: 'Surabol Kim', ko: '경주 김씨', ring: '金', motif: mCrown, field: PAPER, metal: '#8a2230', nation: 'silla', live: true,
		why: 'The gold crown of Silla: tree-shaped uprights and antlers, as on the crowns of Hwangnam-daechong and Cheonmachong.' },
	{ slug: 'surabol-lee', id: 'clan-surabol-lee', en: 'Surabol Lee', ko: '경주 이씨', ring: '李', motif: mStream, field: PAPER, metal: '#2c3e6b', nation: 'silla', live: true,
		why: 'Alchun Yangsan-chon: Mount Yang above the Alcheon stream.' },
	{ slug: 'surabol-choi', id: 'clan-surabol-choi', en: 'Surabol Choi', ko: '경주 최씨', ring: '崔', motif: mTiger, field: PAPER, metal: '#8a4b1c', nation: 'silla', live: true,
		why: 'The tiger of the Silla zodiac guardians, and the tiger that gave Alchun his mat on the Council. Dolsan Goheo-chon.' },
	{ slug: 'surabol-jeong', id: 'clan-surabol-jeong', en: 'Surabol Jeong', ko: '경주 정씨', ring: '鄭', motif: mSlips, field: PAPER, metal: '#8c2a2a', nation: 'silla', live: true,
		why: 'A bundle of wooden slips: the house of Bonpi-bu keeps the registers.' },
	{ slug: 'surabol-son', id: 'clan-surabol-son', en: 'Surabol Son', ko: '경주 손씨', ring: '孫', motif: mGreatTree, field: PAPER, metal: '#2f5a3c', nation: 'silla', live: true,
		why: 'Musan Daesu-chon, the Great Tree village.' },
	{ slug: 'surabol-bae', id: 'clan-surabol-bae', en: 'Surabol Bae', ko: '경주 배씨', ring: '裵', motif: mGoldPeak, field: PAPER, metal: '#35575a', nation: 'silla', live: true,
		why: 'Gumsan Gari-chon, the Gold Mountain, with the wall of its hill fort.' },
	{ slug: 'surabol-seol', id: 'clan-surabol-seol', en: 'Surabol Seol', ko: '경주 설씨', ring: '薛', motif: mJar, field: PAPER, metal: '#5a2f58', nation: 'silla', live: true,
		why: 'Myeonghwalsan Goya-chon: a long-necked jar, and the one smoke of six hearths.' },
	// Gaya
	{ slug: 'geumgwan-kim', id: 'clan-geumgwan-kim', en: 'Geumgwan Kim', ko: '금관 김씨', ring: '金官', motif: mFishPair, field: PAPER, metal: '#2b3036', nation: 'gaya', live: true,
		why: 'The twin fish of Gaya over an iron ingot, the metal Golden Gaya traded.' },
	// Goguryeo
	{ slug: 'go', id: 'clan-go', en: 'Go', ko: '고씨', ring: '高', motif: mSunCrow, field: PAPER, metal: '#22407a', nation: 'goguryeo', live: true,
		why: 'The sun and its three-legged crow, Goguryeo’s sign on its tomb walls.' },
	{ slug: 'yeon', id: 'clan-yeon', en: 'Yeon', ko: '연씨', ring: '淵', motif: mRingCrow, field: PAPER, metal: '#1c1c20', nation: 'goguryeo', live: true,
		why: 'A crow in the ring of a ring-pommel sword: salt, iron, and blades stamped with the crow.' },
	// Baekje
	{ slug: 'buyeo', id: 'clan-buyeo', en: 'Buyeo', ko: '부여', ring: '扶餘', motif: bChiljido, field: PAPER, metal: '#1d1b22', nation: 'baekje', live: true,
		why: 'The Seven-Branched Sword, Baekje’s royal gift to Wa; black and gold, the king’s gauze cap with gold flowers.' },
	{ slug: 'gwishil', id: 'clan-gwishil', en: 'Gwishil', ko: '귀실', ring: '鬼室', motif: mBeacon, field: PAPER, metal: '#5a4524', nation: 'baekje', live: false,
		why: 'A hill fort and its beacon: the house that raised the Restoration Army.' }
];
// The Eight Great Clans, with the motifs Baekje's great crests use, three of them cut bolder
const BOLD = { 'censer-phoenix': bPhoenix, 'silver-flower': bSilver, swallow: bSwallow, chiljido: bChiljido };
for (const c of BAEKJE_EIGHT) {
	MON.push({ slug: c.slug, id: c.id, en: c.en, ko: c.ko, ring: c.hanja, motif: BOLD[c.mon] ?? c.mon, field: c.field, metal: c.metal, nation: 'baekje', eight: true, live: false, why: c.why });
}

// ── the roundel ──────────────────────────────────────────────────────────────

function monInner(c, uid) {
	const chars = [...c.ring], cells = chars.length === 1 ? 10 : 12, step = 360 / cells, r0 = 193, r1 = 229;
	const ring = Array.from({ length: cells }, (_, i) => ringGlyph(chars[i % chars.length], i * step, step * 0.98, r0, r1, i % 2 ? 0.05 : -0.05, 0.1)).join('');
	const body = typeof c.motif === 'function' ? c.motif(uid) : SIMPLE[c.motif].draw(uid);
	const s = 0.4;
	return `<circle cx="250" cy="250" r="244" fill="${c.field}"/>
<g>${samtaegeuk(250, 250, 186, 170, [tint(c.field, 0.1), tint(c.field, -0.1), tint(c.field, 0.04)], 'none')}</g>
<g fill="${c.metal}" stroke="${c.metal}">
<circle cx="250" cy="250" r="238" fill="none" stroke-width="9"/>
<circle cx="250" cy="250" r="188" fill="none" stroke-width="2.5"/>
${ring}
</g>
<g color="${c.metal}" fill="${c.metal}" transform="translate(${f(250 - 500 * s)} ${f(250 - 500 * s)}) scale(${s})">${body}</g>`;
}
/**
 * The twelve houses that are not among the Eight Great Clans: a plain white field, one colour, no ring of characters and no
 * swirl, and a frame that belongs to the house's land. Baekje (Buyeo, Gwishil) keep the circle; Silla takes the four-lobed cloud
 * cross of the modern Gyeongju Kim crest; Gaya the scalloped sun disc of the modern Gimhae Kim crest; Goguryeo a pentagon shield.
 */
function plainInner(c, uid) {
	const m = c.metal, P = c.field;
	const circ = (cx, cy, r) => (a) => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" ${a}/>`;
	const at = (deg, r) => { const a = (deg * Math.PI) / 180; return [250 + r * Math.sin(a), 250 - r * Math.cos(a)]; };
	let els = [], thin = '', k = 0.4, cx = 250, cy = 250, extra = '';
	if (c.nation === 'goguryeo') {
		const d = 'M48 44H452V252L250 468L48 252Z', d2 = 'M70 66H430V244L250 438L70 244Z';
		els = [(a) => `<path d="${d}" ${a}/>`];
		thin = `<path d="${d2}" fill="none" stroke="${m}" stroke-width="3" stroke-linejoin="round"/>`;
		k = c.slug === 'yeon' ? 0.42 : 0.36; cy = c.slug === 'yeon' ? 232 : 205;
	} else if (c.nation === 'silla') {
		els = [circ(250, 250, 128)];
		for (const a of [0, 90, 180, 270]) {
			const [x, y] = at(a, 152), [kx, ky] = at(a, 228);
			els.push(circ(x, y, 72), circ(kx, ky, 11));
			const t = (a + 90) * Math.PI / 180;
			for (const sd of [-1, 1]) { const [sx, sy] = at(a, 134); els.push(circ(sx + sd * 56 * Math.cos(a * Math.PI / 180), sy + sd * 56 * Math.sin(a * Math.PI / 180), 50)); void t; }
		}
		thin = `<circle cx="250" cy="250" r="118" fill="none" stroke="${m}" stroke-width="3"/>`;
		k = 0.25;
		if (c.slug === 'gyeongju-kim') {
			// the royal house: a small gold tree (出) in each lobe, as on the crown
			const tree = 'M0 -42V44M-26 -20V-2H26V-20M-26 14V30H26V14';
			extra = [0, 90, 180, 270].map((a) => { const [x, y] = at(a, 170); return `<path transform="translate(${f(x)} ${f(y)}) rotate(${a})" d="${tree}" fill="none" stroke="${m}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`; }).join('');
		}
	} else if (c.nation === 'gaya') {
		els = [circ(250, 250, 208)];
		for (let i = 0; i < 16; i++) { const [x, y] = at(i * 22.5, 206); els.push(circ(x, y, 30)); }
		thin = `<circle cx="250" cy="250" r="170" fill="none" stroke="${m}" stroke-width="3"/>`;
		k = 0.34;
	} else {
		els = [circ(250, 250, 238)];
		thin = `<circle cx="250" cy="250" r="214" fill="none" stroke="${m}" stroke-width="3"/>`;
		k = 0.4;
	}
	const sw = 'stroke-linejoin="round"';
	const outline = els.map((e) => e(`fill="${m}" stroke="${m}" stroke-width="22" ${sw}`)).join('');
	const fill = els.map((e) => e(`fill="${P}"`)).join('');
	const body = typeof c.motif === 'function' ? c.motif(uid) : SIMPLE[c.motif].draw(uid);
	return `${outline}${fill}${thin}${extra}
<g color="${m}" fill="${m}" transform="translate(${f(cx - 500 * k)} ${f(cy - 500 * k)}) scale(${k})">${body}</g>`;
}
const inner = (c, uid) => (c.eight ? monInner(c, uid) : plainInner(c, uid));

export function monSVG(c) {
	return `<svg width="500" height="500" viewBox="0 0 500 500" fill="none" xmlns="http://www.w3.org/2000/svg">
<title>${c.en} ${c.ko}: the chronicle’s crest (invention). ${c.why}</title>
${inner(c, c.slug)}
</svg>
`;
}

function sheetSVG() {
	const cols = 5, cell = 330, pad = 30, head = 100;
	const rows = Math.ceil(MON.length / cols);
	const W = cols * cell + pad * 2, H = rows * (cell + 60) + head + pad;
	const items = MON.map((c, i) => {
		const x = pad + (i % cols) * cell + 15, y = head + Math.floor(i / cols) * (cell + 60);
		return `<g transform="translate(${x} ${y})"><g transform="scale(0.6)">${inner(c, 's' + i)}</g><text x="150" y="${300 + 28}" text-anchor="middle" font-size="22" font-weight="700" fill="#f2e9d8" font-family="Apple SD Gothic Neo, sans-serif">${c.ko}  ${c.en}</text></g>`;
	}).join('');
	return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" fill="#17130f"/><text x="${pad}" y="64" font-size="34" font-weight="800" fill="#f2e9d8" font-family="Apple SD Gothic Neo, sans-serif">The houses of the chronicle · 가문 문장 (invention)</text>${items}</svg>`;
}

export { MON };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	fs.mkdirSync(OUT, { recursive: true });
	const only = process.argv[2];
	for (const c of MON) {
		if (only && c.slug !== only) continue;
		fs.writeFileSync(OUT + c.slug + '.svg', monSVG(c));
		png(monSVG(c), OUT + c.slug + '.png', 640);
	}
	const sh = sheetSVG();
	fs.writeFileSync(OUT + 'sheet.svg', sh);
	png(sh, OUT + 'sheet.png', 1800);
	console.log(`wrote ${MON.length} crests and the sheet to ${OUT}`);
}
