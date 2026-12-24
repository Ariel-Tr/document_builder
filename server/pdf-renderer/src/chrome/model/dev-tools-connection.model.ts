import type { IDevToolsClient } from '../interfaces/dev-tools-client.interface.ts';
import type { IDevToolsEvent } from '../interfaces/dev-tools-event.interface.ts';
import type { IMessageSocket } from '../interfaces/message-socket.interface.ts';
import type { IPendingCall } from '../interfaces/pending-call.interface.ts';
import { DevToolsError } from './dev-tools-error.model.ts';
import { DevToolsReply } from './dev-tools-reply.model.ts';

/**
 * One connection to Chrome's DevTools protocol over Node's built-in WebSocket. Commands
 * go to the browser, or to one page with a session ID (flattened sessions).
 */
export class DevToolsConnection implements IDevToolsClient {
	private readonly socket: IMessageSocket;
	private readonly pending = new Map<number, IPendingCall>();
	private readonly listeners = new Set<(event: IDevToolsEvent) => void>();
	private nextId = 0;
	private closedState = false;

	constructor(socket: IMessageSocket) {
		this.socket = socket;
		socket.addEventListener('message', (event) => this.receive(event.data));
		socket.addEventListener('close', () => this.fail('Chrome closed the DevTools connection.'));
	}

	/** Connects to a DevTools WebSocket URL. */
	static open(url: string, timeoutMs: number): Promise<DevToolsConnection> {
		return new Promise((resolve, reject) => {
			const socket = new WebSocket(url);
			const timer = setTimeout(() => {
				socket.close();
				reject(new DevToolsError('Chrome did not accept the DevTools connection in time.'));
			}, timeoutMs);

			socket.addEventListener('open', () => {
				clearTimeout(timer);
				resolve(new DevToolsConnection(socket));
			});
			socket.addEventListener('error', () => {
				clearTimeout(timer);
				reject(new DevToolsError('Could not connect to Chrome.'));
			});
		});
	}

	get closed(): boolean {
		return this.closedState;
	}

	/** Sends a command and resolves with its answer; a DevTools error rejects. */
	send(
		method: string,
		params: Readonly<Record<string, unknown>> = {},
		sessionId: string | null = null,
	): Promise<DevToolsReply> {
		if (this.closedState) {
			return Promise.reject(new DevToolsError('The DevTools connection is closed.'));
		}

		const id = ++this.nextId;
		const message: Record<string, unknown> = { id, method, params };

		if (sessionId !== null) {
			message['sessionId'] = sessionId;
		}

		return new Promise((resolve, reject) => {
			this.pending.set(id, { method, resolve, reject });
			this.socket.send(JSON.stringify(message));
		});
	}

	/** Listens to every event; returns a function that stops listening. */
	on(listener: (event: IDevToolsEvent) => void): () => void {
		this.listeners.add(listener);

		return () => this.listeners.delete(listener);
	}

	close(): void {
		this.socket.close();
		this.fail('The DevTools connection is closed.');
	}

	private receive(data: unknown): void {
		let parsed: unknown;

		try {
			parsed = JSON.parse(String(data));
		} catch {
			return;
		}

		const message = new DevToolsReply(parsed);

		if (message.has('id')) {
			this.answer(message);

			return;
		}

		if (!message.has('method')) {
			return;
		}

		let sessionId: string | null = null;

		if (message.has('sessionId')) {
			sessionId = message.string('sessionId');
		}

		const event: IDevToolsEvent = {
			method: message.string('method'),
			params: message.reply('params'),
			sessionId,
		};

		for (const listener of this.listeners) {
			listener(event);
		}
	}

	private answer(message: DevToolsReply): void {
		const id = message.number('id');
		const call = this.pending.get(id);

		if (!call) {
			return;
		}

		this.pending.delete(id);

		if (message.has('error')) {
			const error = message.reply('error');
			let detail = 'unknown error';

			if (error.has('message')) {
				detail = error.string('message');
			}

			call.reject(new DevToolsError(`${call.method} failed: ${detail}`));

			return;
		}

		call.resolve(message.reply('result'));
	}

	private fail(reason: string): void {
		this.closedState = true;

		for (const call of this.pending.values()) {
			call.reject(new DevToolsError(reason));
		}

		this.pending.clear();
	}
}
