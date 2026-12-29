/**
 * Who lies in each notable tomb, and each tomb's wiki article (Heewon, 2026-12-11: "add labels to each
 * of the tombs and the people buried there. add wiki articles as well").
 *
 * `lies` is the short line under the tomb's name on the map. `buried` lists the dead with how sure the
 * naming is: `record` (written on or in the tomb, or in the histories with nothing against it),
 * `reading` (the scholars' leading guess), `legend` (the old stories), `unknown`. `id` links a
 * chronicle page. The article: `summary` (one line), `look` (the shape and the measures), `story`
 * (who, when, why it matters), `known` (record, reading and invention, kept apart), and a timeline.
 */
import type { LifeEvent } from '$lib/people';
import DATA from '$world/map/tombs';

/**
 * How sure we are whose tomb it is (Heewon, 2026-12-11: "differentiate between confirmed historical figure
 * tombs, speculation as to whose tomb it is, and generic unknown tombs"):
 * `confirmed` — a known figure, named by an inscription or by the histories with nothing against it;
 * `speculation` — a known figure, but the naming is the scholars' (or tradition's) reading;
 * `legend` — only the old stories say who lies there;
 * `unknown` — a real tomb of a person nobody can name.
 */
export type TombIdent = 'confirmed' | 'speculation' | 'legend' | 'unknown';

/** `n`: the regnal number, for a king or queen the chronicle has no page for (the others take theirs from their page). */
export type Buried = { en: string; ko: string; id?: string; n?: number; sure: 'record' | 'reading' | 'legend' | 'unknown'; note?: string };

export type TombText = {
	ident: TombIdent;
	lies: { en: string; ko: string };
	buried: Buried[];
	summary: { en: string; ko: string };
	look: string;
	story: string;
	known: string;
	events: LifeEvent[];
};

export const TOMB_TEXT: Record<string, TombText> = DATA?.text ?? {};

