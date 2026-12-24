import { IFontRequest } from '../interfaces/font-request.interface';
import { IWeightRange } from '../interfaces/weight-range.interface';
import { FontStyleKind } from '../types/font-style-kind.type';
import { FontFaceSource } from './font-face-source.model';
import { FontUsage } from './font-usage.model';

/**
 * Picks the font files the browser would load for the text on the pages, following CSS
 * font matching: the first family in the stack that has `@font-face` rules, the nearest
 * style, then the nearest weight, then only the files whose characters appear.
 */
export class FontFaceMatcher {
	private static readonly STYLE_ORDER: Readonly<Record<FontStyleKind, readonly FontStyleKind[]>> =
		{
			normal: ['normal', 'oblique', 'italic'],
			italic: ['italic', 'oblique', 'normal'],
			oblique: ['oblique', 'italic', 'normal'],
		};

	private readonly faces: readonly FontFaceSource[];

	constructor(faces: readonly FontFaceSource[]) {
		this.faces = faces;
	}

	/** The files `usage` needs, each once, in the order of the stylesheets. */
	select(usage: FontUsage): readonly FontFaceSource[] {
		const chosen = new Set<FontFaceSource>();

		for (const request of usage.requests) {
			for (const face of this.match(request)) {
				if (face.coversAny(usage.codePoints)) {
					chosen.add(face);
				}
			}
		}

		return this.faces.filter((face) => chosen.has(face));
	}

	/** Every file (one per character subset) of the face that `request` resolves to. */
	private match(request: IFontRequest): readonly FontFaceSource[] {
		const family = request.families.find((name) =>
			this.faces.some((face) => face.isFamily(name)),
		);

		if (family === undefined) {
			return [];
		}

		const inFamily = this.faces.filter((face) => face.isFamily(family));
		const style = FontFaceMatcher.STYLE_ORDER[request.style].find((candidate) =>
			inFamily.some((face) => face.style === candidate),
		);
		const inStyle = inFamily.filter((face) => face.style === style);
		const weight = FontFaceMatcher.nearestWeight(
			request.weight,
			inStyle.map((face) => face.weight),
		);

		if (weight === null) {
			return [];
		}

		return inStyle.filter(
			(face) => face.weight.min === weight.min && face.weight.max === weight.max,
		);
	}

	/**
	 * The weight range the browser picks for `desired`: one that holds it; otherwise for
	 * 400–500 the next heavier up to 500, then lighter, then heavier; below 400 lighter
	 * first; above 500 heavier first.
	 */
	static nearestWeight(desired: number, ranges: readonly IWeightRange[]): IWeightRange | null {
		const holding = ranges.find((range) => desired >= range.min && desired <= range.max);

		if (holding) {
			return holding;
		}

		const heavier = (limit: number): IWeightRange | null =>
			FontFaceMatcher.lightest(
				ranges.filter((range) => range.min > desired && range.min <= limit),
			);
		const lighter = (): IWeightRange | null =>
			FontFaceMatcher.heaviest(ranges.filter((range) => range.max < desired));

		if (desired >= 400 && desired <= 500) {
			return heavier(500) ?? lighter() ?? heavier(Infinity);
		}

		if (desired < 400) {
			return lighter() ?? heavier(Infinity);
		}

		return heavier(Infinity) ?? lighter();
	}

	private static lightest(ranges: readonly IWeightRange[]): IWeightRange | null {
		let best: IWeightRange | null = null;

		for (const range of ranges) {
			if (best === null || range.min < best.min) {
				best = range;
			}
		}

		return best;
	}

	private static heaviest(ranges: readonly IWeightRange[]): IWeightRange | null {
		let best: IWeightRange | null = null;

		for (const range of ranges) {
			if (best === null || range.max > best.max) {
				best = range;
			}
		}

		return best;
	}
}
