import { byId } from '../../src/lib/people.ts';
const ids = ['sunduk','chunchu','gumil','euija','gyebek','gesomun','bidam'];
for (const id of ids) {
  const p = byId.get(id);
  const keys = Object.keys(p).filter(k => /sum|card|hook|label|word|blurb|short|essence|tag|epithet|title/i.test(k));
  console.log('\n'+id, p.name);
  for (const k of keys) console.log(' ', k+':', JSON.stringify(p[k]).slice(0,120));
}
