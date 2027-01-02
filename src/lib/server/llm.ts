import { env } from '$env/dynamic/private';

export type Provider = { name: string; url: string; key: string; model: string };

/** Statuses that mean "this key can't pay or isn't accepted": try the next provider. */
export const FALL_THROUGH = [401, 402, 403, 429];

/**
 * OpenAI first; OpenRouter (same wire format) when OpenAI is out of credit or refuses the key.
 * `openrouter` is the caller's own choice of model there, in place of the shared default.
 */
export function providers({ openrouter: chosen }: { openrouter?: string } = {}): Provider[] {
	const list: Provider[] = [];
	const openai = env.OPENAI_API_KEY?.trim();
	if (openai)
		list.push({
			name: 'OpenAI',
			url: env.OPENAI_REWRITE_ENDPOINT?.trim() || 'https://api.openai.com/v1/chat/completions',
			key: openai,
			model: env.OPENAI_REWRITE_MODEL?.trim() || 'gpt-4.1'
		});
	const openrouter = env.OPENROUTER_API_KEY?.trim();
	if (openrouter)
		list.push({
			name: 'OpenRouter',
			url: 'https://openrouter.ai/api/v1/chat/completions',
			key: openrouter,
			model: chosen || env.OPENROUTER_REWRITE_MODEL?.trim() || 'openai/gpt-4.1'
		});
	return list;
}
