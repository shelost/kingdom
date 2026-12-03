#!/usr/bin/env node
/**
 * Paints the stills of a manifest with fal.ai FLUX.2 [pro] edit, for slots that already exist in story.json.
 *
 *   node scripts/generate-stills.mjs <manifest.json> [id…] [--dry] [--force] [--size 2048x1024] [--seed n] [--safety 1-5]
 *
 * Manifest item: { "id", "sheet": ["/ch_a.png", …], "bust"?: true, "plates"?: ["<slot id>", …], "time"?: "day" | "night", "prompt"? }
 *   sheet   character portraits, laid LEFT to RIGHT on one sheet; the scene names them by panel
 *   bust    crop each portrait to head and chest, so the faces are large
 *   plates  finished stills this one is cut between: their paint, light and costumes are matched, not their framing
 *   time    the ground of the frame: white by day, black at night
 *   prompt  the scene; the slot's own prompt when the item has none
 * The scene is wrapped in the intro-card look (a painted webtoon still), as chronicle-image-style.mdc asks.
 *
 * `--dry` builds the sheet and prints each full prompt without calling fal.ai.
 * Reads FAL_KEY from the environment, or from .env.local / .env here or in the main checkout. Never logs it.
 * Writes <id>.jpg into the Cursor assets folder; `node scripts/install-temp-art.mjs <manifest.json>` installs it.
 * A starred still is never painted over, and a still that already has art is skipped without --force.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = '/Users/heewon/.cursor/projects/Users-heewon-Documents-GitHub-kingdom/assets';
const MODEL = process.env.FAL_STILLS_MODEL ?? 'fal-ai/flux-2-pro/edit';
const STORY = path.join(ROOT, 'src/lib/data/story.json');
const STARS = path.join(ROOT, 'src/lib/data/image-stars.json');

const FRAME = 'A 2:1 movie frame composed for a 2:1 letterbox crop (nothing important at the top or bottom edge).';
const BRUSH =
	"EVERYTHING ELSE IS PAINTED: visible textured brushwork — loose digital-paint strokes and dry-brush, charcoal-like hatching that follow every fold of the silk and every plate of armour, the shadows built from layered strokes, the brightest ridges laid in with single confident strokes, a faint paper-and-canvas grain; at the edges of the garments the linework breaks into loose sketchy strokes. MYTHIC PAINTED FINISH: rich saturated jewel-tone colour, never a muddy grey-brown wash; splashed sumi-ink spatter and dry-brush flying-white streaks breaking out at the frame edges; ONE bold sweeping painted ribbon of the scene's accent colour (cloth, smoke, banner, mist or light) carving across the composition like a brushstroke of legend. NOT flat cel-shading, NOT smooth airbrushed gradients, NOT a clean vector look, NOT photoreal, NOT 3D.";
const BACKGROUND =
	"the background IS the place and the moment of the scene — open sky if they are in the sky, the hall if they are in a hall, the gate, the river, the snow — painted loosely in atmospheric brushwork (drifting smoke, cloud, haze, mist, falling snow, embers) in the scene's own colours, soft and out of focus, with a faint bokeh of small lights; it has colour, weather and depth — never a flat black void, never a detailed set";
const KEY_LIGHT =
	"ONE hard directional key light that belongs to the place (a brazier, a lamp, the sun through cloud, a torch, moonlight) rakes across the faces and clothes from the side or from below, modelling them in high contrast with deep painted shadows and a thin edge of the same light along the silhouette. Each character's colour lives in that light and in the atmosphere around them — never a glow aura or halo.";

/** The intro-card look for a scene still: what comes before the scene, and what comes after it. */
const OPEN = `A KOREAN WEBTOON movie still PAINTED like a premium digital painting, the look of a dramatic manhwa cover. ${FRAME} The shot the scene names (wide establishing, two-shot, close-up, over-the-shoulder) from a dramatic camera angle (low three-quarter, worm's-eye, high overhead or dutch), never a flat straight-on catalogue pose. Named characters' FACES are drawn exactly like the attached character sheet: the same confident ink linework drawn BOLD and THICK with real line weight — a heavy tapered black contour around the whole silhouette and the hair mass, medium lines for folds and features, fine lines only for lashes and loose strands and manhwa face design (eye shape, brows, nose, jaw, hairline and hair), recognisably those characters, in the clothes the scene gives them. KOREAN FACES on everyone in frame: living eyes with WHITE sclera, a catchlight, and BLACK ink-black iris and pupil (never brown, hazel, amber, blue, grey or green, never the whole eyeball painted solid black); a low soft Korean nasal bridge, never a high European nose. ${BRUSH}`;
const TAIL = `BACKGROUND AND LIGHT (painterly tenebrism): ${BACKGROUND}; crowds and armies only as massed painted shapes dissolving into haze. ${KEY_LIGHT} Faces and bodies act the beat: real expressions, real weight, mid-motion. Faces from the sheet; new poses, never the sheet's stance. Each named person appears once, never cloned. Everyone wears period clothing of their own court (Korean, Tang, Yamato, Mohe furs), never European dress. No text, no speech bubbles, no panel borders, no watermark.`;
const GROUND = {
	night:
		'NIGHT GROUND: the frame is built on BLACK — crushed ink-black night masses around the subject, the place pulled out of the dark only where the one key light (fire, lamp, torch, moon) falls, small warm bokeh in the black; the figure is the bright thing in a dark frame.',
	day: 'DAY GROUND: the frame is built on WHITE — a high-key, paper-white ground: pale bright sky, white haze and mist, sunlit plaster and pale stone dissolving into bare white paper at the edges, the shadows few, crisp and cool-grey; the figure is the dark, inked thing in a bright frame. Never a black void, never a dim dusk wash.'
};

