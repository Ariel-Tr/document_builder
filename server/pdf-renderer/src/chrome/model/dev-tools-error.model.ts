/** Chrome refused a DevTools command, went away, or answered in an unexpected shape. */
export class DevToolsError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'DevToolsError';
	}
}
