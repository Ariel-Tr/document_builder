/** Fetches a URL; `fetch` by default, a stand-in in tests. */
export type UrlFetcher = (url: string) => Promise<Response>;
