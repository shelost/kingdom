import { chapters } from '../../src/lib/story.ts';
console.log('chapters', chapters.length);
for (const ch of chapters) {
  console.log('CH', ch.id, ch.title, 'eps', (ch.episodes||[]).length);
  for (const ep of ch.episodes ?? []) {
    const e = ep.entry ?? ep;
    console.log('  ', e.title, e.year);
  }
}
