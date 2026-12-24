<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { dev } from '$app/environment';
	import { page } from '$app/state';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { hrefWithNsfw } from '$lib/nsfwUi.svelte';
	import { lastEpisodeLink, reading, type LastEpisodeLink } from '$lib/readingState.svelte';
	import { LINK_GROUPS, SITE_LINKS } from '$lib/siteLinks';
	import { prefersReducedMotion } from 'svelte/motion';

	let { data } = $props();

	let ko = $derived(reading.lang === 'ko');
	const t = (c: { en: string; ko: string }) => (ko ? c.ko : c.en);

	function href(path: string): string {
		const [base, q] = path.split('?');
		const resolved = (resolve as (p: string) => string)(base || '/');
		return hrefWithNsfw(q ? `${resolved}?${q}` : resolved, page.url);
	}
	const readHref = (ep: string) => href(`/read?ep=${encodeURIComponent(ep)}`);
	const n = (v: number) => v.toLocaleString(ko ? 'ko-KR' : 'en-US');

	let resume = $state<LastEpisodeLink | null>(null);
	let read = $derived.by(() => {
		if (resume)
			return {
				label: ko ? '이어 읽기' : 'Continue reading',
				ep: resume.label ? t(resume.label) : null,
				href: readHref(resume.ep)
			};
		if (data.first)
			return { label: ko ? '첫 화부터 읽기' : 'Begin the story', ep: t(data.first.label), href: readHref(data.first.ep) };
		return null;
	});

	/** One line under each door in the repository. Pages without one show their label alone. */
	const LEDES: Record<string, { en: string; ko: string }> = {
		'/read': { en: 'The chronicle, episode by episode.', ko: '연대기를 한 화씩.' },
		'/books': { en: 'Volumes on a shelf, by part.', ko: '부마다 꽂힌 권.' },
		'/stories': { en: 'Every story at a glance.', ko: '모든 이야기 한눈에.' },
		'/breaking': { en: 'The Great Han people.', ko: '대한사람.' },
		'/later': { en: 'The Later Three Kingdoms.', ko: '후삼국.' },
		'/wives': { en: 'Queens and the courts they ran.', ko: '왕후와 그들의 궁.' },
		'/timeline': { en: 'Six centuries in one line.', ko: '여섯 세기를 한 줄로.' },
		'/events': { en: 'Wars, pacts, and turning points.', ko: '전쟁, 맹약, 전환점.' },
		'/parallel': { en: 'Years stacked against lives.', ko: '세월과 목숨이 겹친다.' },
		'/comic': { en: 'The chronicle as panels.', ko: '만화로 보는 연대기.' },
		'/quotes': { en: 'Lines worth carving in stone.', ko: '돌에 새길 만한 말.' },
		'/tree': { en: 'Royal blood as a living diagram.', ko: '살아 있는 왕통도.' },
		'/wiki': { en: 'Every name, place, sword, bond.', ko: '이름, 땅, 칼, 인연.' },
		'/characters': { en: 'Who loves, hates, and serves whom.', ko: '누가 누구를 사랑하고 미워하나.' },
		'/map': { en: 'The peninsula as it changes.', ko: '바뀌는 반도.' },
		'/stage': { en: 'Walk the kingdoms in 3D.', ko: '3D로 걷는 왕국.' },
		'/momal': { en: 'Ask the chronicle anything.', ko: '연대기에게 무엇이든.' },
		'/about': { en: 'What this is, and why.', ko: '이 이야기에 대하여.' },
		'/guide': { en: 'How to read it.', ko: '읽는 법.' },
		'/research': { en: 'The sources under the myth.', ko: '신화 아래의 사료.' },
		'/images': { en: 'The chronicle as a gallery.', ko: '연대기를 그림으로.' },
		'/music': { en: 'Leitmotifs and the score.', ko: '주제 선율과 음악.' },
		'/scenes': { en: 'Scenes, cut by mood.', ko: '분위기별 장면.' },
		'/songs': { en: 'Original songs, with sheet music.', ko: '새로 지은 노래와 악보.' }
	};

	/** The nav calls both readers "Read"; here they sit side by side, so the shelf gets its own name. */
	const TITLES: Record<string, { en: string; ko: string }> = {
		'/books': { en: 'Library', ko: '서가' }
	};

	/** Every page of the universe, filed the way the ⋯ menu files them. Studio tools stay in dev. */
	const SHELVES = LINK_GROUPS.filter((g) => dev || g.id !== 'studio')
		.map((g) => ({ ...g, links: SITE_LINKS.filter((l) => l.group === g.id && l.href !== '/') }))
		.filter((g) => g.links.length);


	/* ------------------------------------------------ the gallery */

	let mounted = $state(false);
	let hovered = $state<string | null>(null);
	/** The piece in focus: the room brings it forward and the left column tells its story. */
	let focus = $state<string | null>(null);
	/** Which picture the sliding frame is showing. */
	let slide = $state(0);
	let doors = $state<HTMLDialogElement>();
	const HomeCanvas = $derived(mounted ? import('$lib/components/home/HomeCanvas.svelte') : null);

	type Card = {
		/** What kind of thing it is, over the title. */
		kicker: string;
		title: string;
		/** A second name (the Korean, a reign) under the title. */
		sub?: string;
		about: string;
		href: string;
		cta: string;
		avatar?: string | null;
	};

	/** The love story's poster first, then the stills: the pictures the frame slides through. */
	const slides = $derived.by(() => {
		const seen = new Set<string>();
		return [data.poster, ...data.romance].filter((s): s is NonNullable<typeof s> => !!s && !seen.has(s.src) && !!seen.add(s.src));
	});

	/** The volume holding the episode being read, else the first. */
	const active = $derived.by(() => {
		const ep = resume?.ep ?? data.first?.ep;
		return (ep && data.volumes.find((v) => v.eps.includes(ep))?.id) || (data.volumes[0]?.id ?? null);
	});

	/**
	 * The relic hall's pieces on the wall. `about` keeps apart what is real (excavated, recorded)
	 * from what the chronicle made, since readers will learn from it.
	 */
	const RELICS: Record<string, { en: string; ko: string; about: { en: string; ko: string } }> = {
		silla: {
			en: 'Gold crown of Cheonmachong',
			ko: '천마총 금관',
			about: {
				en: 'Real, excavated in 1973 from a Silla royal tomb in Gyeongju, about the 5th–6th century. Uprights shaped like trees and antlers, hung with jade comma-beads and gold spangles that shook as the wearer moved.',
				ko: '1973년 경주의 신라 왕릉에서 출토된 실물, 5–6세기경. 나무와 사슴뿔 모양의 세움장식에 곱은옥과 달개가 달려, 쓴 이가 움직이면 흔들렸다.'
			}
		},
		'incense-burner': {
			en: 'Gilt-bronze incense burner of Baekje',
			ko: '백제 금동대향로',
			about: {
				en: 'Real, found in 1993 at a temple site in Buyeo. A dragon holds up a lotus; on the lid rises a mountain world of hermits, beasts and five musicians, with a phoenix on the top.',
				ko: '1993년 부여의 절터에서 나온 실물. 용이 연꽃을 받쳐 들고, 뚜껑에는 신선과 짐승과 다섯 악사가 사는 산이 솟았으며, 꼭대기에 봉황이 섰다.'
			}
		},
		mirror: {
			en: 'Fine-lined bronze mirror',
			ko: '다뉴세문경 (잔무늬 거울)',
			about: {
				en: 'Real, from the Bronze Age, about the 4th century BC. More than thirteen thousand lines are cast into a disc a hand wide; how it was made is still argued over.',
				ko: '청동기 시대, 기원전 4세기경의 실물. 손바닥만 한 원판에 일만 삼천 줄이 넘는 선을 부어 새겼다. 어떻게 만들었는지 아직도 논쟁거리다.'
			}
		},
		'sun-crow': {
			en: 'Sun-crow openwork of Goguryeo',
			ko: '진파리 해뚫음무늬 금동장식',
			about: {
				en: 'Real, from a Goguryeo tomb at Jinpa-ri near Pyongyang. The three-legged crow stands in the sun’s disc, ringed with flame: the sun-bird Goguryeo painted on its tombs.',
				ko: '평양 근처 진파리 고구려 무덤에서 나온 실물. 불꽃에 둘러싸인 해 속에 세발까마귀가 섰다. 고구려가 무덤에 그린 해의 새다.'
			}
		},
		chiljido: {
			en: 'Seven-Branched Sword',
			ko: '백제 칠지도',
			about: {
				en: 'Real, kept at Isonokami Shrine in Japan. An iron blade with six branches, inlaid in gold with a text saying it was made in Baekje for the king of Wa. What the text means is still disputed.',
				ko: '일본 이소노카미 신궁에 전하는 실물. 가지가 여섯 달린 쇠칼에 금으로 글을 새겨, 백제에서 왜왕을 위해 만들었다고 적었다. 그 뜻은 지금도 논쟁 중이다.'
			}
		},
		saingeom: {
			en: 'Treasure Sword of Yushin',
			ko: '김유신의 보검',
			about: {
				en: 'Half record. The Samguk Sagi says Yushin took his treasure sword (寶劍) alone into the mountains in 612, and on the third night the light of two stars came down on it and the blade shook. No such sword survives; its form here, with Gaya’s twin fish in the ring and the Seven Stars in the steel, is the chronicle’s.',
				ko: '반은 기록. 삼국사기는 유신이 612년 보검을 들고 홀로 산에 들어가 빌자 사흘째 밤 두 별의 빛이 칼에 내려 칼이 흔들렸다고 적었다. 전하는 실물은 없다. 고리 안의 가야 쌍어와 칼몸의 북두칠성은 연대기의 것이다.'
			}
		},
		'gesomun-swords': {
			en: 'Crow Blade of Yeon Gesomun',
			ko: '연개소문의 까마귀 환도',
			about: {
				en: 'Half record. The Tang histories say Gesomun wore five blades on his body and none dared look up at him. This ring-pommel sword, with the three-legged crow in its ring, is the chronicle’s.',
				ko: '반은 기록. 당서는 연개소문이 몸에 칼 다섯 자루를 차서 아무도 감히 올려다보지 못했다고 적었다. 고리 안에 세발까마귀를 품은 이 환두대도는 연대기의 것이다.'
			}
		}
	};
	const SWORD_IDS = new Set(['chiljido', 'saingeom', 'gesomun-swords']);

	/** Where each group of the room leads: the shelves, the relics, the figures, and the glass labels. */
	const SECTIONS = $derived<Record<string, { title: string; lede: string; href: string }>>({
		'section:books': { title: ko ? '서가' : 'The library', lede: t(LEDES['/books']), href: href('/books') },
		'section:map': { title: ko ? '지도' : 'The atlas', lede: t(LEDES['/map']), href: href('/map') },
		'section:wiki': { title: ko ? '삼한 백과' : 'The wiki', lede: t(LEDES['/wiki']), href: href('/wiki') },
		'section:gallery': { title: ko ? '장면' : 'Scenes', lede: t(LEDES['/images']), href: href('/images') },
		'section:relics': { title: ko ? '유물관' : 'The relic hall', lede: ko ? '3D로 보는 왕관, 칼, 향로.' : 'Crowns, swords and censers in 3D.', href: href('/stage?site=crowns') },
		'section:figures': { title: ko ? '복식관' : 'The hall of dress', lede: ko ? '인물마다의 옷과 관.' : 'Every figure in their own dress.', href: href('/stage?site=attire') },
		'section:read': { title: read?.label ?? (ko ? '읽기' : 'Read'), lede: read?.ep ?? '', href: read?.href ?? href('/read') }
	});

	/** What each piece in the room is, and where its page is. */
	const cards = $derived.by(() => {
		const m = new Map<string, Card>();
		const reading = data.volumes.find((v) => v.id === active);
		if (read)
			m.set('book', {
				kicker: ko ? '읽는 중' : 'On the reading stand',
				title: reading ? t(reading.title) : read.label,
				sub: read.ep ?? undefined,
				about: ko
					? '지금 읽고 있는 권이 독서대에 펼쳐져 있다. 멈춘 데서 바로 이어진다.'
					: 'The volume you are reading, open on its stand. The button picks up where you stopped.',
				href: read.href,
				cta: read.label
			});
		for (const v of data.volumes) {
			const eps = ko ? `${n(v.eps.length)}화` : `${n(v.eps.length)} episodes`;
			const part = data.shelves[v.row];
			m.set(`vol:${v.id}`, {
				kicker: part ? `${part.part} · ${t(part.title)}` : ko ? '서가' : 'The library',
				title: t(v.title),
				sub: ko ? `${n(v.number)}권 · ${eps}` : `Volume ${v.number} · ${eps}`,
				about: ko ? '서가에서 이 권을 꺼내 차례를 펼친다.' : 'Take it down in the library and open its contents.',
				href: href(`/books?v=${encodeURIComponent(v.id)}`),
				cta: ko ? '이 권 펼치기' : 'Open this volume'
			});
		}
		data.shelves.forEach((s, i) => {
			const first = data.volumes.find((v) => v.row === i)?.eps[0];
			m.set(`part:${i}`, {
				kicker: ko ? '서가' : 'The library',
				title: `${s.part} · ${t(s.title)}`,
				about: ko ? `이 부의 ${n(data.volumes.filter((v) => v.row === i).length)}권이 이 칸에 꽂혀 있다.` : `This shelf holds the ${n(data.volumes.filter((v) => v.row === i).length)} volumes of this part.`,
				href: first ? readHref(first) : href('/books'),
				cta: ko ? '이 부의 첫 화부터' : 'Begin this part'
			});
		});
		m.set('wiki', {
			kicker: ko ? '백과' : 'The wiki',
			title: ko ? '삼한 백과' : 'Wiki of Samhan',
			sub: ko ? `${n(data.stats.wiki)}개 항목` : `${n(data.stats.wiki)} entries`,
			about: ko
				? '이야기의 모든 이름, 땅, 칼, 인연. 사서(삼국사기, 삼국유사)의 기록과 전설, 연대기의 창작을 항목마다 갈라 적는다.'
				: 'Every name, place, sword and bond in the story. Each entry keeps apart what the records say (Samguk Sagi, Samguk Yusa), what is legend, and what the chronicle made.',
			href: href('/wiki'),
			cta: ko ? '백과 펼치기' : 'Open the wiki'
		});
		m.set('map', {
			kicker: ko ? '지도' : 'The atlas',
			title: ko ? '해마다 바뀌는 국경' : 'Borders through the years',
			sub: ko ? `${n(data.stats.places)}곳` : `${n(data.stats.places)} places`,
			about: ko
				? '지도 페이지의 땅을 그대로 돋을새김한 족자. 황하 어귀에서 혼슈까지, 나라들의 국경이 해마다 움직인다.'
				: 'The map page’s own ground, raised as a relief on a hanging scroll: from the Yellow River’s mouth to Honshu, with the kingdoms’ borders moving year by year.',
			href: href('/map'),
			cta: ko ? '지도 열기' : 'Open the map'
		});
		const shown = slides[slide] ?? slides[0];
		if (shown)
			m.set('gallery', {
				kicker: ko ? '장면' : 'A scene',
				title: t(shown.title),
				about: ko
					? '연대기의 한 장면. 액자는 사랑 이야기들의 그림을 하나씩 넘긴다.'
					: 'A still from the chronicle. The frame turns, one by one, through the love stories.',
				href: readHref(shown.ep),
				cta: ko ? '이 화 읽기' : 'Read the episode'
			});
		for (const f of data.figures)
			m.set(`figure:${f.id}`, {
				kicker: ko ? '복식관' : 'The hall of dress',
				title: ko && f.korean ? f.korean : f.name,
				sub: [ko ? f.name : f.korean, f.title].filter(Boolean).join(' · ') || undefined,
				about: f.about,
				href: href(`/stage?site=attire&item=${f.id}`),
				cta: ko ? '복식관에서 보기' : 'See them in the hall of dress',
				avatar: f.avatar
			});
		for (const [id, r] of Object.entries(RELICS))
			m.set(`${SWORD_IDS.has(id) ? 'sword' : 'relic'}:${id}`, {
				kicker: SWORD_IDS.has(id) ? (ko ? '세 자루의 칼' : 'The three swords') : ko ? '유물' : 'A relic',
				title: ko ? r.ko : r.en,
				sub: ko ? r.en : r.ko,
				about: t(r.about),
				href: href(`/stage?site=crowns&item=${id}`),
				cta: ko ? '유물관에서 보기' : 'See it in the relic hall'
			});
		return m;
	});
	const card = $derived(focus ? cards.get(focus) : undefined);
	/** The caption over the room: the piece or group under the pointer. */
	const lit = $derived.by(() => {
		if (!hovered || hovered === focus) return undefined;
		const s = SECTIONS[hovered];
		if (s) return { title: s.title, lede: s.lede };
		const c = cards.get(hovered);
		return c ? { title: c.title, lede: c.kicker } : undefined;
	});

	/** A piece comes into focus; a group (or a glass label) goes to its page; the wall lets go. */
	function pick(id: string) {
		if (!id) {
			focus = null;
			return;
		}
		const s = SECTIONS[id];
		if (s) {
			void goto(s.href);
			return;
		}
		if (cards.has(id)) focus = focus === id ? null : id;
	}

	onMount(() => {
		mounted = true;
		/* Very old links put the reader's spot in the hash of `/`. */
		if (location.hash) {
			void goto(`${resolve('/read')}${location.search}${location.hash}`, { replaceState: true });
			return;
		}
		resume = lastEpisodeLink();
	});
