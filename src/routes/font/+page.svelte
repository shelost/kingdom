<script lang="ts">
	import { resolve } from '$app/paths';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import steleCss from '$lib/styles/stele-font.css?raw';
	import '$lib/styles/stele-weights.css';

	/* The opening of the Gwanggaeto stele, face I (414), as the story quotes it, without the modern punctuation. */
	const STELE_LINE = '惟昔始祖鄒牟王之創基也出自北夫餘天帝之子母河伯女郎剖卵降世';
	const ROWS = 6;

	/* The four open fonts Stele is averaged from, in the order the build reads them. */
	const SOURCES = [
		{ name: 'Stick', family: "'Stick'" },
		{ name: 'Shippori Antique B1', family: "'Shippori Antique B1'" },
		{ name: 'Kiwi Maru', family: "'Kiwi Maru'" },
		{ name: 'Chiron GoRound TC', family: "'Chiron GoRound TC'" }
	];
	/* 庾 is outside JIS X 0208, the older Japanese set Stick and Kiwi Maru cover; Stele takes the two that draw it. */
	const MISSING: Record<string, string[]> = { 庾: ['Stick', 'Kiwi Maru'] };
	const MAKING = ['王', '麗', '庾'];
	const SOURCE_HREF = `https://fonts.googleapis.com/css2?family=Stick&family=Shippori+Antique+B1&family=Kiwi+Maru:wght@500&family=Chiron+GoRound+TC:wght@500&text=${encodeURIComponent(MAKING.join(''))}&display=swap`;

	const PAIRS = [
		{ han: '三韓王儉', en: 'King for All', note: 'The title of the chronicle.' },
		{ han: '金庾信', en: 'Kim Yushin', note: 'A Silla general, on his person card.' },
		{ han: '春秋美姿顏', en: 'Chunchu was handsome', note: 'A line the Nihon Shoki keeps; a Japanese record stays in print.' }
	];

	/** The characters Stele holds, file by file, read from the unicode-range lines the build writes. */
	const FILES = [...steleCss.matchAll(/url\('\/fonts\/stele\/([^']+)'\)[\s\S]*?unicode-range:\s*([^;]+);/g)].map((m) => ({
		file: m[1],
		chars: m[2].split(',').flatMap((part) => {
			const [a, b] = part.trim().replace(/^U\+/i, '').split('-');
			const from = parseInt(a, 16);
			const to = b ? parseInt(b, 16) : from;
			return Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i));
		})
	}));
	const TOTAL = FILES.reduce((n, f) => n + f.chars.length, 0);

	/* Stele in nine weights, as the family "Stele Stroke". Bold (700) is the face the site sets as "Stele". */
	const STROKES = [
		{ w: 100, label: 'Thin' },
		{ w: 200, label: 'ExtraLight' },
		{ w: 300, label: 'Light' },
		{ w: 400, label: 'Regular' },
		{ w: 500, label: 'Medium' },
		{ w: 600, label: 'SemiBold' },
		{ w: 700, label: 'Bold' },
		{ w: 800, label: 'ExtraBold' },
		{ w: 900, label: 'Black' }
	];

	let text = $state('三韓王儉 高句麗 百濟 新羅');
	let size = $state(72);
	let showAll = $state(false);
	let picked = $state('儉');

	const codeOf = (ch: string) => 'U+' + (ch.codePointAt(0) ?? 0).toString(16).toUpperCase();
</script>

<svelte:head>
	<title>Stele font · King for All</title>
	<meta name="description" content="Stele (비석체), the chronicle's own face for Korean hanja: square, round-cornered, after the Gwanggaeto stele." />
	<link rel="stylesheet" href={SOURCE_HREF} />
</svelte:head>

