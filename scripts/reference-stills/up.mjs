import fs from 'node:fs'; import path from 'node:path'; import { execFile } from 'node:child_process';
const S = new URL('.', import.meta.url).pathname, ROOT = process.cwd(); // run from the repo root, where .env.local is
const files = []; const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith('.jpg')) files.push(p); } };
walk(S + 'out/stage'); walk(S + 'out/objects');
const done = fs.existsSync(S + 'uploaded.json') ? JSON.parse(fs.readFileSync(S + 'uploaded.json', 'utf8')) : {};
const todo = files.filter((f) => !done['refs/' + path.relative(S + 'out', f)]); let i = 0, fail = 0;
const one = (f) => new Promise((res) => { const key = 'refs/' + path.relative(S + 'out', f); execFile('node', ['scripts/r2.mjs', 'put', key, f], { cwd: ROOT }, (e, out) => { const url = (out || '').trim().split('\n').pop(); if (e || !/^https:/.test(url)) fail++; else done[key] = url; res(); }); });
await Promise.all(Array.from({ length: 8 }, async () => { while (i < todo.length) { await one(todo[i++]); if (i % 100 === 0) fs.writeFileSync(S + 'uploaded.json', JSON.stringify(done)); } }));
fs.writeFileSync(S + 'uploaded.json', JSON.stringify(done)); console.log(files.length, 'files', Object.keys(done).length, 'uploaded', fail, 'failed');
