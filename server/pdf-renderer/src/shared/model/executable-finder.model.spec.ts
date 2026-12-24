import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ExecutableFinder } from './executable-finder.model.ts';

describe('ExecutableFinder', () => {
	const files = new Set(['/usr/bin/pdftoppm', '/opt/chrome/chrome']);
	const finder = new ExecutableFinder('/usr/local/bin:/usr/bin', (file) => files.has(file));

	it('finds a name on the PATH', () => {
		assert.equal(finder.find(['pdftoppm']), '/usr/bin/pdftoppm');
	});

	it('takes an absolute path as it is, and the first candidate that exists', () => {
		assert.equal(finder.find(['/missing/chrome', '/opt/chrome/chrome']), '/opt/chrome/chrome');
	});

	it('gives null when nothing exists', () => {
		assert.equal(finder.find(['pdfinfo', '/missing/chrome']), null);
	});
});
