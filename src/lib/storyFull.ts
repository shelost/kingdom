/**
 * The whole chronicle: the index with every entry's stills and script laid on (`$lib/story`
 * explains the parts). Import `chapters` from here only in a view that reads the script itself.
 */
import blocks from 'virtual:story/blocks';
import { attachStoryPart, type Chapter, type Entry, type EntryInfo } from './story';
import { chapters as withImages } from './storyWithImages';

attachStoryPart('blocks', blocks);

export const chapters = withImages as unknown as Chapter[];

/** An index entry seen whole. Importing this module is what lays the script on, so the cast always holds. */
export const fullEntry = (entry: EntryInfo): Entry => entry as Entry;
