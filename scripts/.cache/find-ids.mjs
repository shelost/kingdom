import { byId } from '../../src/lib/people.ts';
for (const [id,p] of byId) {
  if (/momal|ulbul|seo(h|hy)|bihyung|hallak|heaven|gardener|prince|alyoung|geunchogo|gunchogo/i.test(id) || /Momal|Ulbul|Seoh|Bihyung|Hallak|Heaven|Gardener|Alyoung|Geunchogo|Gunchogo/i.test(p.name||'')) {
    console.log(id, '|', p.name, '|', (p.object||'').slice(0,100), '|', p.objectImage||'', '|', p.avatar);
  }
}
