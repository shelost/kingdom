/** Top functions by self and total time in a .cpuprofile: node scripts/cpuprofile-top.mjs <file> [selfN] [totalN] */
import fs from 'fs';
const p = JSON.parse(fs.readFileSync(process.argv[2]));
const byId = new Map(p.nodes.map(n => [n.id, n]));
const self = new Map(); const dt = p.timeDeltas; 
const cnt = new Map(); p.samples.forEach((s,i)=>cnt.set(s,(cnt.get(s)||0)+(dt[i]||0)));
const parent = new Map(); for (const n of p.nodes) for (const c of n.children||[]) parent.set(c, n.id);
const key = n => `${n.callFrame.functionName||'(anon)'} ${n.callFrame.url.split('/').slice(-2).join('/')}:${n.callFrame.lineNumber+1}`;
const tot = new Map();
for (const [id, t] of cnt) { const n = byId.get(id); self.set(key(n),(self.get(key(n))||0)+t);
  const seen = new Set(); let c = id; while (c) { const k = key(byId.get(c)); if(!seen.has(k)){seen.add(k); tot.set(k,(tot.get(k)||0)+t);} c = parent.get(c);} }
const f = (m, n) => [...m].sort((a,b)=>b[1]-a[1]).filter(([k])=>!/^\(|node:/.test(k)).slice(0,n).map(([k,v])=>`${(v/1000).toFixed(0).padStart(6)} ms ${k}`).join('\n');
console.log('SELF\n'+f(self, +process.argv[3]||40)); console.log('TOTAL\n'+f(tot, +process.argv[4]||60));
