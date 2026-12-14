// Baekje tile motifs as one-colour vectors, and the Eight Great Clans' crests and banners built from them.
//   static/motifs/baekje/*.svg + *.png (1024)            the motifs, one colour on a transparent ground
//   static/crests/baekje-clans/<clan>-crest.svg + .png    round, like an end-tile (1000 px PNG, as the other crests)
//   static/motifs/baekje/simple/*.svg + *.png (512)      the simplified motifs: tile silhouettes, and motifs drawn from the clan names
//   static/crests/baekje-clans/<clan>-crest-alt.svg/.png  the same crest with the house's other motif
//   static/crests/baekje-clans/<clan>-banner.svg + .png   a 600×1600 banner: crest, name in Stele (PNG through headless Chrome)
//   static/crests/baekje-clans/<clan>-seal.svg + .png     the name as a round Sabi tile stamp
//   static/crests/baekje-clans/sheet.svg + .png           every crest, banner and name column; static/motifs/baekje/sheet.png the tile motifs
// The motifs are RECORD (each after a named tile); the crests and banners are INVENTION.
// See docs/brain/world/baekje-clan-crests.md.
// CLI: node scripts/baekje-clan-crests.mjs
//
// Every motif is drawn in a 1000×1000 box in `currentColor`. Incised lines and the gaps that
// separate one raised part from another are cut with a mask, so a motif stays one colour on
// any ground. Ids are prefixed per use so motifs can be dropped into one file many times.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const STATIC = fileURLToPath(new URL('../static/', import.meta.url));
const MOTIF_DIR = STATIC + 'motifs/baekje/';
const CREST_DIR = STATIC + 'crests/baekje-clans/';
const INK = '#2a2420';

const f = (n) => +n.toFixed(1);
const rad = (deg) => (deg * Math.PI) / 180;
const polar = (r, deg, cx = 500, cy = 500) => [f(cx + r * Math.sin(rad(deg))), f(cy - r * Math.cos(rad(deg)))];

/** A leaf-shaped blade from `a` to `b`, `w` wide at its belly, bowed by `bend` (fraction of length). */
function blade([x1, y1], [x2, y2], w, bend = 0) {
	const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
	const nx = -dy / L, ny = dx / L;
	const mx = x1 + dx / 2 + nx * bend * L, my = y1 + dy / 2 + ny * bend * L;
	const p = (s) => [f(mx + nx * s * w), f(my + ny * s * w)];
	const [ax, ay] = p(1), [bx, by] = p(-1);
	return `M${x1} ${y1} Q${ax} ${ay} ${x2} ${y2} Q${bx} ${by} ${x1} ${y1}Z`;
}

/**
 * One-colour relief. `parts` are painted in order: each is { d } (a filled path),
 * { d, gap } (filled, with a gap of `gap` px cut around it so it reads over what is behind),
 * or { stroke, w } (a stroked line). `cuts` are lines/areas carved out afterwards
 * ({ d, w } stroked, or { fill } filled); `keep` are painted back in after the cuts.
 */
