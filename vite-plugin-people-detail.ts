/**
 * The profile prose loads only where a profile opens.
 *
 * `src/lib/people.ts` is one file to author, and most of its weight is prose a
 * reader sees only on an open profile: the life-arc blurb, nature, voice, the
 * defining quote, key events, first and last lines. For the browser this plugin
 * lifts those fields out of the profile literals into `virtual:people/detail`,
 * which `$lib/peopleDetail` attaches back onto the same objects when loaded
 * (see `$lib/peopleDetailState.svelte`). The server keeps the file whole, so
 * every page renders in full; the client loads the prose before hydrating any
 * page whose URL names a profile.
 *
 * Only pure literal values move (strings, numbers, arrays and objects of them),
 * so what comes back is exactly what was written. The split runs in dev too,
 * so a reader that forgets to wait for the prose shows up while writing it.
 */
import fs from 'node:fs';
import path from 'node:path';
import MagicString from 'magic-string';
import ts from 'typescript';
import type { Plugin } from 'vite';

const PEOPLE = path.resolve('src/lib/people.ts');
const DETAIL_ID = 'virtual:people/detail';
const DETAIL_VIRTUAL = '\0people-detail';

/** The literal arrays in people.ts whose entries are profiles. */
const ARRAYS = new Set(['PEOPLE', 'TRIBES', 'CONCEPTS', 'GROUPS', 'CLANS', 'NATIONS']);

/** Fields read only on an open profile (WikiDetail, PersonLayer, chat, quotes, life charts). */
export const DETAIL_FIELDS = new Set([
	'arc',
	'arcKo',
	'nature',
	'natureKo',
	'voice',
	'lifeArc',
	'quote',
	'events',
	'firstLine',
	'lastLine',
	'character',
	'turns',
	'object',
	'ideologyNote'
]);

export type PeopleDetail = Record<string, Record<string, unknown>>;

const NOT_LITERAL = Symbol('not literal');

/** The value of a pure literal, or NOT_LITERAL when it names anything. */
function literalValue(node: ts.Expression): unknown {
	if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node))
		return literalValue(node.expression);
	if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
	if (ts.isNumericLiteral(node)) return Number(node.text);
	if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
	if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
	if (node.kind === ts.SyntaxKind.NullKeyword) return null;
	if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) {
		const v = literalValue(node.operand);
		return typeof v === 'number' ? -v : NOT_LITERAL;
	}
	if (ts.isArrayLiteralExpression(node)) {
		const out: unknown[] = [];
		for (const el of node.elements) {
			const v = literalValue(el);
			if (v === NOT_LITERAL) return NOT_LITERAL;
			out.push(v);
		}
		return out;
	}
	if (ts.isObjectLiteralExpression(node)) {
		const out: Record<string, unknown> = {};
		for (const prop of node.properties) {
			if (!ts.isPropertyAssignment(prop)) return NOT_LITERAL;
			const key = propName(prop.name);
			if (key == null) return NOT_LITERAL;
			const v = literalValue(prop.initializer);
			if (v === NOT_LITERAL) return NOT_LITERAL;
			out[key] = v;
		}
		return out;
	}
	return NOT_LITERAL;
}

function propName(name: ts.PropertyName): string | null {
	if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text;
	return null;
}

/**
 * Lift the detail fields out of people.ts. Returns the source without them and
 * the lifted values by profile id. A profile whose id repeats keeps its prose.
 */
export function splitPeopleDetail(code: string): { code: string; map: ReturnType<MagicString['generateMap']>; detail: PeopleDetail } {
	const sf = ts.createSourceFile(PEOPLE, code, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS);
	const out = new MagicString(code);
	const detail: PeopleDetail = {};
	const seen = new Map<string, number>();
	const pending: { id: string; cuts: [number, number][]; fields: Record<string, unknown> }[] = [];

	for (const stmt of sf.statements) {
		if (!ts.isVariableStatement(stmt)) continue;
		for (const decl of stmt.declarationList.declarations) {
			if (!ts.isIdentifier(decl.name) || !ARRAYS.has(decl.name.text) || !decl.initializer) continue;
			let init: ts.Expression = decl.initializer;
			while (ts.isAsExpression(init) || ts.isSatisfiesExpression(init) || ts.isParenthesizedExpression(init))
				init = init.expression;
			if (!ts.isArrayLiteralExpression(init)) continue;
			for (const el of init.elements) {
				if (!ts.isObjectLiteralExpression(el)) continue;
				const idProp = el.properties.find(
					(p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && propName(p.name) === 'id'
				);
				const id = idProp && ts.isStringLiteral(idProp.initializer) ? idProp.initializer.text : null;
				if (!id) continue;
				seen.set(id, (seen.get(id) ?? 0) + 1);
				const fields: Record<string, unknown> = {};
				const cuts: [number, number][] = [];
				for (const prop of el.properties) {
					if (!ts.isPropertyAssignment(prop)) continue;
					const key = propName(prop.name);
					if (!key || !DETAIL_FIELDS.has(key)) continue;
					const value = literalValue(prop.initializer);
					if (value === NOT_LITERAL) continue;
					let end = prop.end;
					while (end < code.length && /\s/.test(code[end])) end++;
					if (code[end] === ',') end++;
					cuts.push([prop.getStart(sf), end]);
					fields[key] = value;
				}
				if (cuts.length) pending.push({ id, cuts, fields });
			}
		}
	}

	for (const { id, cuts, fields } of pending) {
		if (seen.get(id)! > 1) continue;
		for (const [a, b] of cuts) out.remove(a, b);
		detail[id] = fields;
	}

	return { code: out.toString(), map: out.generateMap({ hires: 'boundary', source: PEOPLE }), detail };
}

export function peopleDetail(): Plugin {
	let cache: { mtime: number; detail: PeopleDetail } | null = null;
	const detailFromDisk = (): PeopleDetail => {
		const mtime = fs.statSync(PEOPLE).mtimeMs;
		if (!cache || cache.mtime !== mtime) {
			cache = { mtime, detail: splitPeopleDetail(fs.readFileSync(PEOPLE, 'utf8')).detail };
		}
		return cache.detail;
	};
	const onClient = (env: { config: { consumer: string } } | undefined, ssr?: boolean) =>
		env ? env.config.consumer === 'client' : !ssr;

	return {
		name: 'people-detail',
		enforce: 'pre',
		resolveId(source) {
			if (source === DETAIL_ID) return DETAIL_VIRTUAL;
		},
		load(id, options) {
			if (id !== DETAIL_VIRTUAL) return;
			// The server's people.ts is whole: nothing to attach.
			if (!onClient(this.environment, options?.ssr)) return 'export default {};';
			return `export default ${JSON.stringify(detailFromDisk())};`;
		},
		transform(code, id, options) {
			if (path.normalize(id.split('?')[0]) !== PEOPLE) return;
			if (!onClient(this.environment, options?.ssr)) return;
			const split = splitPeopleDetail(code);
			return { code: split.code, map: split.map };
		},
		handleHotUpdate({ file, server, modules }) {
			if (path.normalize(file) !== PEOPLE) return;
			cache = null;
			const mod = server.moduleGraph.getModuleById(DETAIL_VIRTUAL);
			if (!mod) return;
			server.moduleGraph.invalidateModule(mod);
			return [...modules, mod];
		}
	};
}
