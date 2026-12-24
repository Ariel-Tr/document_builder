import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ServerConfig } from './server-config.model.ts';

describe('ServerConfig', () => {
	it('listens on localhost for the demo by default', () => {
		const config = ServerConfig.fromEnv({});

		assert.equal(config.host, '127.0.0.1');
		assert.equal(config.port, 4300);
		assert.deepEqual(config.allowedOrigins, ['http://localhost:4200']);
		assert.equal(config.chromePath, null);
		assert.equal(config.chromeNoSandbox, false);
		assert.equal(config.popplerImage, 'document-builder-poppler');
		assert.equal(config.maxBodyBytes, 50 * 1024 * 1024);
		assert.equal(config.timeoutMs, 60000);
	});

	it('reads the environment, keeping numbers in range', () => {
		const config = ServerConfig.fromEnv({
			HOST: '0.0.0.0',
			PORT: '8080',
			ALLOWED_ORIGINS: 'https://app.example.com, http://localhost:4200',
			CHROME_PATH: '/usr/bin/chromium',
			CHROME_NO_SANDBOX: 'TRUE',
			MAX_BODY_MB: '5000',
			TIMEOUT_SECONDS: 'soon',
		});

		assert.equal(config.host, '0.0.0.0');
		assert.equal(config.port, 8080);
		assert.equal(config.chromePath, '/usr/bin/chromium');
		assert.equal(config.chromeNoSandbox, true);
		assert.equal(config.maxBodyBytes, 1024 * 1024 * 1024);
		assert.equal(config.timeoutMs, 60000);
		assert.equal(config.allows('https://app.example.com'), true);
		assert.equal(config.allows('https://evil.example.com'), false);
	});

	it('allows any origin with *', () => {
		assert.equal(ServerConfig.fromEnv({ ALLOWED_ORIGINS: '*' }).allows('https://a.b'), true);
	});
});
