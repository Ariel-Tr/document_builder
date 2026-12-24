import { FontUsage } from './font-usage.model';

describe('FontUsage', () => {
	afterEach(() => document.body.replaceChildren());

	it('records the font of every element with text, once per font', () => {
		const root = document.createElement('div');

		root.innerHTML = `
			<p style="font-family: 'Source Serif 4', serif; font-weight: 700">Az</p>
			<p style="font-family: Inter, sans-serif; font-style: italic">b</p>
			<p style="font-family: Inter, sans-serif; font-style: italic">c</p>
			<p style="font-family: Inter">   </p>
		`;
		document.body.append(root);

		const usage = FontUsage.measure(root);

		expect(usage.requests).toEqual([
			{ families: ['Source Serif 4', 'serif'], weight: 700, style: 'normal' },
			{ families: ['Inter', 'sans-serif'], weight: 400, style: 'italic' },
		]);
		expect([...usage.codePoints].sort()).toEqual([0x41, 0x62, 0x63, 0x7a].sort());
	});

	it('reads family lists with quotes and commas inside names', () => {
		expect(FontUsage.parseFamilies(`"Odd, Name", 'Inter',  system-ui`)).toEqual([
			'Odd, Name',
			'Inter',
			'system-ui',
		]);
	});

	it('reads named and numeric weights, with 400 for anything else', () => {
		expect(FontUsage.parseWeight('bold')).toBe(700);
		expect(FontUsage.parseWeight('550')).toBe(550);
		expect(FontUsage.parseWeight('heavy')).toBe(400);
	});

	it('records characters outside the basic plane once each', () => {
		const usage = new FontUsage();

		usage.add({ families: ['Inter'], weight: 400, style: 'normal' }, '😀😀');

		expect([...usage.codePoints]).toEqual([0x1f600]);
	});
});
