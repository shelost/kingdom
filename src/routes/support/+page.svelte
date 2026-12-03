<script lang="ts">
	import { resolve } from '$app/paths';
	import PlainPage from '$lib/components/PlainPage.svelte';
	import { SUPPORT_EMAIL } from '$lib/appInfo';
</script>

<svelte:head>
	<title>Support · King for All</title>
	<meta name="description" content="Help with the King for All website and iOS app." />
</svelte:head>

<PlainPage title="Support">
	<p>
		King for All is a mythology for Korea: a chronicle of the gods and the Three Kingdoms, with a wiki, stills,
		maps and 3D halls. The <a href={resolve('/guide')}>guide</a> shows how to find your way around, and
		<a href={resolve('/about')}>about</a> says how it was made.
	</p>

	{#if SUPPORT_EMAIL}
		<h2>Contact</h2>
		<p>
			For help, a problem with the app, or a correction to the history, write to
			<a href="mailto:{SUPPORT_EMAIL}">{SUPPORT_EMAIL}</a>.
		</p>
	{/if}

	<h2>Common questions</h2>
	<ul>
		<li>
			<strong>The app shows "needs a connection".</strong> The chronicle, its pictures and Momal are served
			live, so the app needs the internet. Reconnect and tap Try again.
		</li>
		<li>
			<strong>Switching language or theme.</strong> The settings in the reader switch between English and
			Korean, and light and dark. Your choice is remembered on your device.
		</li>
		<li>
			<strong>The 3D halls are slow.</strong> They are the heaviest pages. Closing other apps helps on older
			phones.
		</li>
	</ul>

	<h2>Privacy</h2>
	<p>King for All has no accounts and no tracking. The <a href={resolve('/privacy')}>privacy policy</a> has the details.</p>
</PlainPage>
