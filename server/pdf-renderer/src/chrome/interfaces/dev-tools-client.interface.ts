import type { DevToolsReply } from '../model/dev-tools-reply.model.ts';

/** Sends DevTools commands: to the browser, or to one page with a session ID. */
export interface IDevToolsClient {
	send(
		method: string,
		params?: Readonly<Record<string, unknown>>,
		sessionId?: string | null,
	): Promise<DevToolsReply>;
}
