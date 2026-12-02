import { byId } from '../../src/lib/people.ts';
for (const id of ['sosuno','suro','jumong','geumwa','hyukgose','alji','onjo','biryu','heo','jesang','yuri-dora','yuridora']) {
  const p = byId.get(id);
  if (!p) { console.log(id, 'MISSING'); continue; }
  console.log([id, p.name, p.kingdom, p.godTier||'-', p.born??'?', (p.tagline||'').slice(0,70)].join('\t'));
}
