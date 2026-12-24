import { IFontRequest } from '../interfaces/font-request.interface';
import { FontStyleKind } from '../types/font-style-kind.type';
import { FontFaceSource } from './font-face-source.model';

/**
 * The fonts the drawn pages use: every family stack, weight and style that has text,
 * and every character on the pages. Measured while the pages are in the document, so
 * the browser's computed styles are known.
 */
export class FontUsage {
	private static readonly NAMED_WEIGHTS: Readonly<Record<string, number>> = {
		normal: 400,
		bold: 700,
		lighter: 300,
		bolder: 700,
	};

	private readonly requestMap = new Map<string, IFontRequest>();
	private readonly points = new Set<number>();

	/** Reads the computed font of every element with text under `root`. */
	static measure(root: Element): FontUsage {
		const usage = new FontUsage();
		const view = root.ownerDocument.defaultView;

		if (!view) {
			return usage;
		}

		const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);

		for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
			const text = node.textContent ?? '';
			const parent = node.parentElement;

			if (parent === null || text.trim() === '') {
				continue;
			}

			const style = view.getComputedStyle(parent);

			usage.add(
				{
					families: FontUsage.parseFamilies(style.fontFamily),
					weight: FontUsage.parseWeight(style.fontWeight),
					style: FontFaceSource.parseStyle(style.fontStyle),
				},
				text,
			);
		}

		return usage;
	}

	/** A computed `font-family` list as names without quotes. */
	static parseFamilies(value: string): readonly string[] {
		const families: string[] = [];
		let current = '';
		let quote: string | null = null;

		for (const character of value) {
			if (quote !== null) {
				if (character === quote) {
					quote = null;
				} else {
					current += character;
				}
			} else if (character === '"' || character === "'") {
				quote = character;
			} else if (character === ',') {
				families.push(current.trim());
				current = '';
			} else {
				current += character;
			}
		}

		families.push(current.trim());

		return families.filter((family) => family !== '');
	}

	static parseWeight(value: string): number {
		const named = FontUsage.NAMED_WEIGHTS[value.trim().toLowerCase()];

		if (named !== undefined) {
			return named;
		}

		const weight = Number(value);

		if (Number.isFinite(weight) && weight >= 1 && weight <= 1000) {
			return weight;
		}

		return 400;
	}

	get requests(): readonly IFontRequest[] {
		return [...this.requestMap.values()];
	}

	get codePoints(): ReadonlySet<number> {
		return this.points;
	}

	/** Records that `text` is drawn in the requested font. */
	add(request: IFontRequest, text: string): void {
		const key = FontUsage.key(request.families, request.weight, request.style);

		if (!this.requestMap.has(key)) {
			this.requestMap.set(key, request);
		}

		for (const character of text) {
			const codePoint = character.codePointAt(0);

			if (codePoint !== undefined) {
				this.points.add(codePoint);
			}
		}
	}

	private static key(families: readonly string[], weight: number, style: FontStyleKind): string {
		return JSON.stringify([families.map((family) => family.toLowerCase()), weight, style]);
	}
}
