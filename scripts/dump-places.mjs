/**
 * Write every place (id, names, kind, side, city, blurb) as JSON, for the photo and source research.
 *   node scripts/dump-places.mjs [out.json]
 */
import { writeFileSync } from 'node:fs';
import { PLACES } from './world.mjs';

const json = JSON.stringify(
	PLACES.map(({ id, name, korean, hanja, kind, side, cityId, founded, fell, blurb, aliases }) => ({ id, name, korean, hanja, kind, side, cityId, founded, fell, blurb, aliases })),
	null,
	1
);
if (process.argv[2]) writeFileSync(process.argv[2], json);
else process.stdout.write(json);
