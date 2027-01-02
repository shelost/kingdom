/**
 * This world's guide: her name, her picture, what she says first, and what readers may ask her.
 *
 * Everything the page and the corner panel show of her comes from here, and nothing else in
 * them names her or King for All. How she speaks and what she must get right is in
 * `server/askVoice.ts`; what she may read is in `server/askSources.ts`. Another world brings
 * its own copy of these three files.
 */
import type { GuideLayer } from '$lib/guideTypes';

export type Said = { en: string; ko: string };

export const GUIDE = {
	/** Her page's address: `/bari`. */
	slug: 'bari',
	/** Addresses and storage the guide used under an earlier name: old links and saved chats still open. */
	formerly: ['momal'],
	name: { en: 'Bari', ko: '바리' },
	world: { en: 'King for All', ko: '삼한왕검' },
	about: {
		en: 'Ask Bari, the messenger between the realms, about anyone, anywhere and anything in King for All.',
		ko: '세계와 세계 사이를 오가는 바리에게 삼한왕검의 인물과 장소, 기록과 이야기를 물어보세요.'
	},
	/** Her first words, over the picture. */
	greeting: { en: 'Where shall I take you?', ko: '어디로 건네 드릴까요?' },
	ask: { en: 'Ask Bari', ko: '바리에게 묻기' },
	caution: { en: 'Bari is an AI and can be wrong.', ko: '바리는 AI라서 틀릴 수 있어요.' },
	/** Her face, for the corner button: a portrait, how far to zoom in, and where the face is. */
	face: { src: '/ch_bari.png', zoom: '340%', at: '56.5% 17%' },
	/** The one picture on her page: a wide painting, the part of it to keep in view, and where its lantern hangs (0 to 1). */
	picture: { src: '/r2c/bari-poles-the-soul-boat-03.jpg', at: '90% 62%', lamp: { x: 0.836, y: 0.565 } },
	/** Three questions to start with. Each leans on a different shelf: a note, the wiki, the story against the record. */
	starters: [
		{ en: 'Why do the common people wear white?', ko: '평민들은 왜 흰옷을 입나요?' },
		{ en: 'How are Yushin and Bidam related?', ko: '유신과 비담은 몇 촌인가요?' },
		{ en: 'What really happened at Yellow Mountain?', ko: '황산벌에서 실제로 무슨 일이 있었나요?' }
	],
	/** Asked when the reader comes from a page of the site. */
	aboutPage: (title: string): Said => ({ en: `What should I know about ${title}?`, ko: `${title}, 무엇을 알아 두면 좋을까요?` })
} as const satisfies {
	starters: readonly Said[];
	[key: string]: unknown;
};

/** The two layers every answer keeps apart, as the cards label them. */
export const GUIDE_LAYERS: Record<GuideLayer, Said & { icon: string }> = {
	record: { en: 'The record', ko: '기록', icon: 'history_edu' },
	chronicle: { en: 'This story', ko: '이 이야기', icon: 'auto_stories' },
	both: { en: 'Both', ko: '기록과 이야기', icon: 'join' }
};
