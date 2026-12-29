/**
 * Records in the order a world keeps them (`wiki/order.json`, `map/order.json`). Whatever the
 * list leaves out follows in the order it came, so a new page shows up before anyone files it.
 */
export function inOrder<T extends { id: string }>(records: T[], order: string[] | undefined): T[] {
	if (!order?.length) return records;
	const at = new Map(order.map((id, i) => [id, i]));
	return records
		.map((r, i) => ({ r, i, k: at.get(r.id) ?? order.length + i }))
		.sort((a, b) => a.k - b.k || a.i - b.i)
		.map((x) => x.r);
}
