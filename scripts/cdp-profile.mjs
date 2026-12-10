/**
 * Load a page in headless Chrome on the real GPU (Metal through ANGLE) and measure it over the DevTools
 * protocol. The Browser pane has no WebGL, and SwiftShader runs out of memory on the big scenes.
 *
 *   node scripts/cdp-profile.mjs <url> [options]
 *     --wait <span>      wait for this window.__perf span (default stage:build; "none" to not wait)
 *     --max <ms>         give up waiting after this long (default 90000)
 *     --settle <ms>      then wait this long (default 2000)
 *     --ready            print when frames run smooth after stage:build (build, settleAfterBuild, worstFrame)
 *     --frames <s>       print frame-interval stats over this many seconds
 *     --prof <file>      CPU profile from navigation to the end; --prof-late <file> only the steady frames
 *     --gl               count shader programs linked (window.__gl.links) and time spent on link status
 *     --eval <js>        print the value of an expression at the end
 *
 * Read a profile with scripts/cpuprofile-top.mjs. Each run uses a fresh Chrome profile, so the
 * browser's own shader cache is cold; the system's Metal cache is not, after a first run.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const args = process.argv.slice(2); const url = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const port = 9300 + Math.floor(Math.random() * 500);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cdp-profile-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu', '--window-size=1400,900', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws; for (let i = 0; i < 50; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const p = l.find((x) => x.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(200); }
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pend = new Map(); const logs = [];
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.args.map((a) => a.value ?? a.description).join(' ')); if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description ?? '').slice(0, 300)); });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
await send('Runtime.enable'); await send('Page.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const F=window.__frames=[];const f=t=>{F.push(t);requestAnimationFrame(f)};requestAnimationFrame(f)})()` });
if (args.includes('--gl')) await send('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const S=window.__gl={links:0,uniq:new Set(),compile:0,linkMs:0,srcs:new Map()};for(const P of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype]){const sh=P.shaderSource,ln=P.linkProgram,att=P.attachShader,gp=P.getProgramParameter;P.shaderSource=function(s,src){s.__src=src;S.compile++;return sh.call(this,s,src)};P.attachShader=function(p,s){(p.__sh??=[]).push(s);return att.call(this,p,s)};P.getProgramParameter=function(p,n){const t=performance.now();const v=gp.call(this,p,n);S.linkMs+=performance.now()-t;return v};const gsp=P.getShaderParameter,gil=P.getProgramInfoLog;P.getShaderParameter=function(s,n){const t=performance.now();const v=gsp.call(this,s,n);S.linkMs+=performance.now()-t;return v};P.linkProgram=function(p){S.links++;const k=(p.__sh||[]).map(s=>s.__src).join('\\n#####\\n');S.uniq.add(k);S.srcs.set(k,(S.srcs.get(k)||0)+1);return ln.call(this,p)};}})()` });
const prof = opt('--prof'); 
if (prof) { await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 250 }); await send('Profiler.start'); }
const t0 = Date.now();
await send('Page.navigate', { url });
const wait = opt('--wait', 'stage:build'); const maxWait = +opt('--max', 90000);
let spans = [];
while (Date.now() - t0 < maxWait) { await sleep(500); spans = (await ev(`(window.__perf?.spans??[]).map(s=>({name:s.name,ms:s.ms,detail:s.detail}))`)) ?? []; if (wait === 'none' || spans.some((s) => s.name === wait)) break; }
await sleep(+opt('--settle', 2000));
if (args.includes('--ready')) console.log('READY', JSON.stringify(await ev(`new Promise(r=>{const go=()=>{const b=(window.__perf?.spans??[]).find(s=>s.name==='stage:build');const F=window.__frames;if(!b)return setTimeout(go,200);const end=b.at+b.ms;const after=F.filter(t=>t>end);let run=0,start=null,big=0;for(let i=1;i<after.length;i++){const d=after[i]-after[i-1];big=Math.max(big,d);if(d<120){run++;if(run===1)start=after[i-1];if(run>=15)return r({build:b.ms,settleAfterBuild:Math.round(start-end),worstFrame:Math.round(big),total:Math.round(start)})}else run=0}setTimeout(go,300)};go()})`)));
if (opt('--eval')) console.log('EVAL', JSON.stringify(await ev(opt('--eval'))));
const late = opt('--prof-late'); if (late) { await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 250 }); await send('Profiler.start'); }
const fr = +opt('--frames', 0);
if (fr) console.log('FRAMES', JSON.stringify(await ev(`new Promise(r=>{const t=[];const s=performance.now();const f=n=>{t.push(n);if(n-s<${fr * 1000})requestAnimationFrame(f);else{const d=t.slice(1).map((x,i)=>x-t[i]).sort((a,b)=>a-b);r({n:d.length,med:d[d.length>>1],p95:d[Math.floor(d.length*.95)],max:d[d.length-1]})}};requestAnimationFrame(f)})`)));
if (prof || late) { const { result } = await send('Profiler.stop'); fs.writeFileSync(prof || late, JSON.stringify(result.profile)); }
console.log('SPANS', JSON.stringify(spans));
console.log('LOGS', logs.filter((l) => /EXC|error|explore|Error/i.test(l)).slice(0, 10).join('\n'));
ws.close(); chrome.kill(); await sleep(500); try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
process.exit(0);
