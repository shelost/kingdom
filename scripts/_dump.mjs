import { createServer } from 'vite'; import fs from 'node:fs';
const root=process.argv[2], out=process.argv[3];
process.chdir(root);
const s=await createServer({root,server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',logLevel:'error'});
const P=await s.ssrLoadModule('/src/lib/people.ts');
const W=await s.ssrLoadModule('/src/lib/wiki.ts');
const J=v=>JSON.parse(JSON.stringify(v));
fs.writeFileSync(out,JSON.stringify({profiles:J(P.PROFILES),people:P.PEOPLE.map(p=>p.id),lists:Object.fromEntries(['PEOPLE','TRIBES','CONCEPTS','GROUPS','CLANS','NATIONS'].map(k=>[k,P[k]?.map(p=>[p.id,p.entity??''])])),byId:[...P.byId.entries()].filter(([k,v])=>k!==v.id).map(([k,v])=>[k,v.id])}));
await s.close();process.exit(0)
