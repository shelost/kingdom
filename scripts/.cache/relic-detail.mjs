import { byId } from '../../src/lib/people.ts';
const ids = ['jesang','seohyeon','yongsu','sara','heavenearthking','gyeonggeunchogo','kangrim','hyukgose','dangun','suro','heohwangok','onjo','jumong','haemosu','hodong','sadaham','muryuk','alyoung','fiveprinces'];
// find ulbul
for (const [id,p] of byId) {
  if (/ulbul|을불|merchant|패랭/i.test(id+p.name+p.korean+(p.aliases||[]).join(''))) console.log('ULBUL?', id, p.name, p.korean);
}
for (const id of ids) {
  const p = byId.get(id);
  if (!p) continue;
  console.log('\n##', id, p.name, p.korean);
  console.log('epithet:', p.epithet);
  console.log('tagline:', p.tagline);
  console.log('object:', p.object);
  console.log('objectImage:', p.objectImage);
  console.log('nature:', (p.nature||'').slice(0,200));
  console.log('arc:', (p.arc||'').slice(0,350));
  console.log('quote:', p.quote);
  if (p.summary) console.log('summary:', p.summary);
}