</script>

<svelte:head>
	<title>Samhan: The Mythic History of the Three Kingdoms</title>
	<meta
		name="description"
		content={ko
			? '삼한왕검 — 신화에서 시작해 삼국의 끝까지, 한 세계로 지은 서사. 연대기, 위키, 지도, 장면, 음악.'
			: 'Samhan: The Mythic History of the Three Kingdoms — an epic from its founding myths to the fall of the Three Kingdoms. One universe: the chronicle, a wiki, maps, stills and music.'}
	/>
</svelte:head>

<svelte:window onkeydown={(e) => e.key === 'Escape' && focus && (focus = null)} />

<main class="home">
	{#if card}
		<section class="intro focus" aria-live="polite" aria-labelledby="focus-title">
			<SiteNavSpace />
			{#key focus}
				<div class="card">
					{#if card.avatar}<img class="avatar" src={card.avatar} alt="" width="72" height="72" />{/if}
					<p class="kicker">{card.kicker}</p>
					<h1 id="focus-title" class="f-title">{card.title}</h1>
					{#if card.sub}<p class="f-sub">{card.sub}</p>{/if}
					<p class="premise f-about">{card.about}</p>
					<div class="actions">
						<a class="primary" href={card.href}>
							<span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
							<span><span class="a-label">{card.cta}</span></span>
						</a>
						<button type="button" class="ghost" onclick={() => (focus = null)}>
							<span class="material-symbols-outlined" aria-hidden="true">arrow_back</span>
							{ko ? '돌아가기' : 'Back'}
						</button>
					</div>
				</div>
			{/key}
		</section>
	{:else}
	<section class="intro" aria-labelledby="home-title">
		<SiteNavSpace />
		<img class="seal" src="/samhan_logo.png" alt="" width="160" height="160" />
		<h1 id="home-title">
			<span class="title-en">Samhan</span>
			<span class="title-ko" lang="ko">삼한왕검</span>
		</h1>
		<p class="subtitle">{ko ? '삼국의 신화적 역사' : 'The Mythic History of the Three Kingdoms'}</p>
		<p class="premise">
			{ko
				? '하늘에서 내려온 신의 아들에서 시작해, 고구려·백제·신라가 한 왕을 두고 칼을 겨루기까지.'
				: 'It begins with a son of heaven coming down to the mountain, and ends with three kingdoms fighting over who will be king of them all.'}
		</p>

		<div class="actions">
			{#if read}
				<a class="primary" href={read.href}>
					<span class="material-symbols-outlined" aria-hidden="true">auto_stories</span>
					<span>
						<span class="a-label">{read.label}</span>
						{#if read.ep}<span class="a-ep">{read.ep}</span>{/if}
					</span>
				</a>
			{/if}
			<a class="ghost" href={href('/intro')}>
				<span class="material-symbols-outlined" aria-hidden="true">play_circle</span>
				{ko ? '프롤로그' : 'Prologue'}
			</a>
			<button type="button" class="ghost" onclick={() => doors?.showModal()}>
				<span class="material-symbols-outlined" aria-hidden="true">explore</span>
				{ko ? '세계 둘러보기' : 'Explore the world'}
			</button>
		</div>

		<dl class="stats">
			<div><dt>{ko ? '시대' : 'Span'}</dt><dd>{data.stats.range}</dd></div>
			<div><dt>{ko ? '화' : 'Episodes'}</dt><dd>{n(data.stats.episodes)}</dd></div>
			<div><dt>{ko ? '인물' : 'Characters'}</dt><dd>{n(data.stats.people)}</dd></div>
			<div><dt>{ko ? '장면' : 'Stills'}</dt><dd>{n(data.stats.stills)}</dd></div>
		</dl>
	</section>
	{/if}

	<section class="room" aria-label={ko ? '전시실' : 'The gallery'}>
		{#if HomeCanvas}
			{#await HomeCanvas then { default: Canvas3D }}
				<Canvas3D
					volumes={data.volumes}
					shelves={data.shelves}
					{slides}
					{active}
					{hovered}
					{focus}
					{ko}
					still={prefersReducedMotion.current}
					onhover={(id) => (hovered = id)}
					onpick={pick}
					onslide={(i) => (slide = i)}
				/>
			{/await}
		{/if}
		<p class="caption" class:on={!!lit} aria-live="polite">
			{#if lit}
				<span class="c-title">{lit.title}</span>
				{#if lit.lede}<span class="c-lede">{lit.lede}</span>{/if}
			{:else if !focus}
				<span class="c-hint c-wide">{ko ? '전시물을 눌러 가까이 보기' : 'Click anything to look closer'}</span>
				<span class="c-hint c-narrow">{ko ? '밀어서 둘러보기 · 눌러서 가까이' : 'Swipe to look · tap to look closer'}</span>
			{/if}
		</p>
		<!-- The room's doors, for keyboards and screen readers. -->
		<ul class="sr-only">
			{#each Object.entries(SECTIONS) as [id, s] (id)}
				<li><a href={s.href}>{s.title}</a></li>
			{/each}
			{#each [...cards] as [id, c] (id)}
				<li><a href={c.href}>{c.title}</a></li>
			{/each}
		</ul>
	</section>
</main>

<dialog
	class="doors-sheet"
	bind:this={doors}
	onclick={(e) => {
		if (e.target === doors) doors?.close();
	}}
>
	<header>
		<h2>{ko ? '이 세계의 모든 문' : 'Every door into the world'}</h2>
		<button type="button" class="close" onclick={() => doors?.close()} aria-label={ko ? '닫기' : 'Close'}>
			<span class="material-symbols-outlined" aria-hidden="true">close</span>
		</button>
	</header>
	<div class="shelves">
		{#each SHELVES as g (g.id)}
			<div class="shelf-group">
				<h3>{ko ? g.ko : g.en}</h3>
				<ul class="doors">
					{#each g.links as l (l.href + l.icon)}
						<li>
							<a href={href(l.href)}>
								<span class="material-symbols-outlined" aria-hidden="true">{l.icon}</span>
								<span class="door-title">{TITLES[l.href] ? t(TITLES[l.href]) : ko ? l.ko : l.label}</span>
								{#if LEDES[l.href]}<span class="door-lede">{t(LEDES[l.href])}</span>{/if}
							</a>
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</div>
</dialog>

<style lang="scss">
	/* One screen: the words on one side, the room on the other. Nothing scrolls. */
	.home {
		position: relative;
		height: calc(100svh - var(--tabbar-space, 0px));
		display: grid;
		grid-template-columns: minmax(20rem, 30rem) 1fr;
		overflow: hidden;

		@media (max-width: 860px) {
			grid-template-columns: 1fr;
			grid-template-rows: auto 1fr;
		}
	}

	.intro {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 0.55rem;
		padding: 1.5rem 0 2rem clamp(1.25rem, 5vw, 4.5rem);

		@media (max-width: 860px) {
			align-items: center;
			text-align: center;
			gap: 0.4rem;
			padding: 3.4rem 1.25rem 0;
		}
	}

	.seal {
		width: 3rem;
		height: auto;
		filter: var(--logo-filter);
		opacity: 0.9;

		@media (max-width: 860px) {
			display: none;
		}
	}

	.kicker {
		margin: 0.4rem 0 0;
		font-size: 0.68rem;
		font-weight: 500;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--fg-faint);

		@media (max-width: 860px) {
			display: none;
		}
	}

	h1 {
		margin: 0;
		display: flex;
		flex-direction: column;
		line-height: 1;
		font-family: var(--serif);
		font-weight: 600;

		@media (max-width: 860px) {
			align-items: center;
		}
	}

	.title-en {
		font-size: clamp(2.6rem, 5.4vw, 4.6rem);
		letter-spacing: -0.03em;
		color: var(--fg-strong);
	}

	.subtitle {
		margin: 0;
		font-family: var(--serif);
		font-size: clamp(1.05rem, 1.7vw, 1.4rem);
		font-style: italic;
		color: var(--fg-dim);
	}

	.title-ko {
		margin-top: 0.45rem;
		font-size: clamp(1rem, 1.6vw, 1.3rem);
		letter-spacing: 0.4em;
		color: var(--fg-faint);
	}

	/* A piece in focus: its story takes the title's place. */
	.intro.focus {
		padding-right: 1.5rem;
	}

	.card {
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
		animation: card-in 0.45s var(--ease-out, ease) both;

		@media (max-width: 860px) {
			align-items: center;
			gap: 0.35rem;
		}
	}

	@keyframes card-in {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}

	.avatar {
		width: 4rem;
		height: 4rem;
		border-radius: 999px;
		object-fit: cover;
		box-shadow: 0 0 0 1px var(--hairline);

		@media (max-width: 860px) {
			width: 2.6rem;
			height: 2.6rem;
		}
	}

	.focus .kicker {
		display: block;
	}

	.f-title {
		font-size: clamp(1.8rem, 3.2vw, 2.8rem);
		line-height: 1.08;
		letter-spacing: -0.02em;
		color: var(--fg-strong);

		@media (max-width: 860px) {
			font-size: 1.4rem;
		}
	}

	.f-sub {
		margin: 0;
		font-size: 0.86rem;
		color: var(--fg-faint);
	}

	.focus .f-about {
		display: block;
		max-width: 27rem;

		@media (max-width: 860px) {
			font-size: 0.84rem;
			line-height: 1.45;
			display: -webkit-box;
			-webkit-line-clamp: 3;
			line-clamp: 3;
			-webkit-box-orient: vertical;
			overflow: hidden;
		}
	}

	.premise {
		margin: 0.5rem 0 0;
		max-width: 26rem;
		font-family: var(--serif);
		font-size: 1.02rem;
		line-height: 1.55;
		color: var(--fg-dim);

		@media (max-width: 860px) {
			font-size: 0.92rem;
		}

		/* A phone gives the room the screen: the premise is in the title and the doors. */
		@media (max-width: 520px) {
			display: none;
		}
	}

	.actions {
		margin-top: 0.9rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;

		@media (max-width: 860px) {
			justify-content: center;
			margin-top: 0.5rem;
		}

		@media (max-width: 520px) {
			flex-wrap: nowrap;
			gap: 0.35rem;

			.primary,
			.ghost {
				padding: 0.5rem 0.7rem;
				font-size: 0.78rem;
				gap: 0.35rem;
				white-space: nowrap;
			}

			.ghost .material-symbols-outlined,
			.a-ep {
				display: none;
			}
		}
	}

	.primary,
	.ghost {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		border-radius: var(--radius-control);
		text-decoration: none;
		font: inherit;
		font-weight: 600;
		font-size: 0.86rem;
		cursor: pointer;
		transition:
			transform 0.15s var(--ease),
			border-color 0.15s var(--ease),
			background 0.15s var(--ease);

		&:hover {
			transform: translateY(-1px);
		}
	}

	.primary {
		padding: 0.62rem 1.05rem;
		background: var(--highlight);
		color: var(--on-highlight);
		text-align: left;

		& > span:last-child {
			display: flex;
			flex-direction: column;
			line-height: 1.2;
		}
	}

	.a-ep {
		font-size: 0.72rem;
		font-weight: 500;
		opacity: 0.7;
	}

	.ghost {
		padding: 0.6rem 0.9rem;
		border: 1px solid var(--hairline);
		background: transparent;
		color: var(--fg);

		&:hover {
			border-color: var(--fg-faint);
		}
	}

	.stats {
		margin: 1.4rem 0 0;
		display: flex;
		gap: 1.6rem;

		& div {
			display: flex;
			flex-direction: column-reverse;
		}

		& dt {
			font-size: 0.62rem;
			letter-spacing: 0.14em;
			text-transform: uppercase;
			color: var(--fg-faint);
		}

		& dd {
			margin: 0;
			font-family: var(--serif);
			font-size: 1.1rem;
			font-variant-numeric: tabular-nums;
			color: var(--fg-strong);
		}

		@media (max-width: 860px) {
			display: none;
		}
	}

	/* The room fills the rest of the screen; its canvas is transparent over the page. */
	.room {
		position: relative;
		min-height: 0;
	}

	.caption {
		position: absolute;
		left: 50%;
		bottom: clamp(1rem, 4vh, 2.4rem);
		transform: translateX(-50%);
		margin: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.15rem;
		max-width: min(90%, 30rem);
		text-align: center;
		pointer-events: none;

		.c-title {
			font-family: var(--serif);
			font-size: 1.15rem;
			color: var(--fg-strong);
		}

		.c-lede {
			font-size: 0.78rem;
			color: var(--fg-dim);
		}

		.c-hint {
			font-size: 0.7rem;
			letter-spacing: 0.16em;
			text-transform: uppercase;
			color: var(--fg-faint);
		}

		.c-narrow {
			display: none;
		}

		/* Touch screens slide the desk and tap twice, so the hint says so. */
		@media (hover: none) {
			.c-wide {
				display: none;
			}

			.c-narrow {
				display: inline;
			}
		}

		@media (max-width: 860px) {
			top: 0.4rem;
			bottom: auto;

			.c-hint {
				letter-spacing: 0.08em;
				white-space: nowrap;
			}
		}
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	/* Every door: a sheet over the room. */
	.doors-sheet {
		width: min(58rem, calc(100vw - 1.5rem));
		max-width: none;
		max-height: calc(100dvh - 3rem);
		padding: 1.4rem 1.6rem 1.8rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-panel, 10px);
		background: var(--bg-raised, var(--bg));
		color: var(--fg);
		box-shadow: var(--shadow-float);

		&[open] {
			animation: pop 0.3s var(--ease-out, ease);
		}

		&::backdrop {
			background: rgb(0 0 0 / 0.45);
			backdrop-filter: blur(6px);
		}

		header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin-bottom: 1.2rem;
		}

		h2 {
			margin: 0;
			font-family: var(--serif);
			font-weight: 600;
			font-size: 1.5rem;
			color: var(--fg-strong);
		}

		.close {
			display: grid;
			place-items: center;
			width: 2rem;
			height: 2rem;
			padding: 0;
			border: 0;
			border-radius: 999px;
			background: none;
			color: var(--fg-dim);
			cursor: pointer;
		}
	}

	@keyframes pop {
		from {
			opacity: 0;
			transform: translateY(10px) scale(0.985);
		}
	}

	.shelves {
		display: grid;
		gap: 1.6rem;
	}

	.shelf-group h3 {
		margin: 0 0 0.6rem;
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-faint);
	}

	.doors {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
		gap: 0.5rem;

		& a {
			display: grid;
			grid-template-columns: auto 1fr;
			grid-template-rows: auto auto;
			column-gap: 0.65rem;
			align-items: center;
			height: 100%;
			padding: 0.7rem 0.8rem;
			border-radius: var(--radius-control);
			border: 1px solid var(--hairline);
			color: inherit;
			text-decoration: none;
			transition: border-color 0.15s var(--ease);

			&:hover {
				border-color: var(--fg-faint);
			}
		}

		& .material-symbols-outlined {
			grid-row: 1 / 3;
			font-size: 1.3rem;
			color: var(--fg-dim);
		}
	}

	.door-title {
		font-size: 0.88rem;
		font-weight: 600;
		color: var(--fg-strong);
	}

	.door-lede {
		font-size: 0.75rem;
		line-height: 1.35;
		color: var(--fg-faint);
	}
</style>