function relief(id, parts, cuts = [], keep = []) {
	let mask = `<rect x="-200" y="-200" width="1400" height="1400" fill="#fff"/>`;
	let body = '';
	for (const p of parts) {
		if (p.stroke) {
			const cap = p.cap ?? 'round';
			if (p.gap) mask += `<path d="${p.stroke}" fill="none" stroke="#000" stroke-width="${p.w + 2 * p.gap}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
			mask += `<path d="${p.stroke}" fill="none" stroke="#fff" stroke-width="${p.w}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
			body += `<path d="${p.stroke}" fill="none" stroke="currentColor" stroke-width="${p.w}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
		} else {
			if (p.gap) mask += `<path d="${p.d}" fill="#fff" stroke="#000" stroke-width="${2 * p.gap}" stroke-linejoin="round"/>`;
			mask += `<path d="${p.d}" fill="#fff" fill-rule="${p.rule ?? 'nonzero'}"/>`;
			body += `<path d="${p.d}" fill-rule="${p.rule ?? 'nonzero'}"/>`;
		}
	}
	for (const c of cuts) {
		if (c.fill) mask += `<path d="${c.fill}" fill="#000"/>`;
		else mask += `<path d="${c.d}" fill="none" stroke="#000" stroke-width="${c.w ?? 8}" stroke-linecap="${c.dash ? 'butt' : 'round'}" stroke-linejoin="round"${c.dash ? ` stroke-dasharray="${c.dash}"` : ''}/>`;
	}
	for (const k of keep) {
		if (k.stroke) mask += `<path d="${k.stroke}" fill="none" stroke="#fff" stroke-width="${k.w}" stroke-linecap="round"/>`;
		else mask += `<path d="${k.d}" fill="#fff"/>`;
		body += k.stroke ? `<path d="${k.stroke}" fill="none" stroke="currentColor" stroke-width="${k.w}" stroke-linecap="round"/>` : `<path d="${k.d}"/>`;
	}
	return `<mask id="${id}-cut" maskUnits="userSpaceOnUse" x="-200" y="-200" width="1400" height="1400">${mask}</mask><g mask="url(#${id}-cut)" fill="currentColor">${body}</g>`;
}

/** A circle as four cubic curves, so every path here is plain absolute points that can be turned, flipped and scaled. */
function circle(cx, cy, r) {
	const k = r * 0.5523;
	return `M${f(cx)} ${f(cy - r)}C${f(cx + k)} ${f(cy - r)} ${f(cx + r)} ${f(cy - k)} ${f(cx + r)} ${f(cy)}C${f(cx + r)} ${f(cy + k)} ${f(cx + k)} ${f(cy + r)} ${f(cx)} ${f(cy + r)}C${f(cx - k)} ${f(cy + r)} ${f(cx - r)} ${f(cy + k)} ${f(cx - r)} ${f(cy)}C${f(cx - r)} ${f(cy - k)} ${f(cx - k)} ${f(cy - r)} ${f(cx)} ${f(cy - r)}Z`;
}

/** Turn a path's points about (cx, cy): good enough for the absolute M/L/C/Q paths drawn here. */
function turn(d, deg, cx = 500, cy = 500) {
	const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
	return d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (_, x, y) => {
		const X = +x - cx, Y = +y - cy;
		return `${f(cx + X * c - Y * s)} ${f(cy + X * s + Y * c)}`;
	});
}
const turnAll = (n, d, start = 0) => Array.from({ length: n }, (_, i) => turn(d, start + (360 / n) * i)).join('');
const flipX = (d) => d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (_, x, y) => `${f(1000 - +x)} ${y}`);
const both = (d) => d + flipX(d);

// ── Lotus end-tiles (연화문 수막새) ───────────────────────────────────────────

/** Sabi palace type, 판단원형돌기식: eight broad petals, a round knob at each tip, wedges between, 1+8 seeds. */
function lotusSabi(id) {
	const petal = 'M500 382C462 374 410 302 406 222C402 152 450 100 500 92C550 100 598 152 594 222C590 302 538 374 500 382Z';
	const wedge = 'M496 378L496 150L482 118L518 118L504 150L504 378Z';
	const knobs = Array.from({ length: 8 }, (_, i) => polar(372, 45 * i));
	return relief(
		id,
		[
			{ stroke: circle(500, 500, 470), w: 34 },
			{ d: turnAll(8, petal) },
			{ d: turnAll(8, wedge, 22.5) },
			{ d: circle(500, 500, 112) }
		],
		[
			{ d: circle(500, 500, 92), w: 10 },
			...knobs.map(([x, y]) => ({ d: circle(x, y, 24), w: 7 })),
			...[[500, 500], ...Array.from({ length: 8 }, (_, i) => polar(58, 45 * i + 22.5))].map(([x, y]) => ({ fill: circle(x, y, 17) }))
		],
		[...[[500, 500], ...Array.from({ length: 8 }, (_, i) => polar(58, 45 * i + 22.5))].map(([x, y]) => ({ d: circle(x, y, 10) }))]
	);
}

/** Ungjin type, 판단첨형: eight slimmer petals with sharp, upturned tips, hollowed inside, 1+6 seeds. */
function lotusUngjin(id) {
	const petal = 'M500 392C468 382 430 300 432 232C434 168 468 128 500 70C532 128 566 168 568 232C570 300 532 382 500 392Z';
	const hollow = 'M500 360C478 350 456 296 458 240C460 192 480 164 500 130C520 164 540 192 542 240C544 296 522 350 500 360Z';
	const line = 'M500 380L500 150';
	return relief(
		id,
		[
			{ stroke: circle(500, 500, 470), w: 30 },
			{ d: turnAll(8, petal) },
			{ d: turnAll(8, 'M497 386L497 170L503 170L503 386Z', 22.5) },
			...Array.from({ length: 8 }, (_, i) => ({ d: circle(...polar(330, 45 * i + 22.5), 13) })),
			{ d: circle(500, 500, 98) }
		],
		[
			{ fill: turnAll(8, hollow) },
			{ d: circle(500, 500, 80), w: 8 },
			...[[500, 500], ...Array.from({ length: 6 }, (_, i) => polar(48, 60 * i))].map(([x, y]) => ({ fill: circle(x, y, 15) }))
		],
		[
			{ d: turnAll(8, 'M500 120C516 150 528 176 532 210C520 190 508 170 500 160C492 170 480 190 468 210C472 176 484 150 500 120Z') },
			...[[500, 500], ...Array.from({ length: 6 }, (_, i) => polar(48, 60 * i))].map(([x, y]) => ({ d: circle(x, y, 9) }))
		]
	);
}

/** Sabi temple type, 판단융기식: a raised ridge splits each petal; small triangles between; 1+4+8 seeds. */
function lotusRidged(id) {
	const petal = 'M500 380C458 370 414 300 412 226C410 160 452 108 500 80C548 108 590 160 588 226C586 300 542 370 500 380Z';
	const seeds = [[500, 500], ...Array.from({ length: 4 }, (_, i) => polar(40, 90 * i + 45)), ...Array.from({ length: 8 }, (_, i) => polar(78, 45 * i))];
	return relief(
		id,
		[
			{ stroke: circle(500, 500, 470), w: 30 },
			{ d: turnAll(8, petal) },
			{ d: turnAll(8, 'M500 392L476 352L524 352Z', 22.5) },
			{ d: circle(500, 500, 118) }
		],
		[
			{ d: turnAll(8, 'M500 368C478 330 470 270 474 210C478 160 490 130 500 108'), w: 9 },
			{ d: turnAll(8, 'M500 368C522 330 530 270 526 210C522 160 510 130 500 108'), w: 9 },
			{ d: circle(500, 500, 104), w: 8 },
			...seeds.map(([x, y]) => ({ fill: circle(x, y, 14) }))
		],
		seeds.map(([x, y]) => ({ d: circle(x, y, 8) }))
	);
}

/** Hanseong type (풍납토성): the face parted by double lines into four, two jewel-shaped petals in each, a ringed centre. */
function lotusHanseong(id) {
	const bud = 'M500 380C470 370 452 320 460 270C466 230 486 196 500 170C514 196 534 230 540 270C548 320 530 370 500 380Z';
	return relief(
		id,
		[
			{ stroke: circle(500, 500, 470), w: 34 },
			{ d: turnAll(4, turn(bud, 22.5)) + turnAll(4, turn(bud, -22.5)) },
			{ d: turnAll(4, 'M486 400L486 40L514 40L514 400Z') },
			{ d: circle(500, 500, 100) }
		],
		[
			{ d: turnAll(4, 'M500 396L500 40'), w: 8 },
			{ d: [22.5, -22.5].map((a) => turnAll(4, turn('M500 360C484 340 476 300 482 268C486 240 494 220 500 206', a))).join(''), w: 7 }, // the bud's own line
			{ d: circle(500, 500, 70), w: 9 },
			{ fill: circle(500, 500, 30) }
		],
		[{ d: circle(500, 500, 18) }]
	);
}

/** Oe-ri lotus tile (연화문전): ten plump petals around a broad seed disc, inside a ring of beads. */
function oeriLotus(id, frame = true) {
	const petal = 'M500 370C456 362 420 318 420 268C420 214 460 178 500 178C540 178 580 214 580 268C580 318 544 362 500 370Z';
	const seeds = [[500, 500], ...Array.from({ length: 6 }, (_, i) => polar(60, 60 * i)), ...Array.from({ length: 12 }, (_, i) => polar(104, 30 * i + 15))];
	return relief(
		id,
		[
			...(frame ? [{ stroke: circle(500, 500, 452), w: 10 }] : []),
			{ d: turnAll(10, petal) },
			{ d: circle(500, 500, 150) }
		],
		[
			{ d: turnAll(10, 'M500 336C470 322 462 290 474 262C486 238 512 238 520 258C526 276 512 290 498 284'), w: 9 },
			{ d: circle(500, 500, 134), w: 8 },
			...seeds.map(([x, y]) => ({ fill: circle(x, y, 13) }))
		],
		[...seeds.map(([x, y]) => ({ d: circle(x, y, 7) })), ...(frame ? [{ d: beadPath(420, 44, 11) }] : [])]
	);
}
function beadPath(R, n, r) {
	return Array.from({ length: n }, (_, i) => circle(...polar(R, (360 / n) * i), r)).join('');
}

// ── Oe-ri patterned tiles (부여 외리 문양전, Treasure 343) ─────────────────────

const roundel = (frame) => (frame ? [{ stroke: circle(500, 500, 452), w: 9 }, { stroke: circle(500, 500, 388), w: 6 }] : []);
const roundelBeads = (frame) => (frame ? [{ d: beadPath(420, 46, 12) }] : []);

/** Cloud-scroll tile (와운문전): a small lotus at the heart, eight whirling clouds around it. */
function cloudScroll(id, frame = true) {
	const cloud = 'M500 372C486 318 506 262 556 238C606 214 664 236 674 286C684 334 646 364 612 352C584 342 580 306 606 296';
	const tail = 'M524 380C540 330 572 300 610 292';
	const curl = 'M560 232C540 196 548 160 578 150C602 142 618 160 606 176';
	const lotus = turnAll(8, 'M500 470C488 466 476 446 476 428C476 412 488 402 500 400C512 402 524 412 524 428C524 446 512 466 500 470Z');
	return relief(
		id,
		[
			...roundel(frame),
			{ stroke: turnAll(8, cloud), w: 30 },
			{ stroke: turnAll(8, tail), w: 13 },
			{ stroke: turnAll(8, curl), w: 12 },
			{ d: circle(500, 500, 112) },
			{ d: lotus }
		],
		[{ d: circle(500, 500, 104), w: 10 }, { fill: circle(500, 500, 34) }, { d: turnAll(8, 'M500 466L500 412'), w: 4 }],
		[{ d: circle(500, 500, 20) }, ...roundelBeads(frame)]
	);
}

/** Phoenix tile (봉황문전): a phoenix in profile, wing raised, tail plumes curling, in a ring of beads. */
function phoenix(id, frame = true) {
	const body = 'M432 586C424 526 486 486 552 496C620 506 660 560 640 620C620 676 548 700 488 680C452 668 436 630 432 586Z';
	const neck = 'M552 506C514 470 484 420 494 366C502 322 530 296 562 286L588 318C568 330 556 350 556 380C556 414 586 452 614 500Z';
	const head = 'M538 300C534 262 562 236 594 240C622 244 640 262 646 282L700 300L644 312C632 332 604 342 578 334C556 328 540 316 538 300Z';
	const crest = 'M548 252C520 200 470 168 420 178C392 184 392 214 414 216';
	const crest2 = 'M566 244C552 210 524 194 494 198';
	const wing = [
		blade([500, 540], [300, 250], 34, 0.06),
		blade([492, 556], [262, 340], 32, 0.05),
		blade([488, 574], [246, 432], 30, 0.04),
		blade([488, 592], [262, 520], 26, 0.03)
	].join('');
	const plumes = [
		'M620 640C700 650 760 600 756 520C752 450 690 430 664 470C644 502 676 530 700 512',
		'M600 668C690 720 770 700 790 630C804 576 764 548 738 572',
		'M640 596C736 556 790 450 772 360C758 296 704 284 692 322C684 350 714 362 728 344'
	];
	const legs = 'M520 690L506 780M560 690L566 780';
	const feet = 'M470 790L506 780L530 800M534 792L566 780L598 792';
	const eye = circle(592, 278, 11);
	return relief(
		id,
		[
			...roundel(frame),
			{ d: wing },
			{ stroke: plumes.join(''), w: 26 },
			{ d: body, gap: 10 },
			{ d: neck, gap: 8 },
			{ d: head },
			{ stroke: crest, w: 16 },
			{ stroke: crest2, w: 13 },
			{ stroke: legs, w: 16 },
			{ stroke: feet, w: 11 }
		],
		[
			{ fill: eye },
			{ d: 'M520 560C560 548 600 560 620 590M500 600C550 590 600 600 624 630', w: 7 },
			{ d: 'M560 400C566 430 590 460 610 486', w: 6 },
			{ d: 'M300 250L500 540M262 340L492 556M246 432L488 574M262 520L488 592', w: 5 }
		],
		[{ d: circle(592, 278, 5) }, ...roundelBeads(frame)]
	);
}

/** Coiled-dragon tile (반룡문전): a dragon twisted in an S, head up and turned, inside a ring of beads. */
function dragon(id, frame = true) {
	const spine = 'M560 340C490 336 420 372 396 450C372 530 410 620 490 650C570 680 650 640 660 570C668 512 620 480 576 500';
	const tail = 'M576 500C540 516 530 560 556 588C576 608 604 596 600 574';
	// upper jaw with the snout turned up, the mouth open, the lower jaw
	const head = 'M536 330C532 290 562 258 608 252C646 248 686 258 712 246C728 240 744 248 742 262C740 278 722 286 700 290L640 304L726 322C736 334 726 350 704 348L618 356C578 358 540 352 536 330Z';
	const horn = 'M584 262C560 222 530 200 490 196M560 226C548 206 530 196 508 200';
	const mane = 'M540 316C496 286 452 292 436 324M540 344C494 346 466 372 468 410M556 362C530 392 530 428 552 452';
	const beard = 'M596 354C590 396 612 420 640 408';
	const spikes = [0.08, 0.2, 0.32, 0.44, 0.56].map((t) => {
		// fins on the outer side of the body's big curve, after the tile's back-flames
		const a = 200 + t * 230;
		const [x, y] = polar(148, a, 528, 510);
		const [x2, y2] = polar(212, a + 8, 528, 510);
		return blade([x, y], [x2, y2], 22, 0.12);
	}).join('');
	const foreleg = 'M432 410C392 376 356 352 318 354';
	const claws = 'M318 354C300 336 286 336 276 346M318 354C296 356 284 368 284 384M318 354C312 376 316 392 330 400';
	const hindleg = 'M470 642C430 690 384 714 344 708';
	const hclaws = 'M344 708C326 690 310 690 300 702M344 708C322 714 314 730 318 744M344 708C344 730 354 744 370 748';
	const flames = 'M410 386C380 352 384 318 412 306M452 668C436 710 450 742 480 746';
	const wisps = ['M700 420C730 400 760 418 752 446C746 466 722 464 722 448', 'M268 560C244 540 252 508 280 506C300 506 304 528 288 534', 'M712 690C732 718 716 746 690 742'].join('');
	const fig = relief(
		id + '-fig',
		[
			{ stroke: wisps, w: 12 },
			{ d: spikes },
			{ stroke: foreleg, w: 34 },
			{ stroke: claws, w: 11 },
			{ stroke: hindleg, w: 34 },
			{ stroke: hclaws, w: 11 },
			{ stroke: flames, w: 13 },
			{ stroke: spine, w: 64, gap: 9 },
			{ stroke: tail, w: 32, gap: 8 },
			{ stroke: mane, w: 16 },
			{ stroke: beard, w: 11 },
			{ stroke: horn, w: 15 },
			{ d: head, gap: 8 }
		],
		[
			{ d: spine, w: 34, dash: '6 22' },
			{ fill: circle(612, 286, 13) },
			{ d: 'M560 306C580 296 600 294 620 300', w: 6 }
		],
		[{ d: circle(612, 286, 6) }, { d: 'M690 292L700 314L708 290Z' }]
	);
	return (frame ? relief(id, roundel(true), [], roundelBeads(true)) : '') + `<g transform="matrix(1.14 0 0 1.14 -84 -60)">${fig}</g>`;
}

/** The monster of the two 귀형문전: a frontal figure, mane flaring, belt studded, an apron hanging between bent legs. */
function monsterFigure() {
	// left half; mirrored for the right
	const mane = [
		'M420 174C398 134 356 112 320 120C298 126 300 150 320 150',
		'M384 198C340 162 288 152 256 174C236 188 246 212 266 206',
		'M366 242C316 224 262 232 240 264C228 284 246 300 262 290',
		'M364 294C318 292 274 312 264 346C258 368 278 378 290 364',
		'M382 340C348 356 324 388 328 420C330 440 352 442 356 426'
	].join('');
	const horn = 'M452 170C436 130 440 96 466 72C458 104 466 132 486 162Z';
	const face = 'M500 158C440 158 380 166 360 206C342 246 346 316 376 352C404 384 456 394 500 394';
	const shoulders = 'M500 386C430 386 352 404 316 446C292 474 296 520 318 548L500 548Z';
	const belt = 'M310 548L500 548L500 600L318 600C306 584 304 564 310 548Z';
	const thigh = 'M330 600C306 630 290 664 300 700C306 726 330 744 356 752L404 752C392 724 392 690 412 660C428 636 450 616 470 600Z';
	const arm = 'M330 452C280 430 240 400 236 356C234 330 254 312 276 320C292 326 292 346 278 352';
	const armLeaf = blade([300, 470], [220, 500], 18, 0.1);
	const claw = 'M340 752L316 784M362 754L352 788M384 754L392 786';
	return {
		parts: [
			{ stroke: both(mane), w: 24 },
			{ d: both(horn) },
			{ stroke: both(arm), w: 30 },
			{ d: both(armLeaf) },
			{ d: both(shoulders), gap: 8 },
			{ d: both(face + 'Z'), gap: 9 },
			{ d: both(belt), gap: 6 },
			{ d: both(thigh), gap: 6 },
			{ stroke: both(claw), w: 12 },
			{ d: 'M472 600L528 600L540 800L460 800Z', gap: 7 }
		],
		cuts: [
			// brows, eyes, nose, the mouth's open dark
			{ d: both('M390 212C410 188 456 184 484 206'), w: 12 },
			{ d: both(circle(440, 248, 33)), w: 10 },
			{ d: both('M468 304C454 294 458 270 480 266C490 264 496 268 500 268'), w: 8 },
			{ fill: 'M392 318C430 308 466 312 500 314C534 312 570 308 608 318C604 352 570 382 500 384C430 382 396 352 392 318Z' },
			{ d: both('M330 470C380 460 440 456 500 456'), w: 6 },
			...Array.from({ length: 6 }, (_, i) => ({ d: circle(340 + i * 64, 574, 12), w: 6 })),
			{ d: circle(500, 630, 16), w: 7 },
			{ d: 'M500 650L500 790', w: 6 }
		],
		keep: [
			{ d: both(circle(440, 248, 14)) },
			// teeth: an upper row, fangs down from the corners and up from the jaw
			{ d: both('M426 316L442 316L440 336L428 336ZM448 315L464 315L462 336L450 336ZM470 315L486 315L484 336L472 336ZM490 315L500 315L500 336L492 336Z') },
			{ d: both('M398 318L422 316L412 366Z') },
			{ d: both('M438 380L458 382L450 348Z') }
		]
	};
}

/** Monster-on-lotus tile (연대귀문전): the figure stands on a spreading lotus, a jewel at its foot. */
function monsterLotus(id, frame = true) {
	const m = monsterFigure();
	const petals = Array.from({ length: 11 }, (_, i) => {
		const a = -80 + i * 16;
		const [x, y] = polar(250, a, 500, 930);
		return blade([500 + (x - 500) * 0.4, 930 + (y - 930) * 0.4], [x, y], 40, 0.14);
	}).join('');
	return relief(
		id,
		[
			...(frame ? [{ stroke: 'M60 60H940V940H60Z', w: 10, cap: 'square' }] : []),
			{ d: petals },
			...m.parts,
			{ d: circle(500, 860, 48), gap: 8 }
		],
		[...m.cuts, { d: 'M470 840C480 826 496 822 510 826', w: 6 }],
		m.keep
	);
}

/** Monster-on-rocks tile (산수귀문전): the same figure over crags and running water. */
function monsterRocks(id, frame = true) {
	const m = monsterFigure();
	const crags = both('M150 820L170 700L196 640L226 700L240 620L270 600L296 690L300 820ZM250 830L262 760L288 730L312 780L318 830Z');
	const water = 'M120 850C170 830 220 870 270 850C320 830 370 870 420 850C470 830 530 870 580 850C630 830 680 870 730 850C780 830 830 870 880 850';
	const water2 = water.replace(/(\d+) (\d+)/g, (_, x, y) => `${x} ${+y + 50}`);
	return relief(
		id,
		[
			...(frame ? [{ stroke: 'M60 60H940V940H60Z', w: 10, cap: 'square' }] : []),
			{ d: crags },
			{ stroke: water + water2, w: 16 },
			...m.parts
		],
		[...m.cuts, { d: both('M196 650L210 760M270 610L262 740'), w: 6 }],
		m.keep
	);
}

/** Landscape tile (산경문전): rows of round-topped peaks in threes, trees on the crowns, crags, ground in steps. */
function landscape(id, frame = true) {
	const dome = (x, base, top, w) => `M${x - w} ${base}L${x - w} ${f(top + w * 0.9)}C${x - w} ${f(top - w * 0.3)} ${x + w} ${f(top - w * 0.3)} ${x + w} ${f(top + w * 0.9)}L${x + w} ${base}Z`;
	const pine = (x, y, s = 1) => `M${x} ${y}L${x} ${f(y - 34 * s)}M${f(x - 14 * s)} ${f(y - 10 * s)}L${x} ${f(y - 24 * s)}L${f(x + 14 * s)} ${f(y - 10 * s)}M${f(x - 10 * s)} ${f(y - 22 * s)}L${x} ${f(y - 34 * s)}L${f(x + 10 * s)} ${f(y - 22 * s)}`;
	const crag = (x, base, h, w) => `M${x - w} ${base}L${x - w} ${base - h + w}L${x} ${base - h}L${x + w} ${base - h + w}L${x + w} ${base}Z`;
	const back = [dome(320, 560, 300, 66), dome(500, 560, 230, 74), dome(680, 560, 300, 66)];
	const mid = [dome(410, 700, 420, 62), dome(590, 700, 420, 62), dome(230, 700, 470, 56), dome(770, 700, 470, 56)];
	const front = [crag(150, 790, 300, 34), crag(850, 790, 300, 34), crag(320, 790, 150, 30), crag(500, 790, 200, 34), crag(680, 790, 150, 30), crag(410, 790, 110, 26), crag(590, 790, 110, 26)];
	const pines = [
		pine(320, 250), pine(290, 262, 0.8), pine(350, 262, 0.8),
		pine(500, 172), pine(468, 186, 0.8), pine(532, 186, 0.8),
		pine(680, 250), pine(650, 262, 0.8), pine(710, 262, 0.8),
		pine(410, 372, 0.8), pine(590, 372, 0.8), pine(230, 426, 0.7), pine(770, 426, 0.7)
	].join('');
	const ground = 'M90 800H910V830H860V850H640V830H360V850H140V830H90Z';
	const ground2 = 'M110 862H890V890H110Z';
	const clouds = 'M190 140C210 110 250 112 252 140C254 158 234 162 228 150M748 140C768 110 808 112 810 140C812 158 792 162 786 150';
	return relief(
		id,
		[
			...(frame ? [{ stroke: 'M60 60H940V940H60Z', w: 10, cap: 'square' }] : []),
			{ stroke: clouds, w: 12 },
			{ stroke: pines, w: 7 },
			...back.map((d) => ({ d })),
			...mid.map((d) => ({ d, gap: 9 })),
			...front.map((d) => ({ d, gap: 8 })),
			{ d: ground, gap: 8 },
			{ d: ground2 }
		],
		[
			...back.concat(mid).map((d) => {
				const m = d.match(/M(\d+) (\d+)L\d+ ([\d.]+)/);
				const x = +m[1], base = +m[2];
				return { d: `M${x + 22} ${base - 10}L${x + 22} ${f(+m[3] + 20)}`, w: 6 };
			}),
			{ d: 'M120 815H880', w: 5 }
		]
	);
}

/** Ghost face (귀면): the Oe-ri monster's head, set on a ridge-end tile with the notch for the ridge. */
function ghostFace(id, frame = true) {
	const m = monsterFigure();
	const headParts = m.parts.slice(0, 2).concat(m.parts.slice(5, 6));
	const tile = 'M130 940L130 360C130 160 300 60 500 60C700 60 870 160 870 360L870 940L620 940C620 860 570 810 500 810C430 810 380 860 380 940Z';
	const inner = 'M170 900L170 370C170 190 320 100 500 100C680 100 830 190 830 370L830 900L656 900C646 820 584 770 500 770C416 770 354 820 344 900Z';
	return relief(
		id,
		[
			...(frame ? [{ d: tile + inner, rule: 'evenodd' }] : []),
			...headParts.map((p) => ({ ...p, d: scaleD(p.d, 1.45, 500, 260, 500, 430) }))
		],
		m.cuts.slice(0, 4).map((c) => (c.fill ? { fill: scaleD(c.fill, 1.45, 500, 260, 500, 430) } : { ...c, d: scaleD(c.d, 1.45, 500, 260, 500, 430), w: (c.w ?? 8) * 1.4 })),
		m.keep.map((k) => ({ d: scaleD(k.d, 1.45, 500, 260, 500, 430) }))
	);
}
/** Scale a path about (cx, cy) by s and move that point to (tx, ty); handles absolute coords and the `a` arcs of `circle`. */
function scaleD(d, s, cx, cy, tx, ty) {
	if (!d) return d;
	return d
		.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (_, x, y) => `${f(tx + (+x - cx) * s)} ${f(ty + (+y - cy) * s)}`);
}

// ── King Muryeong's tomb (무령왕릉) and its neighbour, Songsan-ri Tomb 6 ─────────

/** Lotus brick: a lotus in a circle, set between panels of lattice (사격자문), as the bricks are laid in the wall. */
function muryeongLotus(id) {
	const petal = 'M500 450C484 446 466 420 466 396C466 372 484 356 500 352C516 356 534 372 534 396C534 420 516 446 500 450Z';
	const lattice = (x0, x1) => {
		let d = '';
		for (let k = -6; k <= 12; k++) {
			const a = x0 + k * 44;
			d += `M${a} 330L${a + 340} 670M${a + 340} 330L${a} 670`;
		}
		return { d, x0, x1 };
	};
	const L = lattice(110, 300), R = lattice(700, 890);
	const clipL = `<clipPath id="${id}-l"><rect x="110" y="330" width="210" height="340"/></clipPath>`;
	const clipR = `<clipPath id="${id}-r"><rect x="680" y="330" width="210" height="340"/></clipPath>`;
	const lotusOnly = relief(
		id,
		[{ stroke: 'M80 300H920V700H80Z', w: 18, cap: 'square' }, { d: circle(500, 500, 170) }],
		[{ d: circle(500, 500, 150), w: 8 }, { fill: turnAll(8, 'M500 470C480 462 458 420 460 380C462 350 482 334 500 330C518 334 538 350 540 380C542 420 520 462 500 470Z') }],
		[{ d: turnAll(8, 'M500 462C486 454 470 420 472 386C474 360 488 346 500 342C512 346 526 360 528 386C530 420 514 454 500 462Z') }, { d: circle(500, 500, 34) }]
	);
	return `<defs>${clipL}${clipR}</defs>${lotusOnly}<g fill="none" stroke="currentColor" stroke-width="9"><path clip-path="url(#${id}-l)" d="${L.d}"/><path clip-path="url(#${id}-r)" d="${R.d}"/><path d="M330 300V700M670 300V700" stroke-width="12"/></g>`;
}

/** Coin pattern (오수전문): a wuzhu coin, square hole, four lines out from its corners (四出), 五 and 銖. */
function muryeongCoin(id) {
	const wu = 'M396 418H452M424 418L414 582M392 500H448L444 582M384 582H462'; // 五
	const zhu = 'M560 410L540 452L580 452M548 474H578M563 452V584M546 512L556 540M580 512L570 540M540 584H586' + // 金
		'M600 440H656M628 412V584M598 480H660M628 486L600 540M628 486L656 540'; // 朱
	return relief(
		id,
		[{ stroke: circle(500, 500, 400), w: 60 }, { stroke: circle(500, 500, 320), w: 14 }, { stroke: 'M410 410H590V590H410Z', w: 34, cap: 'square' }],
		[]
	) + `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M393 393L270 270M607 393L730 270M607 607L730 730M393 607L270 730" stroke-width="16"/><path transform="translate(-90 0)" d="${wu}" stroke-width="14"/><path transform="translate(110 0)" d="${zhu}" stroke-width="12"/></g>`;
}

// ── Chimi (치미), the ridge-end finial ────────────────────────────────────────

/** After the Baekje chimi from Busosan and the Wangheungsa site: a body with a great tail-fin curled at the top, feathered in rows. */
function chimi(id) {
	const outline = 'M300 920C262 760 250 560 300 400C342 262 420 150 520 96C580 64 650 70 676 112C694 142 676 176 644 176C620 176 604 158 612 140C580 150 556 186 550 236C544 300 566 360 612 400C660 440 712 470 740 540C762 600 766 760 760 920Z';
	const grooves = [
		'M330 900C300 740 294 560 336 420C372 300 440 200 530 140',
		'M370 900C346 740 342 580 378 450C410 340 466 250 548 196',
		'M412 900C392 760 392 610 424 490C450 400 494 324 552 270'
	];
	const steps = Array.from({ length: 14 }, (_, i) => {
		const t = i / 13;
		const y = 880 - t * 640, x = 300 + Math.sin(t * 1.9) * 60 - (t > 0.6 ? (t - 0.6) * 80 : 0);
		return `M${f(x - 20)} ${f(y)}L${f(x + 34)} ${f(y - 30)}`;
	}).join('');
	return relief(
		id,
		[{ d: outline }],
		[
			{ d: grooves.join(''), w: 10 },
			{ d: steps, w: 8 },
			{ d: 'M560 300C590 380 650 430 700 500C730 540 740 620 740 700', w: 9 },
			{ d: 'M470 900L470 640C470 560 500 500 560 470', w: 9 },
			{ d: 'M500 900H740', w: 0.1 },
			{ d: Array.from({ length: 7 }, (_, i) => `M${490 + i * 36} 900L${510 + i * 34} ${640 + i * 6}`).join(''), w: 6 }
		],
		[{ d: 'M250 920H790V940H250Z' }]
	);
}

// ── The set ─────────────────────────────────────────────────────────────────

export const MOTIFS = {
	'lotus-sabi': { draw: lotusSabi, en: 'Lotus, Sabi palace type', ko: '연화문 수막새 · 사비 원형돌기식', src: 'End-tiles from the Sabi palace and Busosan (Buyeo), 6th–7th c.; Buyeo National Museum' },
	'lotus-ridged': { draw: lotusRidged, en: 'Lotus, ridged petals', ko: '연화문 수막새 · 판단융기식', src: 'Ungjin–Sabi end-tiles with a raised ridge on the petal (Daetongsa, Gongju; Buyeo temples)' },
	'lotus-ungjin': { draw: lotusUngjin, en: 'Lotus, Ungjin pointed type', ko: '연화문 수막새 · 웅진 첨형', src: 'Pointed-petal end-tiles of the Ungjin years (Gongju), 475–538; Gongju National Museum' },
	'lotus-hanseong': { draw: lotusHanseong, en: 'Lotus, Hanseong quartered type', ko: '연화문 수막새 · 한성 구획선', src: 'Quartered end-tiles from Pungnap-toseong (Seoul), 4th–5th c.' },
	'oeri-lotus': { draw: oeriLotus, en: 'Oe-ri lotus', ko: '외리 연화문전', src: 'Oe-ri patterned tiles (Treasure 343), Buyeo, early 7th c.; National Museum of Korea' },
	'cloud-scroll': { draw: cloudScroll, en: 'Oe-ri cloud scrolls', ko: '외리 와운문전', src: 'Oe-ri patterned tiles (Treasure 343)' },
	'oeri-phoenix': { draw: phoenix, en: 'Oe-ri phoenix', ko: '외리 봉황문전', src: 'Oe-ri patterned tiles (Treasure 343)' },
	'oeri-dragon': { draw: dragon, en: 'Oe-ri coiled dragon', ko: '외리 반룡문전', src: 'Oe-ri patterned tiles (Treasure 343)' },
	'oeri-monster': { draw: monsterLotus, en: 'Oe-ri monster on a lotus', ko: '외리 연대귀문전', src: 'Oe-ri patterned tiles (Treasure 343)' },
	'oeri-monster-rocks': { draw: monsterRocks, en: 'Oe-ri monster on rocks', ko: '외리 산수귀문전', src: 'Oe-ri patterned tiles (Treasure 343)' },
	'oeri-landscape': { draw: landscape, en: 'Oe-ri landscape', ko: '외리 산수문전', src: 'Oe-ri patterned tiles (Treasure 343)' },
	'ghost-face': { draw: ghostFace, en: 'Ghost face', ko: '귀면', src: 'The Oe-ri monster’s head on a ridge-end tile outline' },
	'muryeong-lotus': { draw: muryeongLotus, en: 'Muryeong lotus brick', ko: '무령왕릉 연화문전', src: 'Bricks of King Muryeong’s tomb (Gongju), 520s; Gongju National Museum' },
	'muryeong-coin': { draw: muryeongCoin, en: 'Wuzhu coin pattern', ko: '오수전문', src: 'Coin-pattern bricks of Songsan-ri Tomb 6, beside Muryeong’s; the wuzhu coins on Muryeong’s land deed' },
	chimi: { draw: chimi, en: 'Chimi', ko: '치미', src: 'Baekje chimi from Busosan and the Wangheungsa site (Buyeo); Buyeo National Museum' }
};

/** The motif as it goes on a crest or banner: the Oe-ri roundels without their own bead ring (the crest has one). */
const figure = (key, id) => {
	const m = MOTIFS[key];
	return m.draw(id, false);
};

// ── Simplified motifs (heraldic: few bold shapes, legible at 32 px) ─────────
// Two kinds. `tile`: a tile motif above, cut down to its silhouette (still RECORD in what it
// follows, INVENTION in the drawing). `name`: drawn from what the clan's character means or is
// built from (see the brain note for which readings are the dictionary's and which are guesses).

const wave = (x1, x2, y, amp, n) => {
	const step = (x2 - x1) / n;
	let d = `M${x1} ${y}`;
	for (let i = 0; i < n; i++) {
		const xa = x1 + step * i;
		d += `C${f(xa + step / 3)} ${f(y - amp * (i % 2 ? -1 : 1))} ${f(xa + (2 * step) / 3)} ${f(y - amp * (i % 2 ? -1 : 1))} ${f(xa + step)} ${y}`;
	}
	return d;
};
const roof = 'M110 470L500 170L890 470L820 500L500 262L180 500Z';

function sLotus(id) {
	const petal = 'M500 400C452 372 398 290 404 214C410 150 456 112 500 104C544 112 590 150 596 214C602 290 548 372 500 400Z';
	const tips = Array.from({ length: 8 }, (_, i) => polar(345, 45 * i));
	return relief(id, [{ d: turnAll(8, petal, 0) }, { d: circle(500, 500, 118), gap: 20 }], [
		...tips.map(([x, y]) => ({ fill: circle(x, y, 26) })),
		{ d: circle(500, 500, 80), w: 18 }
	]);
}
function sCloud(id) {
	const arm = 'M462 392C410 300 420 186 520 150C612 118 676 196 636 262C604 314 532 300 540 246';
	return relief(id, [{ stroke: turnAll(4, arm, 0), w: 62 }, { d: circle(500, 500, 92), gap: 18 }], [{ fill: circle(500, 500, 34) }]);
}
function sPhoenix(id) {
	const body = 'M360 640C352 520 450 450 560 462C650 474 680 560 640 630C600 700 440 724 360 640Z';
	return relief(
		id,
		[
			{ d: blade([420, 600], [150, 210], 52, -0.14) + blade([410, 620], [110, 380], 46, -0.1) + blade([400, 640], [120, 540], 40, -0.06) },
			{ d: body, gap: 16 },
			{ stroke: 'M590 486C650 400 560 340 612 262', w: 62 },
			{ d: circle(626, 240, 58) },
			{ d: 'M672 222L768 250L674 268Z' },
			{ stroke: 'M600 186C572 110 652 74 676 128', w: 28 },
			{ stroke: 'M520 700L500 850M490 850H540M580 700L596 850M586 850H636', w: 24 }
		],
		[{ d: 'M420 600C470 540 560 530 620 580', w: 18 }, { fill: circle(636, 236, 14) }]
	);
}
function sMountains(id) {
	const peak = (x1, x2, top) => `M${x1} 830V${top + (x2 - x1) / 2}C${x1} ${top - 20} ${x2} ${top - 20} ${x2} ${top + (x2 - x1) / 2}V830Z`;
	return relief(id, [
		{ d: peak(170, 390, 420) + peak(610, 830, 420) },
		{ d: peak(360, 640, 200), gap: 20 },
		{ d: 'M120 850H880V900H120Z' }
	]);
}
function sDragon(id) {
	const pts = [];
	for (let i = 0; i <= 70; i++) {
		const t = i / 70;
		pts.push(polar(70 + t * 250, -330 + t * 360));
	}
	const spiral = 'M' + pts.map(([x, y]) => `${x} ${y}`).join('L');
	const [hx, hy] = polar(320, 30);
	return relief(
		id,
		[
			{ stroke: spiral, w: 100 },
			{ d: circle(hx + 40, hy - 20, 104), gap: 16 },
			{ d: blade([hx + 70, hy - 50], [hx + 230, hy - 10], 30, 0.05) + blade([hx + 70, hy + 10], [hx + 210, hy + 50], 24, -0.05) },
			{ stroke: `M${hx + 20} ${hy - 110}C${hx} ${hy - 190} ${hx - 60} ${hy - 210} ${hx - 100} ${hy - 190}`, w: 34 }
		],
		[{ d: spiral, w: 12, dash: '30 24' }, { fill: circle(hx + 66, hy - 40, 18) }]
	);
}
function sCoin(id) {
	return relief(id, [{ d: circle(500, 500, 400) }], [{ fill: 'M410 410H590V590H410Z' }, { d: circle(500, 500, 330), w: 20 }, { d: 'M370 370H630V630H370Z', w: 20 }]);
}
function sChimi(id) {
	const body = 'M340 860C340 610 360 380 460 230C530 128 620 84 690 112C716 124 712 160 682 164C610 172 568 236 566 340C562 520 604 720 660 860Z';
	return relief(id, [{ d: body }, { d: 'M280 868H720V918H280Z' }], [
		{ d: 'M410 840C410 620 430 420 520 270', w: 16 },
		{ d: 'M480 840C478 640 492 460 560 330', w: 16 },
		{ d: 'M550 840C546 680 548 540 572 440', w: 16 }
	]);
}
function sFace(id) {
	const mane = Array.from({ length: 16 }, (_, i) => polar(318, 22.5 * i, 500, 520)).map(([x, y]) => circle(x, y, 64)).join('');
	return relief(
		id,
		[{ d: mane }, { d: circle(500, 520, 300), gap: 18 }, { d: blade([400, 250], [300, 70], 40, 0.12) + blade([600, 250], [700, 70], 40, -0.12), gap: 14 }],
		[
			{ fill: circle(400, 470, 62) + circle(600, 470, 62) },
			{ d: 'M330 380C370 350 420 352 450 380M550 380C580 352 630 350 670 380', w: 22 },
			{ fill: 'M360 620H640V690C570 740 430 740 360 690Z' }
		],
		[{ d: circle(408, 476, 26) + circle(592, 476, 26) }, { d: 'M392 618L426 700L460 618Z' }, { d: 'M540 618L574 700L608 618Z' }]
	);
}

// Name motifs.
function nSandHouse(id) {
	return relief(id, [
		{ d: roof },
		{ d: 'M470 150H530V250H470Z' },
		{ stroke: wave(200, 800, 610, 36, 4) + wave(200, 800, 720, 36, 4) + wave(200, 800, 830, 36, 4), w: 40 }
	]);
}
function nSwallow(id) {
	// A swallow in flight seen from above: a swept wing of layered primaries, a long forked tail with streamers, a small head.
	const prim = Array.from({ length: 7 }, (_, i) => blade([470, 350], [[80, 500], [120, 570], [170, 630], [225, 680], [290, 720], [360, 745], [425, 740]][i], 30 - i * 1.5, 0.07)).join('');
	const cov = Array.from({ length: 4 }, (_, i) => blade([472, 352], [[190, 440], [240, 480], [290, 525], [340, 565]][i], 30, 0.06)).join('');
	const tail = [blade([490, 600], [380, 920], 20, 0.05), blade([495, 600], [440, 800], 28), blade([500, 600], [500, 760], 28), blade([505, 600], [560, 800], 28), blade([510, 600], [620, 920], 20, -0.05)].join('');
	return relief(id, [
		{ d: both(prim), gap: 6 },
		{ d: both(cov), gap: 6 },
		{ d: tail, gap: 6 },
		{ d: 'M500 176C540 186 556 270 548 380C542 470 524 560 500 640C476 560 458 470 452 380C444 270 460 186 500 176Z', gap: 12 },
		{ d: circle(500, 214, 44), gap: 8 },
		{ d: 'M488 178L500 130L512 178Z' }
	]);
}
function nTree(id) {
	return relief(id, [
		{ stroke: 'M500 870V130', w: 64 },
		{ stroke: 'M500 290L340 400M500 290L660 400M500 470L290 610M500 470L710 610M500 650L230 820M500 650L770 820', w: 52 },
		{ d: circle(500, 130, 50) }
	]);
}
function nBlades(id) {
	return relief(id, [{ d: turnAll(3, blade([500, 470], [500, 70], 110, 0.2)) }, { d: circle(500, 500, 96), gap: 22 }], [{ fill: circle(500, 500, 36) }]);
}
function nSun(id) {
	const ray = 'M470 236L500 80L530 236Z';
	return relief(id, [{ d: turnAll(12, ray) }, { d: circle(500, 500, 230) }], [{ d: circle(500, 500, 176), w: 20 }]);
}
function nHorns(id) {
	const horn = 'M460 840C250 780 150 520 220 140C260 420 360 620 480 720Z';
	return relief(id, [{ d: both(horn) }, { d: blade([500, 760], [500, 280], 44), gap: 18 }, { d: 'M440 760H560V800H440Z' }]);
}
function nBarley(id) {
	let grains = '', awns = '';
	for (let i = 0; i < 5; i++) {
		const y = 560 - i * 90;
		for (const s of [-1, 1]) {
			grains += blade([500, y + 40], [500 + s * 80, y - 50], 34, s * 0.05);
			awns += `M${500 + s * 80} ${y - 50}L${500 + s * 220} ${y - 220}`;
		}
	}
	return relief(id, [{ stroke: 'M500 900C500 760 520 640 500 140', w: 30 }, { d: grains }, { stroke: awns + 'M500 150L500 40', w: 10 }]);
}
function nGrass(id) {
	const sprout = (x) => blade([x, 420], [x - 110, 150], 44, -0.12) + blade([x, 420], [x + 110, 150], 44, 0.12);
	return relief(id, [{ d: sprout(340) + sprout(660) }, { stroke: 'M120 450H880', w: 40 }, { d: circle(500, 690, 170) }], [{ fill: 'M470 520L500 600L530 520Z' }]);
}
function nWallsAxe(id) {
	return relief(
		id,
		[
			{ d: 'M140 140H860V860H140ZM220 220V780H780V220Z', rule: 'evenodd' },
			{ stroke: 'M330 720L660 300', w: 40 },
			{ d: blade([560, 250], [770, 380], 48, 0.06), gap: 14 },
			{ d: 'M300 380H460V500H300Z' }
		],
		[...[260, 420, 580, 740].map((x) => ({ fill: `M${x - 30} 130H${x + 30}V170H${x - 30}Z` })), { fill: 'M334 412H426V468H334Z' }]
	);
}
function nRoofWoman(id) {
	return relief(id, [{ d: roof }, { d: 'M470 150H530V250H470Z' }, { d: circle(500, 470, 82) }, { d: 'M500 570C400 584 350 760 280 880H720C650 760 600 584 500 570Z' }], [{ d: 'M390 700C450 740 550 740 610 700', w: 22 }]);
}


// Artifact motifs: each after one real Baekje piece, so the set reads as Baekje and not as a Japanese mon or a Chinese badge.

/** The phoenix on the lid of the Gilt-bronze Incense Burner (Neungsan-ri, Buyeo): wings up, tail raised, standing on a pearl. */
function aPhoenix(id) {
	// After the phoenix on the Gilt-bronze Incense Burner: it stands on the peak of the lid, chest out, neck in an S, a pearl under its throat,
	// the wing fanned back in layered feathers, the long tail flowing down in plumes that end in curls, three feathers in the crest.
	const tail = [
		blade([430, 650], [130, 880], 34, 0.16), blade([440, 660], [200, 800], 30, 0.12), blade([450, 668], [120, 760], 28, 0.1),
		blade([440, 640], [250, 900], 30, 0.2), blade([455, 670], [310, 880], 26, 0.12)
	].join('');
	const primaries = Array.from({ length: 6 }, (_, i) => blade([560, 540], [170 + i * 28, 330 + i * 62], 40, 0.1 - i * 0.012)).join('');
	const coverts = Array.from({ length: 5 }, (_, i) => blade([575, 560], [300 + i * 36, 410 + i * 48], 34, 0.08)).join('');
	const chest = Array.from({ length: 4 }, (_, i) => blade([640 - i * 22, 520 + i * 40], [662 - i * 26, 590 + i * 40], 22, 0.15)).join('');
	return relief(
		id,
		[
			{ d: 'M300 920L450 840L510 862L600 830L730 920Z' },
			{ stroke: 'M505 700L492 826M565 700L586 826', w: 24, gap: 6 },
			{ stroke: 'M492 826L452 850M492 826L482 856M586 826L552 850M586 826L626 846', w: 13 },
			{ d: tail, gap: 8 },
			{ d: 'M390 610C390 520 470 470 560 478C650 486 700 546 670 626C640 700 550 736 470 726C418 716 392 674 390 610Z', gap: 12 },
			{ d: primaries, gap: 7 },
			{ d: coverts, gap: 6 },
			{ stroke: 'M610 500C700 450 600 390 652 322', w: 70, gap: 10 },
			{ d: circle(664, 284, 42), gap: 8 },
			{ d: 'M700 274L780 300L704 316Z' },
			{ d: blade([640, 244], [560, 120], 20, -0.22) + blade([650, 238], [610, 90], 18, -0.15) + blade([634, 258], [520, 170], 18, -0.25) },
			{ d: circle(704, 396, 38), gap: 8 }
		],
		[
			{ d: chest, w: 5 },
			{ fill: circle(676, 278, 12) },
			{ d: 'M470 640C500 600 560 590 610 612M450 680C490 650 560 650 620 670', w: 8 }
		],
		[{ d: circle(696, 388, 14) }]
	);
}

/** The silver flower cap ornament (은화관식), worn by officials of the sixth rank (Nasol) and up: a stem, paired budding branches, a bud on top. */
function aSilverFlower(id) {
	// After the silver cap ornaments of Baekje officials (은화관식): a flat openwork spray, flame-shaped (an ogive), set on a small foot;
	// inside the flame a central stem, vine scrolls that curl into spirals, and a bud at the tip, with small spangles hung from the edge.
	/** A vine arm that leaves the stem at (x, y), swings out to the left and curls into a spiral of one and a half turns, as absolute points (so it can be mirrored). */
	const spiral = (x, y, r) => {
		const C = [x - r * 1.5, y - r * 0.9], R0 = r * 0.95, a0 = 95;
		const lead = Array.from({ length: 8 }, (_, k) => { const t = k / 8; return [f(x + (C[0] + R0 * Math.cos(rad(a0)) - x) * t), f(y + (C[1] + R0 * Math.sin(rad(a0)) - y) * t + Math.sin(t * Math.PI) * r * 0.25)]; });
		const turns = Array.from({ length: 30 }, (_, k) => { const t = k / 29, a = a0 + t * 520, rr = R0 * (1 - 0.72 * t); return [f(C[0] + rr * Math.cos(rad(a))), f(C[1] + rr * Math.sin(rad(a)))]; });
		return 'M' + [...lead, ...turns].map((q) => q.join(' ')).join('L');
	};
	return relief(
		id,
		[
			{ stroke: 'M360 900C280 720 320 480 500 90C680 480 720 720 640 900', w: 26 },
			{ d: 'M330 900C340 850 420 830 500 830C580 830 660 850 670 900Z' },
			{ stroke: 'M500 840V240', w: 28 },
			{ stroke: both(spiral(500, 770, 70)) + both(spiral(500, 620, 58)) + both(spiral(500, 480, 46)), w: 22 },
			{ d: blade([500, 330], [500, 130], 36) + both(blade([470, 360], [420, 270], 22, 0.2)), gap: 6 },
			{ d: [[318, 840, 12], [682, 840, 12], [345, 720, 12], [655, 720, 12], [380, 580, 12], [620, 580, 12], [420, 400, 12], [580, 400, 12]].map(([x, y, r]) => circle(x, y, r + 1)).join('') }
		],
		[{ d: 'M500 330V160', w: 7 }]
	);
}

/** The sun as a flame-ringed disc, the flames after the mandorla flames of the Seosan triad and the Muryeong crown ornaments. */
function aFlameSun(id) {
	const flame = 'M500 300C470 250 456 190 486 120C492 168 520 190 540 230C552 256 540 286 520 300Z';
	return relief(id, [{ d: turnAll(12, flame) }, { d: circle(500, 500, 196), gap: 16 }], [{ d: circle(500, 500, 140), w: 18 }]);
}

/** The tomb guardian beast of King Muryeong's tomb (진묘수): stocky, one iron horn, flame wings on its flanks. */
function aGuardianBeast(id) {
	const body = 'M170 620C170 500 260 450 410 450H620C720 450 780 510 780 600V640C780 690 740 720 690 720H250C200 720 170 680 170 620Z';
	const leg = (x) => `M${x} 680H${x + 110}V790C${x + 130} 790 ${x + 140} 810 ${x + 140} 830H${x - 10}C${x - 10} 800 ${x} 790 ${x} 790Z`;
	const head = 'M640 480C626 370 696 300 790 306C874 312 916 378 906 452C896 524 842 556 780 556C708 556 650 536 640 480Z';
	return relief(
		id,
		[
			{ d: leg(210) + leg(360) + leg(520) + leg(660) },
			{ d: body, gap: 16 },
			{ stroke: 'M190 560C130 540 110 480 140 430C160 400 196 404 200 436', w: 40 },
			{ d: head, gap: 16 },
			{ d: blade([790, 322], [640, 150], 40, 0.18), gap: 10 }
		],
		[
			{ d: 'M300 640C340 570 420 540 500 556M350 676C390 620 450 600 530 612M270 590C300 520 360 500 430 506', w: 16 },
			{ fill: circle(812, 420, 24) },
			{ fill: 'M800 480C840 470 880 460 912 440L912 520C880 530 840 528 800 510Z' }, { d: 'M300 860H760', w: 0.1 }
		]
	);
}

/** The honeysuckle palmette (인동문) of the Muryeong queen's crown ornaments. */
function aHoneysuckle(id) {
	const curl = 'M500 760C420 700 330 640 300 520C280 430 340 380 400 410C440 430 430 490 390 490';
	return relief(id, [
		{ d: blade([500, 820], [500, 130], 90) },
		{ stroke: both(curl), w: 40, gap: 12 },
		{ stroke: both('M500 820C430 840 360 860 300 840'), w: 30 },
		{ d: 'M440 830H560V900H440Z' }
	], [{ d: 'M500 780V220', w: 14 }]);
}

/** The tortoise-shell lattice (귀갑문) painted on the Muryeong queen's wooden pillow: a hexagon net with a flower in each cell. */
function aTortoise(id) {
	const hex = (cx, cy, r) => 'M' + Array.from({ length: 6 }, (_, i) => polar(r, 60 * i + 30, cx, cy).join(' ')).join('L') + 'Z';
	const cells = [[500, 500], ...Array.from({ length: 6 }, (_, i) => polar(260, 60 * i, 500, 500))];
	return relief(
		id,
		[{ stroke: cells.map(([x, y]) => hex(x, y, 150)).join(''), w: 30 }],
		[],
		cells.map(([x, y]) => ({ d: [0, 90, 180, 270].map((deg) => turn(blade([x, y], [x, y - 72], 26), deg, x, y)).join('') }))
	);
}

/** The Gilt-bronze Incense Burner itself: phoenix, mountain lid, lotus bowl, the dragon's stem. */
function aCenser(id) {
	return relief(
		id,
		[
			{ d: 'M330 470C330 300 420 210 500 210C580 210 670 300 670 470Z' },
			{ d: 'M300 480H700C690 590 610 650 500 650C390 650 310 590 300 480Z', gap: 14 },
			{ stroke: 'M500 650C440 700 560 740 500 800', w: 50 },
			{ d: 'M360 860C380 800 440 790 500 800C560 790 620 800 640 860Z' },
			{ d: blade([500, 200], [500, 90], 40) + blade([500, 170], [420, 110], 24, 0.1) + blade([500, 170], [580, 110], 24, -0.1) }
		],
		[
			{ d: 'M380 440C400 380 430 360 450 400M440 440C460 360 500 330 520 380M520 440C540 370 580 350 610 410M390 340C410 300 440 290 460 320M540 330C560 290 590 290 610 330', w: 12 },
			{ d: 'M360 520C400 600 460 620 500 620M640 520C600 600 540 620 500 620M500 500V620', w: 12 }
		]
	);
}

/** The Seven-Branched Sword (칠지도), Baekje's gift to Wa: a blade with three branches on each side, alternating. */
function aChiljido(id) {
	let br = '';
	[[1, 280], [-1, 360], [1, 440], [-1, 520], [1, 600], [-1, 680]].forEach(([s, y]) => {
		br += `M500 ${y + 40}C${500 + s * 90} ${y + 20} ${500 + s * 120} ${y - 40} ${500 + s * 110} ${y - 120}`;
	});
	return relief(id, [{ d: blade([500, 860], [500, 80], 34) }, { stroke: br, w: 26 }, { d: 'M440 840H560V870H440Z' }], [{ d: 'M500 800V180', w: 6, dash: '18 14' }]);
}

export const SIMPLE = {
	'censer-phoenix': { draw: aPhoenix, en: 'Censer phoenix', ko: '대향로 봉황', kind: 'artifact', src: 'The phoenix on the Gilt-bronze Incense Burner, Neungsan-ri temple site, Buyeo (National Treasure; Buyeo National Museum)' },
	'silver-flower': { draw: aSilverFlower, en: 'Silver flower', ko: '은화관식', kind: 'artifact', src: 'Silver cap ornaments (Neungsan-ri, Hanam, Nonsan and other Sabi tombs); Samguk Sagi: officials of Nasol (6th rank) and up wore silver flowers on the cap' },
	'flame-sun': { draw: aFlameSun, en: 'Flame sun', ko: '화염 일상', kind: 'artifact', src: 'A sun ringed with the flame tongues of Baekje mandorlas and the Muryeong gold crown ornaments' },
	'guardian-beast': { draw: aGuardianBeast, en: 'Tomb guardian', ko: '진묘수', kind: 'artifact', src: 'The stone guardian beast of King Muryeong’s tomb, Gongju (National Treasure): one iron horn, flame wings on the flanks' },
	'honeysuckle': { draw: aHoneysuckle, en: 'Honeysuckle', ko: '인동문', kind: 'artifact', src: 'The gold crown ornaments of King Muryeong’s queen' },
	'tortoise': { draw: aTortoise, en: 'Tortoise shell', ko: '귀갑문', kind: 'artifact', src: 'The painted wooden pillow of King Muryeong’s queen' },
	'censer': { draw: aCenser, en: 'Incense burner', ko: '금동대향로', kind: 'artifact', src: 'The Gilt-bronze Incense Burner of Baekje, Buyeo' },
	'chiljido': { draw: aChiljido, en: 'Seven-branched sword', ko: '칠지도', kind: 'artifact', src: 'The Seven-Branched Sword, Baekje’s gift to Wa (Isonokami Shrine, Nara)' },

	'lotus': { draw: sLotus, en: 'Lotus', ko: '연화', kind: 'tile', after: 'lotus-sabi' },
	'cloud': { draw: sCloud, en: 'Cloud scrolls', ko: '운문', kind: 'tile', after: 'cloud-scroll' },
	'phoenix': { draw: sPhoenix, en: 'Phoenix', ko: '봉황', kind: 'tile', after: 'oeri-phoenix' },
	'peaks': { draw: sMountains, en: 'Three peaks', ko: '삼산', kind: 'tile', after: 'oeri-landscape' },
	'dragon': { draw: sDragon, en: 'Coiled dragon', ko: '반룡', kind: 'tile', after: 'oeri-dragon' },
	'coin': { draw: sCoin, en: 'Coin', ko: '오수전', kind: 'tile', after: 'muryeong-coin' },
	'chimi': { draw: sChimi, en: 'Chimi', ko: '치미', kind: 'tile', after: 'chimi' },
	'face': { draw: sFace, en: 'Guardian face', ko: '귀면', kind: 'tile', after: 'ghost-face' },
	'sand-house': { draw: nSandHouse, en: 'House on the sand', ko: '沙宅', kind: 'name', reads: '沙 sand (water over scattered stones) + 宅 dwelling' },
	'swallow': { draw: nSwallow, en: 'Swallow', ko: '燕', kind: 'name', reads: '燕 is a swallow; the character is a drawing of one' },
	'tree': { draw: nTree, en: 'Tree', ko: '木', kind: 'name', reads: '木 is a tree, drawn with branches and roots' },
	'three-blades': { draw: nBlades, en: 'Three blades', ko: '刕', kind: 'name', reads: '刕 is three 刀 knives; the record’s other spelling 劦 is three 力, joined strength' },
	'sun': { draw: nSun, en: 'Sun', ko: '解 = 해', kind: 'name', reads: '解 read as a spelling of native 해, the sun, as in Haemosu (a reading, not settled)' },
	'horns': { draw: nHorns, en: 'Horns and knife', ko: '解', kind: 'name', reads: '解 is 角 horn + 刀 knife + 牛 ox: cutting the horn from an ox (Shuowen)' },
	'barley': { draw: nBarley, en: 'Barley', ko: '牟', kind: 'name', reads: '牟 stands for barley in 來牟, wheat and barley (Book of Songs)' },
	'grass': { draw: nGrass, en: 'Grass on white', ko: '苩', kind: 'name', reads: '苩 is 艹 grass over 白 white' },
	'walls-axe': { draw: nWallsAxe, en: 'Walls and axe', ko: '國', kind: 'name', reads: '國 is walls 囗 round 或: a dagger-axe 戈 guarding a town 口 (Shuowen)' },
	'roof-woman': { draw: nRoofWoman, en: 'Under the roof', ko: '安', kind: 'name', reads: '安 is 女 a woman under 宀 a roof: peace (Shuowen)' }
};

// ── The Eight Great Clans (대성팔족) ─────────────────────────────────────────

const GOLD = '#d9b45f', SILVER = '#dcd8cb', CREAM = '#efe4c8';
// `mon`: the motif on the crest (one of SIMPLE). `alt`: the other one offered for the house.
// Field colours follow the Baekje court's colours by the house's standing in the 640s–650s: purple for the first rank,
// scarlet for the second, and yellow, the colour of the 11th–12th-rank belts (Book of Zhou), for the lesser houses.
export const CLANS = [
	{ id: 'clan-satek', slug: 'satek', en: 'Satek', ko: '사택', hanja: '沙宅', mon: 'censer-phoenix', alt: 'sand-house', field: '#4a2560', metal: GOLD,
		why: 'The queen’s house and the Prime Minister’s chair, in Sabi: the phoenix of the Gilt-bronze Incense Burner, purple for the first rank.' },
	{ id: 'clan-jinmo', slug: 'jinmo', en: 'Jinmo', ko: '진모', hanja: '眞牟', mon: 'lotus', alt: 'barley', field: '#9a2b22', metal: GOLD,
		why: 'The prestige house, tied to the Buddhist stele at Yeongi: the Sabi end-tile lotus on scarlet.' },
	{ id: 'clan-yunbi', slug: 'yunbi', en: 'Yunbi', ko: '연비', hanja: '燕比', mon: 'swallow', alt: 'cloud', field: '#1e5562', metal: SILVER,
		why: '燕 is the swallow: a harbour house, quick between the berths.' },
	{ id: 'clan-mokli', slug: 'mokli', en: 'Mokli', ko: '목리', hanja: '木刕', mon: 'silver-flower', alt: 'tree', field: '#2e5233', metal: CREAM,
		why: '木, a tree: the silver flower that Baekje officials wore on the cap, which is itself a budding tree.' },
	{ id: 'clan-hae', slug: 'hae', en: 'Hae', ko: '해', hanja: '解', mon: 'flame-sun', alt: 'dragon', field: '#1c3768', metal: GOLD,
		why: '解 read as 해, the sun, the oldest name of the eight (the Buyeo 解, Haemosu’s line): a flame-ringed sun on deep blue.' },
	{ id: 'clan-baek', slug: 'baek', en: 'Bek', ko: '백', hanja: '苩', mon: 'coin', alt: 'grass', field: '#d9ab2b', metal: '#2a1c12',
		why: 'Seated at Ungjin, where Muryeong lies with wuzhu coins and a deed for ten thousand cash: the coin in ink on yellow.' },
	{ id: 'clan-guk', slug: 'guk', en: 'Guk', ko: '국', hanja: '國', mon: 'chimi', alt: 'walls-axe', field: '#e0b63e', metal: '#6e1f16',
		why: '國, the state: the chimi that crowns every hall of state, in cinnabar on yellow, for the house that ends in 655.' },
	{ id: 'clan-ahn', slug: 'ahn', en: 'Ahn', ko: '안', hanja: '安', mon: 'face', alt: 'guardian-beast', field: '#c99a36', metal: '#1f3350',
		why: '安, peace, kept at Hanbat on the road to the Charcoal Pass: the guardian-face tile that keeps a hall from harm, facing the viewer, in indigo on yellow.' }
];

// ── Lettering ──
// Hanja are set in Stele (docs/brain/art/stele-font.md). The name columns on the sheet set Hangul in Noto Sans KR
// ExtraBold, rounded by a filter to sit with Stele; the banners and crests carry hanja only.
const STELE_FILES = fs.readdirSync(STATIC + 'fonts/stele').filter((n) => n.endsWith('.woff')).sort();
const fontCSS = (base) => STELE_FILES.map((n, i) => `@font-face{font-family:'Stele${i}';src:url('${base}${n}') format('woff');}`).join('');
const HANJA_FACE = STELE_FILES.map((_, i) => `'Stele${i}'`).join(',') + `,'Noto Serif KR',serif`;
const HANGUL_FACE = `'Noto Sans KR',sans-serif" font-weight="800`;
const IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@800&display=block');`;
const SOFTEN = (id) =>
	`<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.6"/><feComponentTransfer><feFuncA type="linear" slope="10" intercept="-4.5"/></feComponentTransfer></filter>`;
const styleTag = (base, hangul = false) => `<style>${hangul ? IMPORT : ''}${fontCSS(base)}</style>`;

/** A vertical column of characters, centred on x, starting at y (top of the first character). */
function column(text, x, y, size, face, color, gap = 0.08, filter = '') {
	return [...text]
		.map((ch, i) => `<text x="${x}" y="${f(y + size * (i * (1 + gap) + 0.86))}" font-size="${size}" text-anchor="middle" font-family="${face}" fill="${color}"${filter ? ` filter="url(#${filter})"` : ''}>${ch}</text>`)
		.join('');
}
/** One character set upright at a point (its centre). */
const glyph = (ch, x, y, size, color) => `<text x="${f(x)}" y="${f(y + size * 0.36)}" font-size="${size}" text-anchor="middle" font-family="${HANJA_FACE}" fill="${color}">${ch}</text>`;

/** The clan characters as flattened Stele outlines (u across, v up, both 0–1 of the glyph's own box), from `baekje-clan-glyphs.json`. */
const GLYPHS = JSON.parse(fs.readFileSync(fileURLToPath(new URL('./baekje-clan-glyphs.json', import.meta.url)), 'utf8'));
/**
 * One character bent into the ring: its width is laid along an arc of `span` degrees centred on `aMid`, its height runs
 * from radius `r0` (foot) outward to `r1` (head), as inscriptions are bent round a Baekje mirror. The glyph is stretched to fill the cell.
 */
function ringGlyph(ch, aMid, span, r0, r1, shear = 0, taper = 0) {
	const g = GLYPHS[ch];
	const d = g.contours.map((pts) => 'M' + pts.map(([u, v]) => {
		// shear leans the character along the ring, taper narrows its foot so the strokes pull toward the rim
		const w = 1 - taper * (1 - v);
		const ang = aMid + (u - 0.5) * span * w + shear * (v - 0.5) * span;
		const r = r0 + (r1 - r0) * v;
		return polar(r, ang, 250, 250).join(' ');
	}).join('L') + 'Z').join('');
	return `<path d="${d}" fill-rule="nonzero"/>`;
}
/** A small worm-script curl (a spiral of one and a half turns) set between two characters. */
function curl(cx, cy, deg, r = 8) {
	const pts = Array.from({ length: 20 }, (_, i) => { const t = i / 19, a = deg + t * 520, rr = r * (1 - 0.7 * t); return [f(cx + rr * Math.cos(rad(a))), f(cy + rr * Math.sin(rad(a)))]; });
	return `<path d="M${pts.map((p) => p.join(' ')).join('L')}" fill="none" stroke-width="3.4" stroke-linecap="round"/>`;
}

/** Mix a hex colour toward white (t > 0) or black (t < 0). */
function tint(hex, t) {
	const n = parseInt(hex.slice(1), 16), to = t < 0 ? 0 : 255, k = Math.abs(t);
	const ch = (v) => Math.round(v + (to - v) * k).toString(16).padStart(2, '0');
	return '#' + ch(n >> 16) + ch((n >> 8) & 255) + ch(n & 255);
}
/**
 * The samtaegeuk (삼태극): three swirling lobes round one point, laid under the motif as a tone-on-tone ground.
 * Each lobe is bounded by two spiral arms, so the three turn together like a pinwheel of flame.
 * `R` is the radius, `turn` the twist in degrees from centre to rim.
 */
function samtaegeuk(cx, cy, R, turn, tints, edge) {
	const arm = (a0) => Array.from({ length: 25 }, (_, i) => { const t = i / 24; return polar(R * t, a0 + turn * t, cx, cy); });
	return [0, 1, 2].map((i) => {
		const a0 = i * 120, a1 = a0 + 120;
		const e0 = arm(a0), e1 = arm(a1).reverse();
		const rim = Array.from({ length: 13 }, (_, k) => polar(R, a0 + turn + 120 * (1 - k / 12) * -1 + 120, cx, cy));
		const d = 'M' + [...e0, ...rim, ...e1].map((p) => p.join(' ')).join('L') + 'Z';
		return `<path d="${d}" fill="${tints[i]}" stroke="${edge}" stroke-opacity="0.55" stroke-width="3" stroke-linejoin="round"/>`;
	}).join('');
}

/**
 * The crest, after a Baekje bronze mirror: a rim, an inscription band (as on the mirrors of Muryeong's tomb) and the
 * motif inside. The house's name is the band: its characters are bent round the circle, head to the rim, one after
 * another, with a bead between each, so the name makes the ring (as a calligram bends writing into the shape of a thing).
 */
function crestInner(c, id, mon = c.mon) {
	const s = 0.4, chars = [...c.hanja];
	const cells = chars.length === 1 ? 12 : 14; // characters in the ring
	const step = 360 / cells, r0 = 191, r1 = 230;
	const ring = Array.from({ length: cells }, (_, i) => {
		const a = i * step, lean = i % 2 ? 0.1 : -0.1;
		const hi = r1 + (i % 3 === 0 ? 2 : -1), lo = r0 + (i % 2 ? 1 : -1);
		const [bx, by] = polar((r0 + r1) / 2, a + step / 2, 250, 250);
		// the glyph, then its own outline stroked in the field colour: the strokes come out thinner and the edges rougher
		const gl = ringGlyph(chars[i % chars.length], a, step * 1.02, lo, hi, lean, 0.18);
		return `<g>${gl}</g><g fill="none" stroke="${c.field}" stroke-width="1" stroke-linejoin="round">${gl.replace('fill-rule="nonzero"', '')}</g>${i % 2 ? curl(bx, by, i * 40, 7) : ''}`;
	}).join('');
	return `<circle cx="250" cy="250" r="244" fill="${c.field}"/>
<g fill="${c.metal}" stroke="${c.metal}">
<circle cx="250" cy="250" r="237" fill="none" stroke-width="12"/>
<circle cx="250" cy="250" r="188" fill="none" stroke-width="3"/>
${ring}
</g>
<g>${samtaegeuk(250, 250, 184, 170, [tint(c.field, 0.3), tint(c.field, -0.3), tint(c.field, 0.12)], c.metal)}</g>
<g color="${c.metal}" fill="${c.metal}" transform="translate(${f(250 - 500 * s)} ${f(250 - 500 * s)}) scale(${s})">${SIMPLE[mon].draw(id)}</g>`;
}
function crestSVG(c, mon = c.mon, base = '/fonts/stele/') {
	return `<svg width="500" height="500" viewBox="0 0 500 500" fill="none" xmlns="http://www.w3.org/2000/svg">
<title>${c.en} ${c.ko} ${c.hanja}: crest (invention), ${SIMPLE[mon].en}</title>
${styleTag(base)}
${crestInner(c, `${c.slug}-${mon}`, mon)}
</svg>
`;
}

/** The house's seal, after the round stamps pressed into Sabi roof tiles (인각와): the name in a ring, in ink. */
function sealInner(c, color = '#8f2418') {
	const chars = [...c.hanja];
	const size = chars.length === 1 ? 250 : 170;
	const g = chars.length === 1 ? glyph(chars[0], 250, 250, size, color) : chars.map((ch, i) => glyph(ch, 250, 250 + (i - 0.5) * 172, size, color)).join('');
	return `<circle cx="250" cy="250" r="228" fill="none" stroke="${color}" stroke-width="26"/>${g}`;
}
function sealSVG(c, base = '/fonts/stele/') {
	return `<svg width="500" height="500" viewBox="0 0 500 500" fill="none" xmlns="http://www.w3.org/2000/svg">
<title>${c.en} ${c.hanja}: seal (invention, after a Baekje stamped tile)</title>
${styleTag(base)}${sealInner(c)}
</svg>
`;
}

/** The banner: a plain rectangle, 600 × 1600, the crest at its head and the name in Stele down the middle. */
const BW = 600, BH = 1600;
function bannerInner(c, id) {
	const m = c.metal;
	const n = [...c.hanja].length;
	const hs = n === 1 ? 340 : 270;
	const hBlock = hs * (n + (n - 1) * 0.06);
	const top = 600, bottom = 1470;
	const y0 = f(top + (bottom - top - hBlock) / 2);
	const beads = [];
	for (let y = 120; y <= 1480; y += 30) beads.push(`<circle cx="58" cy="${y}" r="6"/><circle cx="542" cy="${y}" r="6"/>`);
	for (let x = 88; x <= 512; x += 30) beads.push(`<circle cx="${x}" cy="1542" r="6"/>`);
	return `<rect width="${BW}" height="${BH}" fill="${c.field}"/>
<g fill="none" stroke="${m}"><rect x="20" y="20" width="${BW - 40}" height="${BH - 40}" stroke-width="14"/><rect x="84" y="88" width="${BW - 168}" height="${BH - 176}" stroke-width="4"/></g>
<g fill="${m}">${beads.join('')}<rect x="0" y="0" width="${BW}" height="22"/></g>
<g transform="translate(${f(BW / 2 - 205)} 110) scale(0.82)">${crestInner(c, id + '-c')}</g>
<g fill="${m}"><path d="M300 ${f(y0 - 50)}l16 16l-16 16l-16 -16z"/></g>
${column(c.hanja, BW / 2, y0, hs, HANJA_FACE, m, 0.06)}`;
}
function bannerSVG(c, base = '/fonts/stele/') {
	return `<svg width="${BW}" height="${BH}" viewBox="0 0 ${BW} ${BH}" fill="none" xmlns="http://www.w3.org/2000/svg">
<title>${c.en} ${c.ko} ${c.hanja}: banner (invention)</title>
${styleTag(base)}
${bannerInner(c, c.slug + '-banner')}
</svg>
`;
}

function motifSVG(key) {
	const m = MOTIFS[key];
	return `<svg width="1000" height="1000" viewBox="0 0 1000 1000" fill="none" xmlns="http://www.w3.org/2000/svg">
<title>${m.en} ${m.ko}: after ${m.src}</title>
<g id="${key}" color="${INK}" fill="${INK}">${m.draw(key)}</g>
</svg>
`;
}
function simpleSVG(key) {
	const m = SIMPLE[key];
	const note = m.kind === 'tile' ? `simplified after ${MOTIFS[m.after].en}` : m.kind === 'artifact' ? `after ${m.src}` : `from the character: ${m.reads}`;
	return `<svg width="1000" height="1000" viewBox="0 0 1000 1000" fill="none" xmlns="http://www.w3.org/2000/svg">
<title>${m.en} ${m.ko}: ${note}</title>
<g id="${key}" color="${INK}" fill="${INK}">${m.draw(key)}</g>
</svg>
`;
}

/** The detailed tile motifs on their own sheet. */
function motifSheetSVG() {
	const keys = Object.keys(MOTIFS);
	const W = 2400, cell = 280, pad = 60;
	const rows = Math.ceil(keys.length / 8);
	const H = 190 + rows * (cell + 70) + 20;
	let out = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Apple SD Gothic Neo, Noto Sans KR, sans-serif">
<rect width="${W}" height="${H}" fill="#f3ecdd"/>
<text x="${pad}" y="90" font-size="54" font-weight="700" fill="${INK}">Baekje tile motifs · 백제 기와 문양</text>
<text x="${pad}" y="140" font-size="26" fill="#5b5048">RECORD: each after a named tile, traced and simplified to one colour. docs/brain/world/baekje-clan-crests.md</text>`;
	keys.forEach((k, i) => {
		const x = pad + (i % 8) * ((W - 2 * pad) / 8), y = 190 + Math.floor(i / 8) * (cell + 70);
		out += `<g transform="translate(${f(x)} ${y}) scale(${cell / 1000})" color="${INK}" fill="${INK}">${MOTIFS[k].draw('ms-' + k)}</g>`;
		out += `<text x="${f(x + cell / 2)}" y="${y + cell + 30}" font-size="22" text-anchor="middle" fill="${INK}">${MOTIFS[k].en}</text>`;
		out += `<text x="${f(x + cell / 2)}" y="${y + cell + 56}" font-size="19" text-anchor="middle" fill="#6b6058">${k}.svg</text>`;
	});
	return out + '</svg>\n';
}

/** Everything for the clans on one page. */
function clanSheetSVG(base) {
	const W = 2640, pad = 60, col = (W - 2 * pad) / 8;
	const keys = Object.keys(SIMPLE);
	const perRow = 13, mc = 120, rowH = mc + 64;
	const yMotifs = 210;
	const yCrest = yMotifs + Math.ceil(keys.length / perRow) * rowH + 60;
	const crest = 260, bw = 230, bh = bw * (BH / BW);
	const yBanner = yCrest + crest + 40;
	const yNames = yBanner + bh + 50;
	const ySeal = yNames + 270;
	const yAlt = ySeal + 220;
	const H = yAlt + 200;
	const KIND = { tile: '#5b5048', artifact: '#1f4a6b', name: '#8a3a22' };
	let out = `<svg width="${W}" height="${f(H)}" viewBox="0 0 ${W} ${f(H)}" xmlns="http://www.w3.org/2000/svg" font-family="Apple SD Gothic Neo, Noto Sans KR, sans-serif">
${styleTag(base, true)}
<defs>${SOFTEN('sheet-soft')}</defs>
<rect width="${W}" height="${f(H)}" fill="#f3ecdd"/>
<text x="${pad}" y="88" font-size="54" font-weight="700" fill="${INK}">The Eight Great Clans of Baekje · 백제 대성팔족</text>
<text x="${pad}" y="134" font-size="25" fill="#5b5048">The eight houses are RECORD (Book of Sui). Crests, banners, seals and colours are INVENTION: no Baekje clan heraldry is known. Hanja in Stele.</text>
<text x="${pad}" y="${yMotifs - 26}" font-size="21" fill="#5b5048">Motifs (simple/*.svg). <tspan fill="${KIND.artifact}">Blue: after a Baekje object.</tspan> <tspan fill="${KIND.tile}">Grey: cut down from a tile.</tspan> <tspan fill="${KIND.name}">Red: drawn from what a clan’s character means.</tspan></text>`;
	keys.forEach((k, i) => {
		const cw = (W - 2 * pad) / perRow;
		const x = pad + (i % perRow) * cw + (cw - mc) / 2, y = yMotifs + Math.floor(i / perRow) * rowH;
		out += `<g transform="translate(${f(x)} ${y}) scale(${mc / 1000})" color="${INK}" fill="${INK}">${SIMPLE[k].draw('sm-' + k)}</g>`;
		out += `<text x="${f(x + mc / 2)}" y="${y + mc + 28}" font-size="17" text-anchor="middle" fill="${KIND[SIMPLE[k].kind]}">${SIMPLE[k].en}</text>`;
	});
	CLANS.forEach((c, i) => {
		const cx = pad + i * col + col / 2;
		out += `<g transform="translate(${f(cx - crest / 2)} ${yCrest}) scale(${crest / 500})">${crestInner(c, 'sh-' + c.slug)}</g>`;
		out += `<g transform="translate(${f(cx - bw / 2)} ${yBanner}) scale(${bw / BW})">${bannerInner(c, 'shb-' + c.slug)}</g>`;
		const n = [...c.hanja].length, hs = n === 1 ? 120 : 100, ks = 72;
		out += column(c.hanja, f(cx - 50), yNames, hs, HANJA_FACE, INK);
		out += column(c.ko, f(cx + 62), yNames + 10, ks, HANGUL_FACE, INK, 0.12, 'sheet-soft');
		out += `<g transform="translate(${f(cx - 65)} ${ySeal}) scale(0.26)">${sealInner(c)}</g>`;
		out += `<text x="${f(cx)}" y="${yAlt - 30}" font-size="24" font-weight="700" text-anchor="middle" fill="${INK}">${c.en} · ${SIMPLE[c.mon].en}</text>`;
		out += `<g transform="translate(${f(cx - 60)} ${yAlt}) scale(0.24)">${crestInner(c, 'sha-' + c.slug, c.alt)}</g>`;
		out += `<text x="${f(cx)}" y="${yAlt + 160}" font-size="19" text-anchor="middle" fill="#6b6058">or: ${SIMPLE[c.alt].en}</text>`;
	});
	return out + '</svg>\n';
}

function png(svg, file, width) {
	const r = new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: true, defaultFontFamily: 'Apple SD Gothic Neo' } });
	fs.writeFileSync(file, r.render().asPng());
}

/** Lettered pages go through headless Chrome, which loads Stele (and Noto Sans KR for the sheet). */
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TMP = fileURLToPath(new URL('./.cache/clan-crests/', import.meta.url));
function chromePNG(svg, file, w, h, scale = 1) {
	fs.mkdirSync(TMP, { recursive: true });
	const html = TMP + 'page.html';
	fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent}svg{display:block}</style>${svg}`);
	fs.rmSync(file, { force: true });
	const r = spawnSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--force-device-scale-factor=${scale}`, '--default-background-color=00000000', `--window-size=${w},${h}`, '--virtual-time-budget=15000', `--screenshot=${file}`, 'file://' + html], { stdio: 'ignore' });
	if (r.status !== 0 || !fs.existsSync(file)) throw new Error('Chrome did not write ' + file);
}

const SIMPLE_DIR = MOTIF_DIR + 'simple/';
const LOCAL = 'file://' + STATIC + 'fonts/stele/';
export { f, rad, polar, blade, relief, circle, turn, turnAll, flipX, both, tint, ringGlyph, curl, samtaegeuk, png, chromePNG, styleTag, glyph, column, STATIC, INK, LOCAL, GOLD, SILVER, CREAM, HANJA_FACE, GLYPHS };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
fs.mkdirSync(SIMPLE_DIR, { recursive: true });
fs.mkdirSync(CREST_DIR, { recursive: true });
for (const key of Object.keys(MOTIFS)) {
	const svg = motifSVG(key);
	fs.writeFileSync(MOTIF_DIR + key + '.svg', svg);
	png(svg, MOTIF_DIR + key + '.png', 1024);
}
for (const key of Object.keys(SIMPLE)) {
	const svg = simpleSVG(key);
	fs.writeFileSync(SIMPLE_DIR + key + '.svg', svg);
	png(svg, SIMPLE_DIR + key + '.png', 512);
}
for (const c of CLANS) {
	fs.writeFileSync(CREST_DIR + `${c.slug}-crest.svg`, crestSVG(c));
	chromePNG(crestSVG(c, c.mon, LOCAL), CREST_DIR + `${c.slug}-crest.png`, 500, 500, 2);
	fs.writeFileSync(CREST_DIR + `${c.slug}-crest-alt.svg`, crestSVG(c, c.alt));
	chromePNG(crestSVG(c, c.alt, LOCAL), CREST_DIR + `${c.slug}-crest-alt.png`, 500, 500);
	fs.writeFileSync(CREST_DIR + `${c.slug}-seal.svg`, sealSVG(c));
	chromePNG(sealSVG(c, LOCAL), CREST_DIR + `${c.slug}-seal.png`, 500, 500);
	fs.writeFileSync(CREST_DIR + `${c.slug}-banner.svg`, bannerSVG(c));
	chromePNG(bannerSVG(c, LOCAL), CREST_DIR + `${c.slug}-banner.png`, BW, BH);
}
const ms = motifSheetSVG();
fs.writeFileSync(MOTIF_DIR + 'sheet.svg', ms);
png(ms, MOTIF_DIR + 'sheet.png', 2400);
fs.writeFileSync(CREST_DIR + 'sheet.svg', clanSheetSVG('/fonts/stele/'));
const sheet = clanSheetSVG(LOCAL);
chromePNG(sheet, CREST_DIR + 'sheet.png', 2640, Math.ceil(+sheet.match(/height="([\d.]+)"/)[1]));
console.log(`wrote ${Object.keys(MOTIFS).length} tile motifs, ${Object.keys(SIMPLE).length} simplified motifs, and ${CLANS.length} crests, alternates, seals and banners, and the sheets`);
}
