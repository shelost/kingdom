/** The brain's files as text, found at build time. Only the server load and the tests read this. */
export const BRAIN_FILES = import.meta.glob('/docs/brain/**/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
