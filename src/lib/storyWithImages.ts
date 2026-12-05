/**
 * The chronicle's index with every entry's stills laid on (`$lib/story` explains the parts).
 * Import `chapters` from here in a view that shows stills but never reads the script.
 */
import images from 'virtual:story/images';
import { attachStoryPart, chapters as index, type ChapterOf, type EntryWithImages } from './story';

attachStoryPart('images', images);

export const chapters = index as unknown as ChapterOf<EntryWithImages>[];
