/**
 * Routes that spend the server's keys answer our own pages only. A browser says where a
 * request came from (`Sec-Fetch-Site`), so another website cannot spend the key through its
 * visitors with an `<audio>` tag or a form. A request with no such header (an old browser, a
 * script) is let through: this stops borrowed browsers, and the rate limits stop the rest.
 */
export function fromAnotherSite(request: Request): boolean {
	return request.headers.get('sec-fetch-site') === 'cross-site';
}
