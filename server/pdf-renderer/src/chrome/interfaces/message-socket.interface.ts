/** The part of a WebSocket the DevTools connection uses. Tests pass a stand-in. */
export interface IMessageSocket {
	send(data: string): void;
	close(): void;
	addEventListener(type: 'message', listener: (event: { readonly data: unknown }) => void): void;
	addEventListener(type: 'close', listener: () => void): void;
}
