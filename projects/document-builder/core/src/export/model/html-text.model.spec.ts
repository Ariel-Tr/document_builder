import { HtmlText } from './html-text.model';

describe('HtmlText', () => {
	it('escapes the characters that end text or an attribute', () => {
		expect(HtmlText.escape(`<b class="x">Tom & Jerry's</b>`)).toBe(
			'&lt;b class=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/b&gt;',
		);
	});

	it('leaves other text alone', () => {
		expect(HtmlText.escape('Invoice 2026 – café')).toBe('Invoice 2026 – café');
	});
});
