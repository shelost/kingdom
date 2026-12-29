import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { check } from './check.ts';
import { listFiles, pack, problems, unpack } from './pack.ts';
import { WORLDS_DIR, openWorld, worldDir } from './world.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ovid-'));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

const worlds = fs.readdirSync(WORLDS_DIR, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);

describe.each(worlds)('%s', (id) => {
	const dir = worldDir(id);

	it('is sound', () => {
		expect(check(dir).errors).toEqual([]);
	});

	it('comes back from an export byte for byte', () => {
		const out = path.join(tmp, id);
		unpack(JSON.parse(JSON.stringify(pack(dir))), out);
		expect(listFiles(out)).toEqual(listFiles(dir));
		const changed = listFiles(dir).filter((f) => fs.readFileSync(path.join(dir, f), 'utf8') !== fs.readFileSync(path.join(out, f), 'utf8'));
		expect(changed).toEqual([]);
	});

	it('never shows a reader the notes', () => {
		const w = openWorld(dir);
		expect(JSON.stringify([w.get('wiki/entries'), w.get('wiki/config'), w.get('map/places')])).not.toContain('"_notes"');
	});
});

describe('an import', () => {
	const sound = () => pack(worldDir('seedling'));

	it('stays inside its folder', () => {
		for (const bad of ['../x.json', 'wiki/../../x.json', '/etc/x.json', 'wiki/run.js', 'wiki\\x.json', '.git/config.json'])
			expect(problems({ ...sound(), files: { [bad]: {} } }), bad).not.toEqual([]);
		expect(problems({ ...sound(), world: { id: '../up' } })).not.toEqual([]);
		expect(problems(sound())).toEqual([]);
	});

	it('never replaces a world that is there', () => {
		expect(() => unpack(sound(), worldDir('king-for-all'))).toThrow(/already there/);
	});
});

describe('the engine', () => {
	it('opens a tiny world with the same code', () => {
		const run = `
			import { createServer } from 'vite';
			const s = await createServer({ server: { middlewareMode: true, hmr: false, watch: null, ws: false }, appType: 'custom', logLevel: 'silent' });
			const { PEOPLE, byId } = await s.ssrLoadModule('/src/lib/people.ts');
			const { kindOf } = await s.ssrLoadModule('/src/lib/wiki.ts');
			console.log(JSON.stringify({ people: PEOPLE.map((p) => p.id), kinds: ['wren', 'nation-harbor', 'the-count', 'tower'].map((id) => kindOf(byId.get(id))), king: byId.has('yushin') }));
			process.exit(0);`;
		const out = execFileSync(process.execPath, ['--input-type=module', '-e', run], { cwd: path.dirname(WORLDS_DIR), env: { ...process.env, OVID_WORLD: 'seedling', VITEST: '' }, encoding: 'utf8' });
		expect(JSON.parse(out.trim().split('\n').at(-1)!)).toEqual({ people: ['wren', 'tobin'], kinds: ['character', 'nation', 'concept', 'place'], king: false });
	}, 60_000);
});
