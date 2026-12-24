import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { IMessageSocket } from '../interfaces/message-socket.interface.ts';
import { DevToolsConnection } from './dev-tools-connection.model.ts';

/** A socket that records what is sent and lets the test answer. */
class FakeSocket implements IMessageSocket {
	readonly sent: Record<string, unknown>[] = [];
	private readonly messageListeners: ((event: { readonly data: unknown }) => void)[] = [];
	private readonly closeListeners: (() => void)[] = [];

	send(data: string): void {
		this.sent.push(JSON.parse(data));
	}

	close(): void {
		for (const listener of this.closeListeners) {
			listener();
		}
	}

	addEventListener(
		type: 'message' | 'close',
		listener: (event: { readonly data: unknown }) => void,
	): void {
		if (type === 'message') {
			this.messageListeners.push(listener);
		} else {
			this.closeListeners.push(() => listener({ data: null }));
		}
	}

	receive(message: unknown): void {
		for (const listener of this.messageListeners) {
			listener({ data: JSON.stringify(message) });
		}
	}
}

describe('DevToolsConnection', () => {
	it('sends numbered commands, to a page session when given, and resolves their answers', async () => {
		const socket = new FakeSocket();
		const connection = new DevToolsConnection(socket);

		const answer = connection.send('Page.printToPDF', { printBackground: true }, 'session-1');

		assert.deepEqual(socket.sent, [
			{
				id: 1,
				method: 'Page.printToPDF',
				params: { printBackground: true },
				sessionId: 'session-1',
			},
		]);

		socket.receive({ id: 1, result: { data: 'JVBERi0=' } });

		assert.equal((await answer).string('data'), 'JVBERi0=');
	});

	it('rejects a command Chrome refused', async () => {
		const socket = new FakeSocket();
		const answer = new DevToolsConnection(socket).send('Target.createTarget');

		socket.receive({ id: 1, error: { code: -32000, message: 'Not allowed' } });

		await assert.rejects(answer, /Target.createTarget failed: Not allowed/);
	});

	it('passes events on with their session', () => {
		const socket = new FakeSocket();
		const connection = new DevToolsConnection(socket);
		const events: string[] = [];

		connection.on((event) => events.push(`${event.method}@${event.sessionId}`));
		socket.receive({ method: 'Page.loadEventFired', params: {}, sessionId: 's-1' });
		socket.receive({ method: 'Target.targetCreated', params: {} });

		assert.deepEqual(events, ['Page.loadEventFired@s-1', 'Target.targetCreated@null']);
	});

	it('rejects waiting and later commands once Chrome goes away', async () => {
		const socket = new FakeSocket();
		const connection = new DevToolsConnection(socket);
		const waiting = connection.send('Page.enable');

		socket.close();

		assert.equal(connection.closed, true);
		await assert.rejects(waiting, /closed/);
		await assert.rejects(connection.send('Page.enable'), /closed/);
	});
});
