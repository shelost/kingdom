<script lang="ts">
	/**
	 * The three kingdoms side by side, like a select screen: Silla yellow, Baekje red, Goguryeo blue,
	 * three full-height columns with no gap. Each shows its flag behind, founder, crown, animals,
	 * relics and a few concept pictures. Hovering (or focusing) a column widens it.
	 * Facts are marked: RECORD (Samguk Sagi, Samguk Yusa, finds), LEGEND, or ours.
	 */
	import { resolve } from '$app/paths';
	import { reading } from '$lib/readingState.svelte';
	import { byId } from '$lib/people';
	import { CONCEPT_ART, conceptSrc } from '$lib/concept';

	const ko = $derived(reading.lang === 'ko');

	type Text = { en: string; ko: string };
	type Animal = { name: Text; hanja: string; icon: string; img?: string; note: Text };
	type Thing = { name: Text; note: Text; mark: 'Record' | 'Legend' };
	type Kingdom = {
		id: 'silla' | 'baekje' | 'goguryeo';
		nation: string;
		hangul: string;
		hanja: string;
		color: string;
		deep: string;
		ink: string;
		flag: string;
		founder: { id: string; name: Text; img: string; note: Text };
		crown: { img: string; note: Text };
		capitals: Text;
		animals: Animal[];
		relics: Thing[];
		symbol: Text;
		art: string[];
	};

	const KINGDOMS: Kingdom[] = [
		{
			id: 'silla',
			nation: 'nation-silla',
			hangul: '신라',
			hanja: '新羅',
			color: '#e9b824',
			deep: '#8a5a06',
			ink: '#2a1a02',
			flag: '/flag_silla.svg',
			founder: {
				id: 'hyukgose',
				name: { en: 'Hyukgosé', ko: '혁거세' },
				img: '/ch_hyukgose.png',
				note: { en: 'Hatched from an egg a white horse left for the six chiefs, 57 BC', ko: '흰 말이 여섯 촌장 앞에 두고 간 알에서 나다, 기원전 57년' }
			},
			crown: {
				img: '/crown_silla.png',
				note: { en: 'Gold crown with tree and antler uprights and jade commas', ko: '나뭇가지와 사슴뿔 세움장식, 곡옥을 단 금관' }
			},
			capitals: { en: 'Surabol', ko: '서라벌' },
			animals: [
				{
					name: { en: 'Chunma, the heaven horse', ko: '천마' },
					hanja: '天馬',
					icon: 'bedroom_baby',
					img: '/obj_chunma.png',
					note: { en: 'Painted on a birch-bark saddle flap in the Chunmachong tomb', ko: '천마총 자작나무 껍질 말다래에 그려진 말' }
				},
				{
					name: { en: 'The rooster', ko: '닭' },
					hanja: '鷄',
					icon: 'egg',
					note: { en: 'Gyerim, the rooster forest where Kim Alji was found in a gold box', ko: '김알지가 금궤에서 나온 닭 우는 숲, 계림' }
				}
			],
			relics: [
				{ name: { en: 'The gold crowns', ko: '금관' }, note: { en: 'From the royal mounds of Gyungju', ko: '경주 왕릉에서 나온 금관들' }, mark: 'Record' },
				{ name: { en: 'Chumsungdae', ko: '첨성대' }, note: { en: 'The star tower, built under Queen Sunduk', ko: '선덕여왕 때 세운 별 보는 탑' }, mark: 'Record' },
				{ name: { en: 'Hwangnyongsa pagoda', ko: '황룡사 구층탑' }, note: { en: 'Nine storeys, one for each neighbour to be bowed, 645', ko: '아홉 이웃을 굴복시키라는 구층탑, 645년' }, mark: 'Record' }
			],
			symbol: { en: 'The moon on the banners; love, the hwarang and the bone ranks', ko: '깃발의 달, 사랑과 화랑과 골품' },
			art: ['sunduk-golden-hour-02', 'yushin-sword-stars-01', 'bidam-forest-duel-02']
		},
		{
			id: 'baekje',
			nation: 'nation-baekje',
			hangul: '백제',
			hanja: '百濟',
			color: '#c8303a',
			deep: '#5e0d14',
			ink: '#fff6ef',
			flag: '/flag_baekje.svg',
			founder: {
				id: 'onjo',
				name: { en: 'Onjo', ko: '온조' },
				img: '/ch_onjo.png',
				note: { en: "Jumong's son, who went south and founded Wirye, 18 BC", ko: '남으로 내려와 위례에 나라를 연 주몽의 아들, 기원전 18년' }
			},
			crown: {
				img: '/crown_baekje.jpeg',
				note: { en: "Flame-shaped gold crown ornaments from King Muryeong's tomb", ko: '무령왕릉에서 나온 불꽃 모양 금제 관식' }
			},
			capitals: { en: 'Wirye · Ungjin · Sabi', ko: '위례 · 웅진 · 사비' },
			animals: [
				{
					name: { en: 'Sillok, the divine deer', ko: '신록' },
					hanja: '神鹿',
					icon: 'cruelty_free',
					note: { en: 'Kings hunted for it; the Samguk Sagi records each catch as an omen', ko: '왕들이 사냥하던 신령한 사슴, 잡으면 사기에 길조로 적혔다' }
				},
				{
					name: { en: 'The phoenix', ko: '봉황' },
					hanja: '鳳凰',
					icon: 'flutter_dash',
					note: { en: 'Crowns the gilt-bronze incense burner, wings up', ko: '금동대향로 꼭대기에서 날개를 편 새' }
				},
				{
					name: { en: 'The dragon', ko: '용' },
					hanja: '龍',
					icon: 'waves',
					img: '/ch_white_dragon.png',
					note: { en: "Holds the burner up from below, and keeps the Baekje sea", ko: '향로를 아래서 떠받치고 백제의 바다를 지키는 용' }
				}
			],
			relics: [
				{ name: { en: 'Gilt-bronze incense burner', ko: '금동대향로' }, note: { en: 'Dragon below, phoenix above, found at Buyeo in 1993', ko: '아래는 용, 위는 봉황. 1993년 부여에서 나옴' }, mark: 'Record' },
				{ name: { en: 'The seven-branched sword', ko: '칠지도' }, note: { en: 'Sent to the Wa, still kept at Isonokami', ko: '왜에 보낸 칼, 지금도 이소노카미에 있다' }, mark: 'Record' },
				{ name: { en: "King Muryeong's tomb", ko: '무령왕릉' }, note: { en: 'The one royal tomb found unrobbed, 1971', ko: '도굴되지 않고 발견된 단 하나의 왕릉, 1971년' }, mark: 'Record' }
			],
			symbol: { en: 'Refinement and the sea; the teacher of the East', ko: '세련됨과 바다, 동쪽의 스승' },
			art: ['hwangsan-field-b-02', 'nakhwaam-burning-cliff-01', 'euija-sabi-hall-01']
		},
		{
			id: 'goguryeo',
			nation: 'nation-goguryeo',
			hangul: '고구려',
			hanja: '高句麗',
			color: '#1f4ea6',
			deep: '#08193f',
			ink: '#f1f5ff',
			flag: '/flag_goguryeo.svg',
			founder: {
				id: 'jumong',
				name: { en: 'Jumong', ko: '주몽' },
				img: '/ch_jumong.png',
				note: { en: "Yuhwa's egg-born son of the sun, the archer, 37 BC", ko: '유화의 알에서 난 해의 아들, 활 잘 쏘는 이, 기원전 37년' }
			},
			crown: {
				img: '/ref_crown_goguryeo.png',
				note: { en: 'Gilt-bronze crown in flame openwork; the feathered jougwan for riders', ko: '불꽃 무늬 금동관, 말 탄 이들은 깃꽂은 조우관' }
			},
			capitals: { en: 'Jolbon · Gungnae · Pyongyang', ko: '졸본 · 국내 · 평양' },
			animals: [
				{
					name: { en: 'Samjogo, the three-legged crow', ko: '삼족오' },
					hanja: '三足烏',
					icon: 'sunny',
					img: '/obj_samjogo.png',
					note: { en: 'Sits in the sun disc on the tomb murals', ko: '고분 벽화 해 속에 앉은 세 발 까마귀' }
				},
				{
					name: { en: 'The tiger', ko: '호랑이' },
					hanja: '虎',
					icon: 'pets',
					note: { en: 'The white tiger of the west on the Gangsuh tomb wall; the hunt at Muyongchong', ko: '강서대묘의 백호, 무용총 사냥 그림의 범' }
				}
			],
			relics: [
				{ name: { en: 'The Gwanggaeto stele', ko: '광개토대왕릉비' }, note: { en: 'Six metres of his conquests, 414', ko: '정복을 새긴 여섯 길 비석, 414년' }, mark: 'Record' },
				{ name: { en: 'The Four Guardians', ko: '사신도' }, note: { en: 'Dragon, tiger, bird and tortoise on the Gangsuh tomb walls', ko: '강서대묘 벽의 청룡·백호·주작·현무' }, mark: 'Record' },
				{ name: { en: 'The armoured cavalry', ko: '개마무사' }, note: { en: 'Horse and rider both in lamellar, painted at Anak', ko: '말과 사람이 모두 비늘갑옷을 입은 기병, 안악 벽화' }, mark: 'Record' }
			],
			symbol: { en: 'The sun and the bow; five animal tribes and the wall that stalled two empires', ko: '해와 활, 다섯 짐승 부족과 두 제국을 막은 성벽' },
			art: ['jumong-bow-dark-01', 'sun-crow-eyes-01', 'gesomun-five-swords-01']
		}
	];

	const nationOf = (id: string) => byId.get(id) as unknown as {
		title?: string;
		tagline?: string;
		born?: number;
		died?: number;
		character?: { traits?: string[]; temper?: string; said?: string };
	} | undefined;
	const art = (id: string) => CONCEPT_ART.find((a) => a.id === id);
	const yr = (y?: number) => (y == null ? '' : y < 0 ? (ko ? `기원전 ${-y}` : `${-y} BC`) : `${y}`);
	const t = (x: Text) => (ko ? x.ko : x.en);

	let hot = $state<string | null>(null);
