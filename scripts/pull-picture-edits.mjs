#!/usr/bin/env node
/**
 * Bring the picture edits made on the live site (kept in the Vercel Blob store, see
 * `src/lib/server/pictureEditsBlob.ts`) into `src/lib/data/picture-edits.json`, so the repo, agents
 * and later sessions see them. Reads the public `GET /api/pictures` of the live site: no key needed.
 *
 *   node scripts/pull-picture-edits.mjs [https://www.kingforall.com]
 */
import fs from 'node:fs';
import path from 'node:path';

const site = (process.argv[2] || 'https://www.kingforall.com').replace(/\/$/, '');
const file = path.resolve('src/lib/data/picture-edits.json');
const res = await fetch(`${site}/api/pictures`, { headers: { accept: 'application/json' } });
if (!res.ok) throw new Error(`${site}/api/pictures answered ${res.status}`);
const { store } = await res.json();
if (!store || typeof store.edits !== 'object') throw new Error('No edits in the answer');
const before = JSON.parse(fs.readFileSync(file, 'utf8'));
const keys = new Set([...Object.keys(before.edits ?? {}), ...Object.keys(store.edits)]);
let changed = 0;
for (const k of keys) if (JSON.stringify(before.edits?.[k]) !== JSON.stringify(store.edits[k])) changed++;
fs.writeFileSync(file, JSON.stringify(store, null, '\t') + '\n');
console.log(`${changed} picture${changed === 1 ? '' : 's'} changed; ${Object.keys(store.edits).length} with edits.`);