/** How the prompt names what is attached: the sheet first, then the frames this one is cut between. */
function attached(plates) {
	const sheet =
		'REFERENCE IMAGES. IMAGE 1 is the character sheet the scene names by panel, left to right: copy each named face exactly (hair, brows, eye shape, beard) and the dress the scene gives them, never the stance on the sheet.';
	if (!plates) return sheet;
	const which = plates === 1 ? 'IMAGE 2 is a finished frame of this same film sequence, a shot beside this one' : `IMAGES 2 to ${plates + 1} are finished frames of this same film sequence, the shots around this one`;
	return `${sheet} ${which}. This picture is cut between them, so match them exactly in painting style, line weight, brushwork, colour and light, in the snow, rock and sky, and in how each person is drawn and dressed there. Do NOT repeat their camera, crop or poses: this is a camera set-up of its own.`;
}

/** This checkout, and the main one when this is a worktree: a worktree's .git is a file that points home. */
function checkouts() {
	try {
		const home = fs.readFileSync(path.join(ROOT, '.git'), 'utf8').match(/^gitdir:\s*(.+?)\/\.git\/worktrees\//m);
		return home ? [ROOT, home[1]] : [ROOT];
	} catch {
		return [ROOT];
	}
}

function falKey() {
	if (process.env.FAL_KEY) return process.env.FAL_KEY;
	for (const dir of checkouts()) {
		for (const name of ['.env.local', '.env']) {
			const file = path.join(dir, name);
			if (!fs.existsSync(file)) continue;
			const line = fs.readFileSync(file, 'utf8').match(/^\s*FAL_KEY\s*=\s*(.+?)\s*$/m);
			if (line) return line[1].replace(/^(['"])(.*)\1$/, '$2');
		}
	}
	return '';
}

function flag(name, fallback) {
	const i = process.argv.indexOf(name);
	return i > 0 && i + 1 < process.argv.length ? process.argv[i + 1] : fallback;
}

function dataUri(file) {
	const ext = path.extname(file).slice(1).toLowerCase();
	return `data:image/${ext === 'jpg' ? 'jpeg' : ext};base64,${fs.readFileSync(file).toString('base64')}`;
}

/** The art of a finished still: its file under static, or the address it is served from. */
function plateOf(id, slots) {
	const local = path.join(ROOT, 'static/temp', `${id}.jpg`);
	if (fs.existsSync(local)) return local;
	const art = slots.get(id)?.tempImage ?? slots.get(id)?.src;
	if (!art) return null;
	if (/^https?:\/\//.test(art)) return art;
	const file = path.join(ROOT, 'static', art);
	return fs.existsSync(file) ? file : null;
}

async function paint(key, body) {
	const res = await fetch(`https://fal.run/${MODEL}`, {
		method: 'POST',
		headers: { Authorization: `Key ${key}`, 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
		signal: AbortSignal.timeout(300_000)
	});
	const text = await res.text();
	if (!res.ok) throw Object.assign(new Error(`fal ${MODEL} ${res.status}: ${text.slice(0, 400)}`), { status: res.status });
	const data = JSON.parse(text);
	const url = data.images?.[0]?.url ?? data.image?.url;
	if (!url) throw new Error(`fal returned no image: ${text.slice(0, 400)}`);
	return { url, seed: data.seed };
}

const FLAGS_WITH_VALUE = ['--size', '--seed', '--safety'];
const args = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !FLAGS_WITH_VALUE.includes(all[i - 1]));
const [manifestPath, ...only] = args;
if (!manifestPath) {
	console.error('usage: node scripts/generate-stills.mjs <manifest.json> [id…] [--dry] [--force] [--size 2048x1024] [--seed n] [--safety 1-5]');
	process.exit(1);
}
const dry = process.argv.includes('--dry');
const force = process.argv.includes('--force');
const [width, height] = flag('--size', '2048x1024').split('x').map(Number);
if (!(width > 0 && height > 0) || width % 16 || height % 16) {
	console.error('--size is WIDTHxHEIGHT, both multiples of 16');
	process.exit(1);
}
const seed = flag('--seed');
const safety = flag('--safety');

const key = dry ? '' : falKey();
if (!dry && !key) {
	console.error(`FAL_KEY missing: put FAL_KEY=… in ${path.join(checkouts().at(-1), '.env.local')} (git-ignored), or export it. Nothing was painted.`);
	process.exit(2);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const story = JSON.parse(fs.readFileSync(STORY, 'utf8'));
const slots = new Map(story.flatMap((ch) => ch.entries ?? []).flatMap((en) => (en.images ?? []).map((im) => [im.id, im])));
const stars = JSON.parse(fs.readFileSync(STARS, 'utf8'));
const starred = new Set((Array.isArray(stars) ? stars : (stars.stars ?? [])).map(String));

const painted = [];
const skipped = [];
let failed = 0;

for (const item of manifest) {
	if (only.length && !only.includes(item.id)) continue;
	const slot = slots.get(item.id);
	const scene = item.prompt ?? slot?.prompt;
	if (!slot) skipped.push(`${item.id}: no such slot`);
	else if (starred.has(item.id)) skipped.push(`${item.id}: STARRED, never painted over`);
	else if (!scene) skipped.push(`${item.id}: no prompt`);
	else if (!item.sheet?.length) skipped.push(`${item.id}: no sheet`);
	else if (!force && !dry && plateOf(item.id, slots)) skipped.push(`${item.id}: already has art (--force to retake)`);
	else {
		const plates = (item.plates ?? []).map((id) => plateOf(id, slots) ?? console.error(`${item.id}: plate ${id} has no art, left out`)).filter(Boolean);
		const sheet = execFileSync(process.execPath, [path.join(ROOT, 'scripts/small-refs.mjs'), '--hd', ...(item.bust ? ['--bust'] : []), item.id, ...item.sheet], { encoding: 'utf8' })
			.trim()
			.split('\n')
			.pop();
		const prompt = [OPEN, scene, attached(plates.length), TAIL, GROUND[item.time] ?? ''].filter(Boolean).join(' ');
		const image_urls = [dataUri(sheet), ...plates.map((p) => (/^https?:\/\//.test(p) ? p : dataUri(p)))];
		fs.rmSync(sheet);

		if (dry) {
			const kb = Math.round(image_urls.reduce((n, u) => n + u.length, 0) / 1024);
			console.log(`\n── ${item.id} · ${width}×${height} · sheet + ${plates.length} plate(s), ${kb} KB attached · prompt ${prompt.length} chars\n${prompt}`);
			continue;
		}
		try {
			const made = await paint(key, {
				prompt,
				image_urls,
				image_size: { width, height },
				output_format: 'jpeg',
				...(seed ? { seed: Number(seed) } : {}),
				...(safety ? { safety_tolerance: safety } : {})
			});
			const img = await fetch(made.url);
			if (!img.ok) throw new Error(`download ${img.status}`);
			fs.mkdirSync(ASSETS, { recursive: true });
			const out = path.join(ASSETS, `${item.id}.jpg`);
			fs.writeFileSync(out, Buffer.from(await img.arrayBuffer()));
			painted.push(item.id);
			console.log(`${item.id}: seed ${made.seed} → ${out}`);
		} catch (err) {
			failed++;
			console.error(`${item.id}: ${String(err.message ?? err)}`);
			// a refused key fails every still alike
			if (err.status === 401 || err.status === 403) break;
		}
	}
}

if (skipped.length) console.log(`skipped ${skipped.length}:\n  ${skipped.join('\n  ')}`);
if (painted.length) console.log(`painted ${painted.length}. Look at them, then: node scripts/install-temp-art.mjs ${manifestPath}`);
process.exit(failed ? 3 : 0);
