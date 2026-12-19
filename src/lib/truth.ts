/**
 * Fact or fiction, mythical or historical: the two questions a reader asks of any thing on the
 * Culture shelf (canon, Heewon, 2026-12-07; see docs/brain/world/culture-shelf.md).
 *
 * - **Fact** — the thing is in the record (Samguk Sagi, Samguk Yusa, the Chinese and Japanese
 *   histories, the bonpuri) or dug out of the ground.
 * - **Fiction** — the chronicle made it, or made it someone's.
 * - **Mythical** — it belongs to the gods, the realms, the founders' wonders.
 * - **Historical** — it belongs to the human world of kings and wars.
 *
 * So Haemosu's crow cap is Fact › Mythical (recorded, as myth); Yushin's sword is Fact › Mythical
 * (the record says starlight came down into it); Gyebek's sword is Fiction › Historical (the sword
 * is King Muryeong's, really excavated; that it was Gyebek's is ours).
 */
import type { Person } from '$lib/people';
import { cultureShelfOf, shelfKind } from '$lib/wiki';

export type Truth = { fact: boolean; myth: boolean };

const FH: Truth = { fact: true, myth: false };
const FM: Truth = { fact: true, myth: true };
const XH: Truth = { fact: false, myth: false };
const XM: Truth = { fact: false, myth: true };

/** By id: every named piece, and the concepts the shelf rule would get wrong. */
const TRUTH_OF_ID: Record<string, Truth> = {
	// the scheme is ours; the seven words in it are real
	'seven-parts': XH,
	// named blades
	'sword-fish': XH,
	'sword-chunchu': XH,
	'sword-bupmin': XH, // the three-ring form is real (Gyeongju tombs); that it was Bupmin's is ours
	'sword-gesomun': FH, // 身佩五刀: the five swords are record; whose they were is ours
	'sword-bidam': XH,
	'sword-gyebek': XH, // the sword is King Muryeong's; that it was Gyebek's is ours
	'sword-xuerengui': XH,
	'sword-qibiheli': XH,
	'sword-ashinasheer': XH,
	'sword-zhangsunwuji': XH,
	'sword-lishiji-staff': XH,
	'sword-pangxiaotai': XH,
	'sword-sudingfang': XH,
	'sword-lishiji': XH,
	'sword-liurengui': XH,
	'sword-kangrim': XM,
	'sword-haewonmek': XM,
	// relics
	'relic-sadaham-feather-cap': XH,
	'relic-momal-fire': XH,
	'relic-ulbul-paeraengi': XH,
	'relic-seohyun-blue-headband': XH,
	'relic-muryuk-cone-helm': XH,
	'relic-jumong-bow': FM,
	'relic-dangun-paljuryeong': FM,
	'relic-yearning-stone': FM,
	'relic-haemosu-dragon-sword': FM,
	'relic-haemosu-crow-cap': FM,
	'relic-haemosu-five-dragon-chariot': FM,
	'relic-chunji-iron-band': FM,
	'relic-kangrim-red-string': XM,
	'relic-kangrim-crimson-warrant': FM,
	'relic-yushin-treasure-sword': FM,
	'relic-chiljido': FH,
	'relic-hyukgose-golden-ruler': FM,
	'relic-jinpyung-jade-belt': FM,
	'relic-jumong-jade-whip': FM,
	'relic-heo-pasa-pagoda': FM,
	'relic-chunbono': FH,
	'relic-dokkaebi-gamtu': FM,
	'relic-jumong-broken-sword': FM,
	saja: FM,
	// dress the chronicle made
	'clothing-hwarang-headband': XH,
	'clothing-wing-helmet': XH,
	'clothing-gilt-hood': XH,
	// concepts
	kingforall: XM,
	godking: XM,
	miruk: FM,
	'gap': XM,
	'gap-heaven-earth': XM,
	'gap-over-under': XM,
	'gap-birth-death': XM,
	'gap-human-spirit': XM,
	'gap-human-nature': XM,
	threepairs: XH,
	baekjehinge: XH,
	threegreatsins: XH,
	northsouth: XH,
	'alliance-iron': XH,
	'alliance-love': XH,
	'alliance-blood': XH
};

/** Where a thing stands, or nothing when the shelf does not say. */
export function truthOf(p: Person): Truth | undefined {
	const have = TRUTH_OF_ID[p.id];
	if (have) return have;
	if (shelfKind(p) !== 'culture') return undefined;
	if (p.id.startsWith('phrase-') || p.id.startsWith('slogan-')) return XH;
	const shelf = cultureShelfOf(p);
	if (shelf === 'myth') return FM;
	if (p.kingdom === 'underworld') return XM;
	// what is left on the shelf is the Samhan's and its neighbours' own ways and things, from the record and the ground
	if (shelf === 'figure' || shelf === 'slogan') return undefined;
	return FH;
}

/** "Fact › Mythical", "허구 › 역사" … with the colours of the two halves. */
export function truthTag(
	p: Person,
	lang: 'en' | 'ko' = 'en'
): { label: string; fact: boolean; myth: boolean } | undefined {
	const t = truthOf(p);
	if (!t) return undefined;
	const a = lang === 'ko' ? (t.fact ? '사실' : '허구') : t.fact ? 'Fact' : 'Fiction';
	const b = lang === 'ko' ? (t.myth ? '신화' : '역사') : t.myth ? 'Mythical' : 'Historical';
	return { label: `${a} › ${b}`, ...t };
}
