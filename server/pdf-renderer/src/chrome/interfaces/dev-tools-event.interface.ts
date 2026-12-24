import type { DevToolsReply } from '../model/dev-tools-reply.model.ts';

/** A DevTools event, such as `Page.loadEventFired`, from the browser or one page session. */
export interface IDevToolsEvent {
	readonly method: string;
	readonly params: DevToolsReply;
	readonly sessionId: string | null;
}
