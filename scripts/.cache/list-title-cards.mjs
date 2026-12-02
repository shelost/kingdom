import * as S from '../../src/lib/story.ts';
import { hasTitleCard, titleLogo } from '../../src/lib/titleLogos.ts';

const story = S.story ?? S.STORY ?? S.chapters ?? S.default;
console.log('story keys', Object.keys(S).filter(k => !k.startsWith('_')).slice(0,40));
console.log('story type', Array.isArray(story) ? 'array len '+story.length : typeof story);

const chapters = Array.isArray(story) ? story : (story?.chapters ?? story?.parts ?? []);
const withCard = [];
const allTitles = [];
for (const ch of chapters) {
  const eps = ch.episodes ?? ch.entries ?? [];
  for (const ep of eps) {
    const entry = ep.entry ?? ep;
    const t = entry.title;
    allTitles.push(t);
    if (hasTitleCard(t)) {
      const m = titleLogo(t);
      withCard.push({ chapter: ch.title ?? ch.name, title: t, year: entry.year, en: m.en, ko: m.ko || '' });
    }
  }
}
console.log('WITH TITLE CARD (' + withCard.length + ')');
for (const r of withCard) {
  console.log([r.chapter, r.title, r.year ?? '', r.en, r.ko || '(no ko)'].join('\t'));
}

const paintKeys = [
  'Sadaham','Momal','Ulbul','Haemosu','Jumong','Onjo','Bihyung','Bihyungnang','Kim Yongsu','Suro','Muryuk','Seohyun',
  'King Jinheung','King Geunchogo','King Gwanggaeto','Heaven–Earth King','Three Princes','Gardener','Grim Reaper',
  'Hallakgungi','Kangrim','Park Hyukgosé','Dangun','Hodong'
];
const titles = new Set(allTitles);
console.log('\nOrphan PAINT keys:');
for (const k of paintKeys) if (!titles.has(k)) console.log(' ', JSON.stringify(k));
console.log('\nClose title spellings:');
for (const t of allTitles) {
  if (/jinheung|jinhung|geunchogo|gunchogo|gwanggaeto|gwanggeto|yongsu|hyuk|heaven|grim|momal|reaper|hek|park/i.test(t)) {
    console.log(' ', JSON.stringify(t), 'hasCard?', hasTitleCard(t));
  }
}
