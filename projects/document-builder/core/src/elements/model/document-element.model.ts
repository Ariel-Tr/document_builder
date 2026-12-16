import { HEX_COLOR_PATTERN } from '../../shared/data/hex-color-pattern.data';
import { IBox } from '../../shared/interfaces/box.interface';
import { Box } from '../../shared/model/box.model';
import { DEFAULT_ELEMENT_COMMON } from '../data/default-element-common.data';
import { IElementCommon } from '../interfaces/element-common.interface';
import { IElementData } from '../interfaces/element-data.interface';
import { IElementState } from '../interfaces/element-state.interface';
import { IValueContext } from '../interfaces/value-context.interface';
import { ElementCommonInput } from '../types/element-common-input.type';
import { ElementInput } from '../types/element-input.type';
import { ElementInputKind } from '../types/element-input-kind.type';
import { ElementProps } from '../types/element-props.type';
import { PropertySchema } from './property-schema.model';

/**
 * Base class of every element type. It owns the common state (position, colour,
 * behaviour flags) and the type-specific props, and keeps both valid on every change.
 *
 * Add an element type by extending this class (or one of its abstract subclasses),
 * describing its props in a `PropertySchema`, and registering an `ElementDefinition`.
 */
export abstract class DocumentElement<P extends ElementProps = ElementProps> {
	readonly id: string;
	readonly type: string;
	readonly schema: PropertySchema<P>;

	private commonState: IElementCommon;
	private propsState: P;

	constructor(state: IElementState<P>) {
		this.id = state.id;
		this.type = state.type;
		this.schema = state.schema;
		this.commonState = DocumentElement.sanitiseCommon(state.common, DEFAULT_ELEMENT_COMMON);
		this.propsState = state.schema.sanitise(state.props);
	}

	get common(): IElementCommon {
		return this.commonState;
	}

	get props(): P {
		return this.propsState;
	}

	get box(): Box {
		return Box.from(this.commonState.box);
	}

	/** The kind of value the filler gives this element, or `null` if the filler can't change it. */
	abstract inputKind(): ElementInputKind | null;

	isFillable(): boolean {
		return this.inputKind() !== null;
	}

	/** Whether the element counts as filled for a `required` check. `input` is the filler's value. */
	hasValue(input: ElementInput | null, _context: IValueContext): boolean {
		return input !== null;
	}

	/** Whether a filled value needs a confirmed device-confirmation record before completing. */
	needsDeviceConfirmation(): boolean {
		return false;
	}

	/** Data paths this element reads. */
	boundPaths(): readonly string[] {
		return [];
	}

	/** Applies `patch` and returns the values it replaced, for undo. */
	updateCommon(patch: Partial<IElementCommon>): Partial<IElementCommon> {
		const keys = DocumentElement.definedKeys(patch);
		const previous = Object.fromEntries(keys.map((key) => [key, this.commonState[key]]));

		this.commonState = DocumentElement.sanitiseCommon(
			{ ...this.commonState, ...Object.fromEntries(keys.map((key) => [key, patch[key]])) },
			this.commonState,
		);

		return previous as Partial<IElementCommon>;
	}

	/** Applies `patch` and returns the values it replaced, for undo. */
	updateProps(patch: Partial<P>): Partial<P> {
		const keys = Object.keys(patch).filter((key) => patch[key] !== undefined);
		const previous = Object.fromEntries(keys.map((key) => [key, this.propsState[key]]));

		this.propsState = this.schema.merge(this.propsState, patch);

		return previous as Partial<P>;
	}

	toData(): IElementData<P> {
		return { ...this.commonState, id: this.id, type: this.type, props: this.propsState };
	}

	/** Valid common state from untrusted `input`; anything invalid keeps its `fallback` value. */
	static sanitiseCommon(input: ElementCommonInput, fallback: IElementCommon): IElementCommon {
		return {
			box: DocumentElement.sanitiseBox(input.box, fallback.box),
			rotation: DocumentElement.sanitiseRotation(input.rotation, fallback.rotation),
			color: DocumentElement.sanitiseColor(input.color, fallback.color),
			opacity: DocumentElement.sanitiseOpacity(input.opacity, fallback.opacity),
			label: DocumentElement.sanitiseString(input.label, fallback.label),
			required: DocumentElement.sanitiseBoolean(input.required, fallback.required),
			fillerMovable: DocumentElement.sanitiseBoolean(
				input.fillerMovable,
				fallback.fillerMovable,
			),
			movableArea: DocumentElement.sanitiseOptionalBox(
				input.movableArea,
				fallback.movableArea,
			),
			tabOrder: DocumentElement.sanitiseTabOrder(input.tabOrder, fallback.tabOrder),
		};
	}

	private static definedKeys(patch: Partial<IElementCommon>): (keyof IElementCommon)[] {
		const keys = Object.keys(patch) as (keyof IElementCommon)[];

		return keys.filter((key) => patch[key] !== undefined);
	}

	private static sanitiseBox(value: unknown, fallback: IBox): IBox {
		const box = Box.parse(value);

		if (!box) {
			return fallback;
		}

		return box.clampWithin().toJSON();
	}

	private static sanitiseOptionalBox(value: unknown, fallback: IBox | null): IBox | null {
		if (value === null) {
			return null;
		}

		const box = Box.parse(value);

		if (!box) {
			return fallback;
		}

		return box.clampWithin().toJSON();
	}

	private static sanitiseRotation(value: unknown, fallback: number): number {
		if (typeof value !== 'number' || !Number.isFinite(value)) {
			return fallback;
		}

		const degrees = ((value % 360) + 360) % 360;

		return Math.round(degrees * 100) / 100;
	}

	private static sanitiseColor(value: unknown, fallback: string): string {
		if (typeof value === 'string' && HEX_COLOR_PATTERN.test(value)) {
			return value.toLowerCase();
		}

		return fallback;
	}

	private static sanitiseOpacity(value: unknown, fallback: number): number {
		if (typeof value !== 'number' || !Number.isFinite(value)) {
			return fallback;
		}

		return Math.min(1, Math.max(0, value));
	}

	private static sanitiseString(value: unknown, fallback: string): string {
		if (typeof value === 'string') {
			return value;
		}

		return fallback;
	}

	private static sanitiseBoolean(value: unknown, fallback: boolean): boolean {
		if (typeof value === 'boolean') {
			return value;
		}

		return fallback;
	}

	private static sanitiseTabOrder(value: unknown, fallback: number | null): number | null {
		if (value === null) {
			return null;
		}

		if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
			return value;
		}

		return fallback;
	}
}
