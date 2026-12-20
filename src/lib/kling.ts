/** The shape of a Kling packet (built by `$lib/server/klingPacket`, shown by `KlingPanel.svelte`). */
export type KlingRatio = '16:9' | '9:16' | '1:1';

export type KlingRef = {
	/** What it shows, for the reader: "Haemosu: character board". */
	label: string;
	/** Who or what it belongs to: a person id, `place:<id>`, or `canon`. */
	for: string;
	/** Fetchable address (site path for static boards, the bucket for concept art). */
	src: string;
	/** Static boards: the file on disk, for saving the packet. */
	file?: string;
	kind: 'start' | 'person' | 'place' | 'kit';
};

/** One panel of the storyboard: a beat to check before any credits are spent. */
export type KlingBeat = {
	n: number;
	/** Seconds into the take where the beat starts. */
	at: number;
	act: 1 | 2 | 3 | 4;
	/** Which connected shot it belongs to (few cuts: several beats share one shot). */
	shot: number;
	/** The shot's camera move, on the first beat of each shot. */
	move?: string;
	size: 'Wide' | 'Medium' | 'Close' | 'Insert';
	text: string;
};

export type KlingFact = { for: string; name: string; lines: string[]; note?: string };

export type KlingPacket = {
	slug: string;
	title: string;
	ratio: KlingRatio;
	/** Seconds of the whole take. */
	seconds: number;
	starts: KlingRef[];
	refs: KlingRef[];
	facts: KlingFact[];
	/** The full visual-canon block (longer than a prompt can hold; for the reader and for edits). */
	canon: string;
	prompt: string;
	/** The take broken into 36 to 72 panels (two connected shots per act), for review and editing; never sent to Kling. */
	storyboard: KlingBeat[];
	/** Things to check before uploading: a start frame off the video ratio, a person with no board. */
	warnings: string[];
};
