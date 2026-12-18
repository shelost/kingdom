// node sheet.mjs <dir under out> <outfile> [cols] : a contact sheet of every jpg in the folder
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const S = new URL('.', import.meta.url).pathname; const [dir, out, cols = '6', filter = ''] = process.argv.slice(2);
const files = fs.readdirSync(S + 'out/' + dir).filter((f) => f.endsWith('.jpg') && f.includes(filter)).sort();
const html = `<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;font:11px sans-serif;color:#fff">${files.map((f) => `<div><img src="file://${S}out/${dir}/${f}" style="width:100%;display:block"><div style="padding:1px 3px">${f.replace('.jpg', '')}</div></div>`).join('')}</body>`;
fs.writeFileSync(S + 'sheet.html', html);
const rows = Math.ceil(files.length / +cols), w = 1800, h = Math.ceil(rows * (w / +cols) * (9 / 16) + rows * 20) + 10;
execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--user-data-dir=${S}prof-sheet`, `--window-size=${w},${h}`, '--hide-scrollbars', `--screenshot=${S}${out}`, `file://${S}sheet.html`], { stdio: 'ignore' });
console.log(files.length, 'files', w + 'x' + h);
