<script lang="ts">
	import { resolve } from '$app/paths';
	import PlainPage from '$lib/components/PlainPage.svelte';
	import { PRIVACY_UPDATED, SUPPORT_EMAIL } from '$lib/appInfo';
</script>

<svelte:head>
	<title>Privacy · King for All</title>
	<meta name="description" content="What King for All keeps, what it sends, and to whom." />
</svelte:head>

<PlainPage title="Privacy">
	<p class="meta">Last updated {PRIVACY_UPDATED}. This policy covers the King for All website and the King for All iOS app.</p>

	<p>
		King for All has no accounts, no advertising and no tracking. It does not sell or share your
		information, and it does not follow you across other apps or sites.
	</p>

	<h2>Kept on your device</h2>
	<p>
		Your settings (language, light or dark, voice and volume), where you stopped reading, and your
		conversations with Momal are saved in your browser's or the app's own storage. They stay on your device.
		Clearing the site's data, or deleting the app, removes them. You can also delete a Momal conversation from
		its list.
	</p>

	<h2>Momal, the guide</h2>
	<p>
		Momal's answers are written by an outside AI service. When you ask Momal something, the conversation you
		are in, the page you are on and your language are sent to our server and passed on to OpenAI (or to
		OpenRouter, if OpenAI is unavailable) to write the answer. Nothing else about you is sent with it. Our
		server does not keep your questions after answering. OpenAI and OpenRouter handle what they receive under
		their own privacy policies. In the iOS app, Momal asks for your agreement before your first question is
		sent.
	</p>

	<h2>Spoken dialogue</h2>
	<p>
		When the story reads its dialogue aloud, the line being spoken (the story's text, not anything you wrote)
		is sent to OpenAI to make the audio.
	</p>

	<h2>Running the site</h2>
	<ul>
		<li>
			The site is hosted by Vercel. Like any web host, Vercel receives your device's IP address and browser
			details with each request, and keeps short-lived logs to run and protect the service.
		</li>
		<li>To stop abuse, our server holds your IP address in memory for about a minute when you ask Momal something.</li>
		<li>Pictures are served from Cloudflare, and fonts from Google Fonts, which receive your IP address when they send them.</li>
		<li>The site sets no cookies of its own and uses no analytics.</li>
	</ul>

	<h2>Children</h2>
	<p>King for All is not directed at children under 13, and does not knowingly collect information from them.</p>

	<h2>Changes</h2>
	<p>If this policy changes, the new version will be posted on this page with a new date.</p>

	<h2>Contact</h2>
	<p>
		Questions about privacy can go through the <a href={resolve('/support')}>support page</a>{#if SUPPORT_EMAIL}, or
			to <a href="mailto:{SUPPORT_EMAIL}">{SUPPORT_EMAIL}</a>{/if}.
	</p>
</PlainPage>