</script>

<svelte:head>
	<title>{ko ? '세 나라' : 'Kingdoms'}</title>
</svelte:head>

<main class="kingdoms" class:has-hot={hot}>
	{#each KINGDOMS as k (k.id)}
		{@const n = nationOf(k.nation)}
		<section
			class="col"
			class:hot={hot === k.id}
			style:--c={k.color}
			style:--deep={k.deep}
			style:--ink={k.ink}
			onpointerenter={() => (hot = k.id)}
			onpointerleave={() => (hot = null)}
			onfocusin={() => (hot = k.id)}
			onfocusout={() => (hot = null)}
			aria-labelledby={`k-${k.id}`}
		>
			<img class="flag" src={k.flag} alt="" aria-hidden="true" />
			<img class="founder-bg" src={k.founder.img} alt="" aria-hidden="true" />

			<div class="inner">
				<header>
					<p class="years">{yr(n?.born)} – {yr(n?.died)}</p>
					<h2 id={`k-${k.id}`}>
						<span class="hangul">{k.hangul}</span>
						<span class="latin">{ko ? k.hanja : (byId.get(k.nation)?.name ?? k.id)}</span>
					</h2>
					<p class="title">{n?.title}</p>
					{#if n?.tagline && !ko}<p class="tag">{n.tagline.split('—')[1]?.trim() ?? n.tagline}</p>{/if}
				</header>

				<div class="duo">
					<a class="card founder" href={`${resolve('/wiki')}?id=${k.founder.id}`}>
						<img src={k.founder.img} alt={t(k.founder.name)} loading="lazy" />
						<span class="lbl">{ko ? '시조' : 'Founder'}</span>
						<b>{t(k.founder.name)}</b>
						<small>{t(k.founder.note)} <em>{ko ? '전설' : 'Legend'}</em></small>
					</a>
					<div class="card crown">
						<img src={k.crown.img} alt={ko ? '왕관' : 'Crown'} loading="lazy" />
						<span class="lbl">{ko ? '왕관' : 'Crown'}</span>
						<small>{t(k.crown.note)} <em>{ko ? '유물' : 'Record'}</em></small>
					</div>
				</div>

				<div class="block">
					<h3><span class="material-symbols-outlined" aria-hidden="true">pets</span>{ko ? '나라의 짐승' : 'National animals'}</h3>
					<ul class="animals">
						{#each k.animals as a (a.hanja)}
							<li>
								<span class="badge">
									{#if a.img}<img src={a.img} alt="" loading="lazy" />{:else}<span class="material-symbols-outlined" aria-hidden="true">{a.icon}</span>{/if}
								</span>
								<span class="txt"><b>{t(a.name)} <i>{a.hanja}</i></b><small>{t(a.note)}</small></span>
							</li>
						{/each}
					</ul>
				</div>

				<div class="block">
					<h3><span class="material-symbols-outlined" aria-hidden="true">diamond</span>{ko ? '보물' : 'Relics'}</h3>
					<ul class="relics">
						{#each k.relics as r (r.name.en)}
							<li><b>{t(r.name)}</b> <small>{t(r.note)}</small></li>
						{/each}
					</ul>
				</div>

				<dl class="facts">
					<div><dt><span class="material-symbols-outlined" aria-hidden="true">location_city</span>{ko ? '도읍' : 'Capitals'}</dt><dd>{t(k.capitals)}</dd></div>
					<div><dt><span class="material-symbols-outlined" aria-hidden="true">flag</span>{ko ? '상징' : 'Symbol'}</dt><dd>{t(k.symbol)}</dd></div>
				</dl>

				{#if n?.character?.traits?.length}
					<ul class="traits">
						{#each n.character.traits as tr (tr)}<li>{tr}</li>{/each}
					</ul>
				{/if}

				<ul class="art">
					{#each k.art as id (id)}
						{@const a = art(id)}
						{#if a && conceptSrc(a)}
							<li><img src={conceptSrc(a)} alt={a.title} loading="lazy" /></li>
						{/if}
					{/each}
				</ul>

				{#if n?.character?.said && !ko}<blockquote>“{n.character.said}”</blockquote>{/if}

				<a class="go" href={`${resolve('/wiki')}?id=${k.nation}`}>
					{ko ? '위키에서 보기' : 'Choose'} <span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
				</a>
			</div>
		</section>
	{/each}
</main>

<style>
	.kingdoms {
		position: fixed;
		inset: 0;
		display: flex;
		margin: 0;
		padding: 0;
		overflow: hidden;
		background: #000;
	}

	.col {
		position: relative;
		flex: 1 1 0;
		min-width: 0;
		overflow: hidden auto;
		background: linear-gradient(180deg, var(--c) 0%, var(--c) 45%, var(--deep) 100%);
		color: var(--ink);
		transition: flex-grow 420ms cubic-bezier(0.2, 0.8, 0.2, 1), filter 300ms ease;
		scrollbar-width: none;
	}

	.has-hot .col:not(.hot) {
		filter: saturate(0.6) brightness(0.72);
	}

	.col.hot {
		flex-grow: 1.55;
	}

	/* The flag, huge and faint, behind everything. */
	.flag {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 150%;
		height: auto;
		translate: -50% -50%;
		rotate: -8deg;
		opacity: 0.16;
		mix-blend-mode: luminosity;
		pointer-events: none;
		transition: opacity 400ms ease, scale 600ms ease;
	}

	.col.hot .flag {
		opacity: 0.24;
		scale: 1.05;
	}

	/* The founder stands tall at the foot of the column, like the select screen's fighter. */
	.founder-bg {
		position: absolute;
		right: -8%;
		bottom: 0;
		height: 78%;
		width: auto;
		opacity: 0.22;
		mask-image: linear-gradient(180deg, transparent, #000 35%);
		pointer-events: none;
		transition: opacity 400ms ease, translate 500ms ease;
	}

	.col.hot .founder-bg {
		opacity: 0.38;
		translate: -4% 0;
	}

	.inner {
		position: relative;
		display: grid;
		gap: 1.1rem;
		padding: 5.5rem clamp(1rem, 2.4vw, 2.2rem) 2.5rem;
	}

	header {
		display: grid;
		gap: 0.25rem;
	}

	.years {
		margin: 0;
		font-size: 0.75rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		opacity: 0.75;
	}

	h2 {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.2rem 0.7rem;
		margin: 0;
		line-height: 0.95;
	}

	.hangul {
		font-family: var(--serif);
		font-size: clamp(3rem, 7vw, 6.2rem);
		font-weight: 700;
		text-shadow: 0 4px 0 rgb(0 0 0 / 0.18);
	}

	.latin {
		font-size: clamp(1rem, 1.6vw, 1.4rem);
		font-weight: 600;
		letter-spacing: 0.2em;
		text-transform: uppercase;
	}

	.title {
		margin: 0;
		font-family: var(--serif);
		font-size: 1.15rem;
		font-style: italic;
	}

	.tag {
		margin: 0;
		max-width: 32rem;
		font-size: 0.85rem;
		opacity: 0.85;
	}

	.duo {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.7rem;
	}

	.card {
		display: grid;
		gap: 0.2rem;
		align-content: start;
		padding: 0.7rem;
		border: 2px solid rgb(255 255 255 / 0.55);
		border-radius: 14px;
		background: rgb(0 0 0 / 0.22);
		color: inherit;
		text-decoration: none;
		box-shadow: 0 6px 0 rgb(0 0 0 / 0.18);
	}

	.card img {
		width: 100%;
		aspect-ratio: 1;
		object-fit: cover;
		object-position: top;
		border-radius: 9px;
		background: rgb(0 0 0 / 0.25);
	}

	.crown img {
		object-fit: contain;
		object-position: center;
		background: rgb(0 0 0 / 0.55);
	}

	.lbl {
		margin-top: 0.3rem;
		font-size: 0.65rem;
		font-weight: 700;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		opacity: 0.8;
	}

	.card b {
		font-size: 1.1rem;
	}

	small {
		font-size: 0.74rem;
		line-height: 1.35;
		opacity: 0.88;
	}

	em {
		margin-left: 0.25rem;
		padding: 0 0.35rem;
		border-radius: 99px;
		background: rgb(0 0 0 / 0.3);
		font-size: 0.6rem;
		font-style: normal;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.block h3 {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		margin: 0 0 0.5rem;
		font-size: 0.7rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
	}

	.block h3 .material-symbols-outlined {
		font-size: 1rem;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.animals {
		display: grid;
		gap: 0.5rem;
	}

	.animals li {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		padding: 0.45rem 0.6rem 0.45rem 0.45rem;
		border-radius: 999px 14px 14px 999px;
		background: rgb(0 0 0 / 0.24);
	}

	.badge {
		display: grid;
		flex: none;
		place-items: center;
		width: 3.2rem;
		height: 3.2rem;
		overflow: hidden;
		border: 2px solid rgb(255 255 255 / 0.7);
		border-radius: 50%;
		background: rgb(0 0 0 / 0.45);
	}

	.badge img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.badge .material-symbols-outlined {
		font-size: 1.7rem;
	}

	.txt {
		display: grid;
		gap: 0.1rem;
	}

	.txt i {
		margin-left: 0.2rem;
		font-style: normal;
		opacity: 0.7;
	}

	.relics {
		display: grid;
		gap: 0.35rem;
	}

	.relics li {
		padding-left: 0.7rem;
		border-left: 3px solid rgb(255 255 255 / 0.55);
		font-size: 0.9rem;
	}

	.facts {
		display: grid;
		gap: 0.4rem;
		margin: 0;
	}

	.facts div {
		display: grid;
		grid-template-columns: 7.5rem 1fr;
		gap: 0.5rem;
		font-size: 0.85rem;
	}

	.facts dt {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		font-weight: 700;
		font-size: 0.7rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.facts dt .material-symbols-outlined {
		font-size: 1rem;
	}

	.facts dd {
		margin: 0;
	}

	.traits {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}

	.traits li {
		padding: 0.15rem 0.6rem;
		border: 1.5px solid currentColor;
		border-radius: 99px;
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.art {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.4rem;
	}

	.art img {
		width: 100%;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		border: 2px solid rgb(255 255 255 / 0.5);
		border-radius: 10px;
	}

	blockquote {
		margin: 0;
		font-family: var(--serif);
		font-size: 0.95rem;
		font-style: italic;
		line-height: 1.4;
	}

	.go {
		display: inline-flex;
		justify-self: start;
		align-items: center;
		gap: 0.4rem;
		padding: 0.55rem 1.1rem;
		border: 2px solid currentColor;
		border-radius: 999px;
		background: rgb(0 0 0 / 0.2);
		color: inherit;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-decoration: none;
		text-transform: uppercase;
	}

	.go:hover,
	.go:focus-visible,
	.card.founder:hover {
		background: rgb(255 255 255 / 0.18);
	}

	@media (max-width: 760px) {
		.kingdoms {
			position: static;
			flex-direction: column;
			overflow: visible;
		}

		.col {
			min-height: 100dvh;
			overflow: hidden;
		}

		.col.hot {
			flex-grow: 1;
		}

		.has-hot .col:not(.hot) {
			filter: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.col,
		.flag,
		.founder-bg {
			transition: none;
		}
	}
</style>
