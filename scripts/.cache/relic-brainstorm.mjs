import { byId, PEOPLE } from '../../src/lib/people.ts';
import { SWORDS } from '../../src/lib/swords.ts';
import { RELICS } from '../../src/lib/relics.ts';
import fs from 'node:fs';

const ids = [
  'sadaham','momal','ulbul','haemosu','jumong','hodong','suro','muryuk','seohyun','bihyung','yongsu',
  'onjo','hek','heaven-earth','hallakgungi','kangrim','hyukgose','dangun','jinheung','gunchogo','geunchogo','gwanggaeto'
];

// resolve hek / hallak
const all = [...byId.keys()].filter(id =>
  /sadaham|momal|ulbul|haemosu|jumong|hodong|suro|muryuk|seohyun|bihyung|yongsu|onjo|hek|heaven|hallak|kangrim|hyuk|dangun|jinheung|gunchogo|geunchogo|gwanggaeto|princes|biryu|soji|heoj|heo|yuhwa|drum|bell|bow/i.test(id)
);
console.log('related ids sample:', all.filter(id => !id.includes('-')).slice(0,80).join(', '));

const focus = ['sadaham','momal','ulbul','haemosu','jumong','hodong','suro','muryuk','seohyun','bihyung','yongsu','onjo','hyukgose','dangun','jinheung','gwanggaeto','kangrim','hallakgungi','hek','heaven-earth-king','daebyeol','sobyeol','ibiga','heo','heohwangok','alyoung','alji'];
for (const id of focus) {
  const p = byId.get(id);
  if (!p) { console.log('\nMISSING', id); continue; }
  console.log('\n==', id, p.name, p.korean, '|', p.title || '', '| entity', p.entity || 'person');
  console.log('  tagline:', (p.tagline||'').slice(0,140));
  console.log('  object:', p.object?.slice?.(0,120) || p.objectImage || '');
  console.log('  swordImage:', p.swordImage || '');
  console.log('  owners on swords:', SWORDS.filter(s => (s.owners||[]).includes(id)).map(s => s.id+':'+s.name).join('; ') || '—');
  console.log('  avatar:', p.avatar);
  if (p.summary) console.log('  summary:', JSON.stringify(p.summary));
  // events that mention objects
  for (const e of (p.events||[]).slice(0,6)) console.log('  event', e.year, e.label?.slice?.(0,100));
}

console.log('\n=== ALL SWORDS ===');
for (const s of SWORDS) console.log(s.id, s.name, s.korean, (s.owners||[]).join(','));

console.log('\n=== ALL RELICS ===');
for (const r of RELICS) console.log(r.id, r.name, r.korean);
