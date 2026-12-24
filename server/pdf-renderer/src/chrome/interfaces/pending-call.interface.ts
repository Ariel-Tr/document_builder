import type { DevToolsReply } from '../model/dev-tools-reply.model.ts';

/** A DevTools command waiting for its answer. */
export interface IPendingCall {
	readonly method: string;
	readonly resolve: (reply: DevToolsReply) => void;
	readonly reject: (error: Error) => void;
}
