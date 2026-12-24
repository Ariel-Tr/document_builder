/** Text made safe to place inside HTML, in element content or a quoted attribute. */
export class HtmlText {
	private static readonly ENTITIES: Readonly<Record<string, string>> = {
		'&': '&amp;',
		'<': '&lt;',
		'>': '&gt;',
		'"': '&quot;',
		"'": '&#39;',
	};

	static escape(text: string): string {
		return text.replace(/[&<>"']/g, (character) => HtmlText.ENTITIES[character] ?? character);
	}
}
