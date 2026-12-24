/** Sends a request to the PDF server; `fetch` by default, a stand-in in tests. */
export type ServerFetch = (url: string, init: RequestInit) => Promise<Response>;
