<script lang="ts">
	/**
	 * "Today" for a real place: photographs of the site as it stands (and of reconstructions, replicas and ruins),
	 * then the official sites and the sources this page leans on. Each photo names its author and licence and
	 * links to its Commons page.
	 */
	import { GROUND_KIND_LABEL, type Ground } from '$lib/placeGround';

	let { ground, koMode = false }: { ground: Ground; koMode?: boolean } = $props();
	const official = $derived(ground.links.filter((l) => l.kind === 'official'));
	const sources = $derived(ground.links.filter((l) => l.kind !== 'official'));
</script>

{#if ground.photos.length}
	<section class="ground">
		<h2>{koMode ? '지금의 모습' : 'The place today'}</h2>
		<div class="ground-photos" data-n={ground.photos.length}>
			{#each ground.photos as p (p.src)}
				<figure>
					<a href={p.url} target="_blank" rel="noopener noreferrer" aria-label={p.caption}>
						<img src={p.src} width={p.w} height={p.h} alt={p.caption} loading="lazy" decoding="async" />
					</a>
					<figcaption>
						<span class="ground-kind" data-kind={p.kind}>{koMode ? GROUND_KIND_LABEL[p.kind].ko : GROUND_KIND_LABEL[p.kind].en}</span>
						{koMode ? (p.captionKo ?? p.caption) : p.caption}
						<span class="ground-credit">{p.credit} · {p.license}</span>
					</figcaption>
				</figure>
			{/each}
		</div>
	</section>
{/if}

{#if official.length}
	<section class="ground">
		<h2>{koMode ? '공식 누리집' : 'Official sites'}</h2>
		<ul class="ground-links">
			{#each official as l (l.url)}
				<li><a href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a></li>
			{/each}
		</ul>
	</section>
{/if}

{#if sources.length}
	<section class="ground">
		<h2>{koMode ? '출처' : 'Sources'}</h2>
		<ul class="ground-links sources">
			{#each sources as l (l.label + (l.url ?? ''))}
				<li>
					{#if l.url}<a href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>{:else}<span>{l.label}</span>{/if}
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	/* the same section and heading as the rest of the page (WikiDetail's styles are scoped to it) */
	section {
		margin: 0 0 2.2rem;
	}
	h2 {
		display: flex;
		align-items: baseline;
		margin: 0 0 0.85rem;
		padding-bottom: 0.3rem;
		border-bottom: 1px solid var(--hairline);
		font-family: var(--serif);
		font-size: 1.3rem;
		font-weight: 500;
		letter-spacing: -0.02em;
		line-height: 1.2;
		color: var(--fg-strong);
	}
	.ground-photos {
		display: grid;
		gap: 0.75rem;
		grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
	}
	.ground-photos[data-n='1'] {
		grid-template-columns: minmax(0, 32rem);
	}
	figure {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}
	figure img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		border-radius: 0.5rem;
		background: color-mix(in srgb, currentColor 8%, transparent);
	}
	figcaption {
		font-size: 0.8rem;
		line-height: 1.4;
		opacity: 0.85;
	}
	.ground-kind {
		display: inline-block;
		margin-right: 0.35rem;
		padding: 0 0.4rem;
		border-radius: 0.6rem;
		font-size: 0.68rem;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		background: color-mix(in srgb, currentColor 12%, transparent);
	}
	.ground-kind[data-kind='reconstruction'],
	.ground-kind[data-kind='replica'] {
		background: color-mix(in srgb, #b8862b 28%, transparent);
	}
	.ground-credit {
		display: block;
		font-size: 0.7rem;
		opacity: 0.65;
	}
	.ground-links {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		font-size: 0.88rem;
	}
	.ground-links a {
		color: inherit;
		text-decoration: underline;
		text-decoration-color: color-mix(in srgb, currentColor 40%, transparent);
		text-underline-offset: 2px;
		overflow-wrap: anywhere;
	}
</style>
