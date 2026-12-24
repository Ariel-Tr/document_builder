import type { IDevToolsClient } from './dev-tools-client.interface.ts';

/** A running browser the printer can talk to: `ChromeProcess`, or a stand-in in tests. */
export interface IBrowser {
	readonly connection: IDevToolsClient;
	readonly running: boolean;
	close(): void;
}