<main class="font-page">
	<SiteNavSpace />

	<header class="hero">
		<div class="title">
			<h1>Stele</h1>
			<p class="ko" lang="ko">비석체</p>
			<p class="lede">
				Our own face for hanja written by Koreans. Every character fills its square, strokes keep one weight inside a character, and corners wear round, the way they do on the
				Gwanggaeto stele. Tang and Yamato writing stay in print, so a Samhan line never looks like theirs.
			</p>
		</div>

		<figure class="rubbing" aria-label="The opening of the Gwanggaeto stele, set in Stele">
			<div class="grid" style:--rows={ROWS} lang="zh-Hant">
				{#each STELE_LINE as ch, i (i)}
					<span>{ch}</span>
				{/each}
			</div>
			<figcaption>
				<span>Of old, the founder King Chumo laid the foundations. He came out of North Buyeo, son of the Heavenly Emperor; his mother was Habek’s daughter; he broke the egg and came down into the world.</span>
				<span class="from">Gwanggaeto stele, face I, opening lines (414). Record; the font is ours.</span>
			</figcaption>
		</figure>
	</header>

	<section class="block">
		<h2>Try it</h2>
		<p class="note">Stele holds only hanja. Hangul and Latin in the same line fall back to Noto Serif KR.</p>
		<div class="controls">
			<label class="field">
				<span>Text</span>
				<input type="text" bind:value={text} spellcheck="false" />
			</label>
			<label class="field size">
				<span>Size {size}px</span>
				<input type="range" min="16" max="160" step="2" bind:value={size} />
			</label>
		</div>
		<div class="tester">
			<p class="row stele" style:font-size="{size}px">{text || ' '}</p>
			<p class="row-label">Stele</p>
			<p class="row print" style:font-size="{size}px">{text || ' '}</p>
			<p class="row-label">Printed face, for Tang and Yamato writing</p>
		</div>
	</section>

	<section class="block">
		<h2>Nine weights</h2>
		<p class="note">
			From Thin (100) to Black (900), set with the same text and size as above. Bold is the face the site uses as Stele. The lighter weights are drawn from the
			thin cuts of the rounded source fonts and the heavier ones from the heavy ones, so a stroke is never just an edge pushed in or out. In CSS:
			<code>font-family: 'Stele Stroke', 'Noto Serif KR'; font-weight: 300;</code>
		</p>
		<ul class="weights">
			{#each STROKES as s (s.w)}
				<li>
					<span class="w-label">{s.w} · {s.label}</span>
					<span class="w-sample" style:font-weight={s.w} style:font-size="{size}px">{text || ' '}</span>
				</li>
			{/each}
		</ul>
	</section>

	<section class="block">
		<h2>Two hands, one script</h2>
		<p class="note">The same characters, cut in stone and printed. The site picks by who wrote them.</p>
		<ul class="pairs">
			{#each PAIRS as p (p.han)}
				<li>
					<span class="pair-stele">{p.han}</span>
					<span class="pair-print">{p.han}</span>
					<span class="pair-note"><strong>{p.en}.</strong> {p.note}</span>
				</li>
			{/each}
		</ul>
	</section>

	<section class="block">
		<h2>How a character is made</h2>
		<p class="note">
			Four open fonts each draw the character. Each drawing is stretched to fill the square, and the four are averaged. Then the corners are rounded, less
			on busy characters so their small spaces stay open, and the edge is lightly worn.
		</p>
		<div class="making-scroll">
			<table class="making">
				<thead>
					<tr>
						{#each SOURCES as s (s.name)}
							<th scope="col">{s.name}</th>
						{/each}
						<th scope="col" class="result">Stele</th>
					</tr>
				</thead>
				<tbody>
					{#each MAKING as ch (ch)}
						<tr>
							{#each SOURCES as s (s.name)}
								<td>
									{#if MISSING[ch]?.includes(s.name)}
										<span class="missing" title="{s.name} has no {ch}">none</span>
									{:else}
										<span class="glyph" style:font-family={s.family}>{ch}</span>
									{/if}
								</td>
							{/each}
							<td class="result"><span class="glyph stele">{ch}</span></td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="note small">
			庾, in Kim Yushin’s name, is missing from Stick and Kiwi Maru: it lies outside JIS X 0208, the older Japanese set they cover, though the Korean set
			KS X 1001 has it. Stele averages the two fonts that draw it.
		</p>
	</section>

	<section class="block">
		<h2>Every character</h2>
		<p class="note">
			{TOTAL.toLocaleString('en')} hanja, every one the chronicle uses, in {FILES.length} files. A page downloads only the files that hold its characters; the
			first holds the 600 most used.
		</p>
		{#if showAll}
			<div class="picked">
				<span class="big stele">{picked}</span>
				<span class="big print">{picked}</span>
				<span class="code">{codeOf(picked)}</span>
			</div>
			{#each FILES as f, i (f.file)}
				<h3 class="file">
					{i === 0 ? 'Most used' : `File ${i + 1}`}
					<span>{f.chars.length} characters</span>
				</h3>
				<div class="all">
					{#each f.chars as ch (ch)}
						<button type="button" class:on={ch === picked} onclick={() => (picked = ch)} aria-label="{ch}, {codeOf(ch)}">{ch}</button>
					{/each}
				</div>
			{/each}
		{:else}
			<button type="button" class="show" onclick={() => (showAll = true)}>Show all {TOTAL.toLocaleString('en')} characters</button>
		{/if}
	</section>

	<section class="block">
		<h2>Where it is used</h2>
		<ul class="uses">
			<li>Quotes from Korean records and stones, such as the Samguk Sagi lines in <a href="{resolve('/read')}?ep=queen-sunduk">Queen Sunduk</a>, and the Imsin oath stone.</li>
			<li>Part and division titles.</li>
			<li>Hanja on Samhan person cards, god cards, term cards and name glosses.</li>
		</ul>
		<p class="note">
			Stele is under the SIL Open Font License, like the four fonts it comes from: <a href="/fonts/stele/OFL.txt">licence and credits</a>. Why it exists and how it is
			rebuilt are in the <a href="{resolve('/brain')}?note=art/stele-font">brain</a>.
		</p>
	</section>
</main>

<style lang="scss">
	.font-page {
		--ink: #1e1c1a;
		--paper: #ebe5d6;
		min-height: 100dvh;
		padding: 0 max(1.25rem, env(safe-area-inset-right, 0px) + 1rem) calc(5rem + var(--tabbar-space, 0px)) max(1.25rem, env(safe-area-inset-left, 0px) + 1rem);
		color: var(--fg);
	}

	.hero,
	.block {
		max-width: 60rem;
		margin-inline: auto;
	}

	/* The title beside a rubbing: ink paper, the characters left white where the stone was cut. */
	.hero {
		display: grid;
		grid-template-columns: minmax(16rem, 1fr) auto;
		gap: 2.5rem;
		align-items: end;
		padding-top: 3rem;
	}

	h1 {
		margin: 0;
		font-family: var(--serif);
		font-size: clamp(3rem, 8vw, 5.5rem);
		font-weight: 500;
		line-height: 0.95;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
	}

	.title .ko {
		margin: 0.4rem 0 1.25rem;
		font-family: 'Noto Serif KR', var(--serif);
		font-size: 1.3rem;
		font-weight: 600;
		color: var(--fg-dim);
	}

	.lede {
		max-width: 26rem;
		margin: 0;
		font-size: 1.05rem;
		line-height: 1.65;
		color: var(--fg-dim);
	}

	.rubbing {
		justify-self: end;
		width: max-content;
		max-width: 100%;
		margin: 0;
	}

	.grid {
		--cell: clamp(2.6rem, 6.2vw, 4.4rem);
		display: grid;
		width: max-content;
		grid-template-rows: repeat(var(--rows), var(--cell));
		grid-auto-columns: var(--cell);
		grid-auto-flow: column;
		direction: rtl;
		padding: 0.9rem;
		background:
			radial-gradient(120% 90% at 30% 20%, rgb(255 255 255 / 0.05), transparent 60%),
			repeating-linear-gradient(90deg, transparent 0 calc(var(--cell) - 1px), rgb(235 229 214 / 0.12) calc(var(--cell) - 1px) var(--cell)),
			var(--ink);
		background-origin: content-box;
		border-radius: 3px;
		box-shadow: inset 0 0 2.5rem rgb(0 0 0 / 0.55);
		font-family: var(--stele);
		font-size: calc(var(--cell) * 0.78);
		line-height: 1;
		color: var(--paper);

		span {
			display: grid;
			place-items: center;
			direction: ltr;
			text-shadow: 0 0 1px rgb(235 229 214 / 0.4);
		}
	}

	figcaption {
		display: grid;
		width: 0;
		min-width: 100%;
		gap: 0.35rem;
		margin-top: 0.75rem;
		font-size: 0.85rem;
		line-height: 1.5;
		color: var(--fg-dim);

		.from {
			color: var(--fg-faint);
		}
	}

	.block {
		margin-top: 4.5rem;
		padding-top: 2rem;
		border-top: 1px solid var(--hairline);
	}

	h2 {
		margin: 0 0 0.5rem;
		font-family: var(--serif);
		font-size: 1.6rem;
		font-weight: 500;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
	}

	.note {
		max-width: 40rem;
		margin: 0 0 1.25rem;
		line-height: 1.6;
		color: var(--fg-dim);

		&.small {
			margin-top: 1rem;
			font-size: 0.88rem;
			color: var(--fg-faint);
		}
	}

	a {
		color: var(--fg-strong);
	}

	/* Tester */

	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.5rem;
		align-items: end;
	}

	.field {
		display: grid;
		flex: 1 1 18rem;
		gap: 0.35rem;
		font-family: var(--ui);
		font-size: 0.8rem;
		color: var(--fg-faint);

		&.size {
			flex: 0 1 14rem;
		}
	}

	input[type='text'] {
		padding: 0.6rem 0.75rem;
		border: 1px solid var(--hairline);
		border-radius: 6px;
		background: var(--panel);
		font-family: 'Noto Serif KR', var(--serif);
		font-size: 1.05rem;
		color: var(--fg-strong);
	}

	input:focus-visible,
	button:focus-visible,
	a:focus-visible {
		outline: 2px solid var(--fg-strong);
		outline-offset: 2px;
	}

	.tester {
		margin-top: 1.5rem;
	}

	.row {
		margin: 0;
		line-height: 1.2;
		overflow-wrap: anywhere;
		color: var(--fg-strong);
	}

	.row-label {
		margin: 0.35rem 0 1.5rem;
		font-family: var(--ui);
		font-size: 0.78rem;
		color: var(--fg-faint);
	}

	.stele {
		font-family: var(--stele);
	}

	.print {
		font-family: 'Noto Serif KR', var(--serif);
		font-weight: 600;
	}

	/* Pairs */

	.weights {
		display: grid;
		gap: 0.25rem;
		margin: 1.25rem 0 0;
		padding: 0;
		list-style: none;

		li {
			display: grid;
			grid-template-columns: 8.5rem 1fr;
			align-items: center;
			gap: 1rem;
			padding: 0.4rem 0;
			border-top: 1px solid var(--rule, rgb(120 110 90 / 0.25));
		}

		.w-label {
			font-size: 0.78rem;
			letter-spacing: 0.04em;
			color: var(--fg-faint);
		}

		.w-sample {
			font-family: 'Stele Stroke', 'Noto Serif KR', serif;
			line-height: 1.15;
			overflow-wrap: anywhere;
		}
	}

	.pairs {
		display: grid;
		gap: 0;
		margin: 0;
		padding: 0;
		list-style: none;

		li {
			display: grid;
			grid-template-columns: max-content max-content 1fr;
			gap: 0.5rem 2rem;
			align-items: center;
			padding: 1rem 0;
			border-bottom: 1px solid var(--hairline);
		}
	}

	.pair-stele,
	.pair-print {
		font-size: clamp(1.8rem, 4vw, 2.6rem);
		line-height: 1;
		color: var(--fg-strong);
	}

	.pair-stele {
		font-family: var(--stele);
	}

	.pair-print {
		font-family: 'Noto Serif KR', var(--serif);
		font-weight: 600;
		color: var(--fg-dim);
	}

	.pair-note {
		font-size: 0.9rem;
		line-height: 1.5;
		color: var(--fg-dim);

		strong {
			font-weight: 600;
			color: var(--fg);
		}
	}

	/* Making */

	.making-scroll {
		overflow-x: auto;
	}

	.making {
		border-collapse: collapse;

		th {
			padding: 0 0.6rem 0.5rem;
			font-family: var(--ui);
			font-size: 0.75rem;
			font-weight: 500;
			text-align: center;
			color: var(--fg-faint);
		}

		td {
			padding: 0.4rem 0.6rem;
			text-align: center;
		}

		.result {
			border-left: 1px solid var(--hairline);
			color: var(--fg-strong);
		}

		th.result {
			font-weight: 600;
		}
	}

	.glyph,
	.missing {
		display: inline-grid;
		place-items: center;
		width: 4.2rem;
		height: 4.2rem;
		font-size: 3rem;
		line-height: 1;
		color: var(--fg);
	}

	.glyph.stele {
		font-size: 3.4rem;
		color: var(--fg-strong);
	}

	.missing {
		border: 1px dashed var(--hairline);
		border-radius: 4px;
		font-family: var(--ui);
		font-size: 0.75rem;
		color: var(--fg-faint);
	}

	/* All characters */

	.show {
		padding: 0.65rem 1.1rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: var(--panel);
		font-family: var(--ui);
		font-size: 0.9rem;
		color: var(--fg-strong);
		cursor: pointer;

		&:hover {
			border-color: var(--fg-faint);
		}
	}

	.picked {
		position: sticky;
		top: calc(var(--nav-space, 4rem) + 0.5rem);
		z-index: 1;
		display: flex;
		gap: 1.5rem;
		align-items: center;
		padding: 0.75rem 1rem;
		border: 1px solid var(--hairline);
		border-radius: 8px;
		background: var(--panel);

		.big {
			font-size: 4rem;
			line-height: 1;
			color: var(--fg-strong);
		}

		.big.print {
			color: var(--fg-dim);
		}

		.code {
			margin-left: auto;
			font-family: var(--ui);
			font-size: 0.85rem;
			font-variant-numeric: tabular-nums;
			color: var(--fg-faint);
		}
	}

	.file {
		display: flex;
		gap: 0.75rem;
		align-items: baseline;
		margin: 2rem 0 0.6rem;
		font-family: var(--ui);
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--fg-strong);

		span {
			font-weight: 400;
			color: var(--fg-faint);
		}
	}

	.all {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(2.6rem, 1fr));

		button {
			aspect-ratio: 1;
			padding: 0;
			border: 0;
			border-radius: 3px;
			background: none;
			font-family: var(--stele);
			font-size: 1.6rem;
			line-height: 1;
			color: var(--fg);
			cursor: pointer;

			&:hover {
				background: var(--hairline);
			}

			&.on {
				background: var(--fg-strong);
				color: var(--bg);
			}
		}
	}

	.uses {
		max-width: 40rem;
		margin: 0 0 1.25rem;
		padding-left: 1.1rem;
		line-height: 1.6;
		color: var(--fg-dim);

		li + li {
			margin-top: 0.35rem;
		}
	}

	@media (max-width: 760px) {
		.hero {
			grid-template-columns: 1fr;
			padding-top: 1.5rem;
		}

		.rubbing {
			justify-self: center;
		}

		.grid {
			--cell: min(11vw, 3.2rem);
		}

		.pairs li {
			grid-template-columns: max-content 1fr;

			.pair-note {
				grid-column: 1 / -1;
			}
		}

		.picked .big {
			font-size: 3rem;
		}
	}
</style>
