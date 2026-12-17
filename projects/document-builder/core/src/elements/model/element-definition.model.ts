import { DEFAULT_ELEMENT_COMMON } from '../data/default-element-common.data';
import { IElementCommon } from '../interfaces/element-common.interface';
import { IElementDefinition } from '../interfaces/element-definition.interface';
import { IElementDefinitionOptions } from '../interfaces/element-definition-options.interface';
import { IElementInit } from '../interfaces/element-init.interface';
import { IElementState } from '../interfaces/element-state.interface';
import { ElementPlacement } from '../types/element-placement.type';
import { ElementProps } from '../types/element-props.type';
import { ElementSource } from '../types/element-source.type';
import { DocumentElement } from './document-element.model';
import { PropertySchema } from './property-schema.model';

/** Standard `IElementDefinition`: an element class plus its type name, schema and defaults. */
export class ElementDefinition<
	P extends ElementProps,
	E extends DocumentElement<P>,
> implements IElementDefinition<E> {
	readonly type: string;
	readonly labelKey: string;
	readonly placement: ElementPlacement;
	readonly schema: PropertySchema<P>;

	private readonly defaultCommon: IElementCommon;
	private readonly factory: (state: IElementState<P>) => E;

	constructor(options: IElementDefinitionOptions<P, E>) {
		this.type = options.type;
		this.labelKey = options.labelKey;
		this.placement = options.placement ?? 'page';
		this.schema = options.schema;
		this.factory = options.factory;
		this.defaultCommon = DocumentElement.sanitiseCommon(
			options.defaultCommon ?? {},
			DEFAULT_ELEMENT_COMMON,
		);
	}

	create(init: IElementInit, id: string): E {
		return this.factory({
			id,
			type: this.type,
			common: DocumentElement.sanitiseCommon(init, this.defaultCommon),
			props: init.props ?? {},
			schema: this.schema,
		});
	}

	fromData(data: ElementSource): E {
		if (data.type !== this.type) {
			throw new Error(`Element "${data.id}" is a "${data.type}", not a "${this.type}".`);
		}

		return this.factory({
			id: data.id,
			type: this.type,
			common: DocumentElement.sanitiseCommon(data, this.defaultCommon),
			props: data.props,
			schema: this.schema,
		});
	}
}
