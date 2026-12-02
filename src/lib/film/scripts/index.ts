import type { FilmScript } from '../types';
import { PAPER_KINGDOM } from './kingdom';

/**
 * Hand direction, keyed by the episode title. Everything else is drafted from the text.
 * The prologue plays the Paper Kingdom; the film it played before (`./tigers`) is kept on /prologue.
 */
export const FILM_SCRIPTS: Record<string, FilmScript> = {
	'Back When Tigers Smoked': PAPER_KINGDOM
};
