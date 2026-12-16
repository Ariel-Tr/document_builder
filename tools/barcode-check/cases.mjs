/**
 * Barcode cases for the decoder check. Each case is encoded with the built core and
 * must decode back to `expected` with an independent decoder.
 */
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
const DIGIT_PAIRS = Array.from({ length: 100 }, (_, i) => String(i).padStart(2, '0')).join('');

function repeatPattern(pattern, length) {
	return Array.from({ length }, (_, i) => pattern[i % pattern.length]).join('');
}

export function qrCases(core) {
	const cases = [
		{ id: 'hello-world-M', value: 'HELLO WORLD', options: { errorCorrection: 'M' } },
		{ id: 'numeric', value: '01234567', options: {} },
		{ id: 'url', value: 'https://example.com/invoice/2026-0042?ref=abc', options: {} },
		{ id: 'utf8', value: 'Café ✓ ünïcödé', options: {} },
		{ id: 'numeric-max-L', value: '7'.repeat(7089), options: { errorCorrection: 'L' } },
		{
			id: 'alphanumeric-max-L',
			value: repeatPattern('AB12 $%*+-./:', 4296),
			options: { errorCorrection: 'L' },
		},
		{ id: 'byte-max-L', value: 'x'.repeat(2953), options: { errorCorrection: 'L' } },
	];

	for (const level of ['L', 'M', 'Q', 'H']) {
		cases.push({
			id: `level-${level}`,
			value: 'Document builder test 123',
			options: { errorCorrection: level },
		});
	}

	for (let mask = 0; mask < 8; mask++) {
		cases.push({ id: `mask-${mask}`, value: 'Mask pattern check', options: { mask } });
	}

	for (let version = 1; version <= 40; version++) {
		const length = core.QrSymbol.dataCodewords(version, 'M') - 3;
		cases.push({
			id: `version-${version}-M`,
			value: repeatPattern('qrversion', length),
			options: { errorCorrection: 'M' },
		});
	}

	return cases;
}

export function code128Cases() {
	const cases = [
		{ id: 'hello', value: 'Hello, World!', scale: 3 },
		{ id: 'ascii', value: ASCII, scale: 2 },
		{ id: 'digit-pairs', value: DIGIT_PAIRS, scale: 2 },
		{ id: 'digits-even', value: '0123456789', scale: 3 },
		{ id: 'digits-odd', value: '12345', scale: 3 },
		{ id: 'mixed-middle', value: 'AB12345678CD', scale: 3 },
		{ id: 'mixed-end', value: 'AB1234', scale: 3 },
		{ id: 'mixed-start', value: '1234AB', scale: 3 },
		{ id: 'mixed-odd-start', value: '1234567AB', scale: 3 },
		{ id: 'mixed-odd-middle', value: 'A1234567B', scale: 3 },
		{ id: 'two-digits', value: '00', scale: 3 },
		{ id: 'single', value: 'Z', scale: 3 },
		{ id: 'invoice', value: 'INV-2026-000042', scale: 3 },
	];

	for (let i = 0; i < ASCII.length; i += 24) {
		cases.push({ id: `ascii-${i}`, value: ASCII.slice(i, i + 24), scale: 3 });
	}

	for (let i = 0; i < DIGIT_PAIRS.length; i += 40) {
		cases.push({ id: `digit-pairs-${i}`, value: DIGIT_PAIRS.slice(i, i + 40), scale: 3 });
	}

	return cases;
}
