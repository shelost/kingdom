/**
 * An inner journey: each beat is a short title + one sentence; a canon event (and episode) moves
 * the person to the next. The beats are on the page itself (`lifeArc`).
 */

export type LifeArcStep = {
	/** Role-name, Title Case: "Responsible Father". */
	title: string;
	titleKo: string;
	/** One sentence under the title. */
	summary: string;
	summaryKo: string;
	/** Canon event that moves them to the next beat. */
	turn?: string;
	/** Year of that turn, when the person's dated events give it. */
	year?: number;
	turnKo?: string;
	/** `story.json` entry title where that turn happens. */
	episode?: string;
	/** Optional chronicle slot id; otherwise the first still of that episode. */
	still?: string;
};
