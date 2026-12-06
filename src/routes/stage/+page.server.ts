import { hallIndex } from '$lib/stage/build';

/** The halls' pieces by name, read on the server so the page need not download every hall to list them. */
let halls: ReturnType<typeof hallIndex> | undefined;

export async function load() {
	halls ??= hallIndex();
	return { halls: await halls.catch(() => []) };
}
