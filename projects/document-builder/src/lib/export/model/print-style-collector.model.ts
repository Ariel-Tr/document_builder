import { ICollectedStyles } from '../interfaces/collected-styles.interface';
import { FontFaceSource } from './font-face-source.model';

/**
 * Takes the plugin's CSS out of the page's stylesheets for the print HTML: rules under
 * `.doc-root` (the main stylesheet and any token overrides the host made there) and the
 * styles of the components drawn under `root`, inside the `@media` and `@supports`
 * blocks that hold them. The host's own styles stay out. Every `@font-face` rule is
 * read, so the fonts in use can be inlined.
 */
export class PrintStyleCollector {
	private static readonly ROOT_SELECTOR = '.doc-root';
	/** Attributes Angular adds for emulated view encapsulation. */
	private static readonly SCOPE_ATTRIBUTE = /^_ng(content|host)-/;

	private readonly document: Document;

	constructor(document: Document) {
		this.document = document;
	}

	collect(root: Element): ICollectedStyles {
		const scopes = PrintStyleCollector.scopesUnder(root);
		const fontFaces: FontFaceSource[] = [];
		const css: string[] = [];

		for (const sheet of Array.from(this.document.styleSheets)) {
			css.push(...this.fromSheet(sheet, scopes, fontFaces));
		}

		return { css: css.join('\n'), fontFaces };
	}

	/** The rules of one stylesheet that apply, and its font files. Unreadable sheets give none. */
	private fromSheet(
		sheet: CSSStyleSheet,
		scopes: ReadonlySet<string>,
		fontFaces: FontFaceSource[],
	): string[] {
		let rules: CSSRuleList;

		try {
			rules = sheet.cssRules;
		} catch {
			// A stylesheet from another origin can't be read.
			return [];
		}

		return this.fromRules(rules, sheet.href ?? this.document.baseURI, scopes, fontFaces);
	}

	private fromRules(
		rules: CSSRuleList,
		baseUrl: string,
		scopes: ReadonlySet<string>,
		fontFaces: FontFaceSource[],
	): string[] {
		const kept: string[] = [];

		for (const rule of Array.from(rules)) {
			if (rule instanceof CSSFontFaceRule) {
				const face = FontFaceSource.fromRule(rule, baseUrl);

				if (face) {
					fontFaces.push(face);
				}
			} else if (rule instanceof CSSImportRule) {
				if (rule.styleSheet) {
					kept.push(...this.fromSheet(rule.styleSheet, scopes, fontFaces));
				}
			} else if (rule instanceof CSSStyleRule) {
				if (PrintStyleCollector.applies(rule.selectorText, scopes)) {
					kept.push(rule.cssText);
				}
			} else if (PrintStyleCollector.isConditional(rule)) {
				const inner = this.fromRules(rule.cssRules, baseUrl, scopes, fontFaces);

				if (inner.length > 0) {
					kept.push(`${PrintStyleCollector.prelude(rule)} {\n${inner.join('\n')}\n}`);
				}
			}
		}

		return kept;
	}

	/** Whether a selector targets the plugin: its root, or one of the drawn components. */
	private static applies(selector: string, scopes: ReadonlySet<string>): boolean {
		if (selector.includes(PrintStyleCollector.ROOT_SELECTOR)) {
			return true;
		}

		for (const scope of scopes) {
			if (selector.includes(`[${scope}]`)) {
				return true;
			}
		}

		return false;
	}

	/** `@media`, `@supports`, `@container` and `@layer` blocks, which hold style rules. */
	private static isConditional(rule: CSSRule): rule is CSSGroupingRule {
		return (
			rule instanceof CSSGroupingRule &&
			/^@(media|supports|container|layer)\b/i.test(rule.cssText.trimStart())
		);
	}

	/** The block's header, such as `@media (min-width: 40rem)`. */
	private static prelude(rule: CSSGroupingRule): string {
		const text = rule.cssText;

		return text.slice(0, text.indexOf('{')).trim();
	}

	/** The encapsulation attributes on `root` and everything under it. */
	private static scopesUnder(root: Element): ReadonlySet<string> {
		const scopes = new Set<string>();

		for (const element of [root, ...Array.from(root.querySelectorAll('*'))]) {
			for (const name of element.getAttributeNames()) {
				if (PrintStyleCollector.SCOPE_ATTRIBUTE.test(name)) {
					scopes.add(name);
				}
			}
		}

		return scopes;
	}
}
