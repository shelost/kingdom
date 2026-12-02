import { existsSync } from 'node:fs';
import { RELICS } from '../../src/lib/relics.ts';
import { join } from 'node:path';
let bad = 0;
for (const r of RELICS) {
  const p = join('static', (r.avatar || '').replace(/^\//,''));
  const ok = existsSync(p);
  if (!ok) { console.log('MISSING', r.id, r.avatar); bad++; }
  else console.log('ok', r.id, '→', r.avatar);
}
process.exit(bad ? 1 : 0);
