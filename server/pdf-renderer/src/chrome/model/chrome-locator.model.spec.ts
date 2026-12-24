import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ExecutableFinder } from '../../shared/model/executable-finder.model.ts';
import { ChromeLocator } from './chrome-locator.model.ts';

describe('ChromeLocator', () => {
	function locator(files: readonly string[], platform: string): ChromeLocator {
		const finder = new ExecutableFinder('/usr/bin', (file) => files.includes(file));

		return new ChromeLocator(finder, platform);
	}

	it('prefers the configured path', () => {
		const found = locator(['/opt/chrome', '/usr/bin/chromium'], 'linux').locate('/opt/chrome');

		assert.equal(found, '/opt/chrome');
	});

	it('falls back to the usual places for the platform', () => {
		assert.equal(
			locator(['/usr/bin/chromium'], 'linux').locate('/missing'),
			'/usr/bin/chromium',
		);
		assert.equal(
			locator(
				['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
				'darwin',
			).locate(null),
			'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
		);
	});

	it('gives null when there is no Chrome', () => {
		assert.equal(locator([], 'linux').locate(null), null);
	});
});
