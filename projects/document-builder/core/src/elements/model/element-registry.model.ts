import { IIdGenerator } from '../../shared/interfaces/id-generator.interface';
import { RandomIdGenerator } from '../../shared/model/random-id-generator.model';
import { BUILT_IN_ELEMENT_DEFINITIONS } from '../data/built-in-element-definitions.data';
import { IElementDefinition } from '../interfaces/element-definition.interface';
import { IElementInit } from '../interfaces/element-init.interface';
import { ElementSource } from '../types/element-source.type';
import { DocumentElement } from './document-element.model';
import { DuplicateElementTypeError } from './duplicate-element-type-error.model';
import { UnknownElementTypeError } from './unknown-element-type-error.model';

/**
 * Every element type the plugin knows. Built-in types register the same way as
 * host-defined ones, so a host adds a type with `register()` and nothing else changes.
 */
export class ElementRegistry {
	private readonly definitions = new Map<string, IElementDefinition>();

	constructor(private readonly ids: IIdGenerator = new RandomIdGenerator()) {}

	/** A registry with every built-in element type. */
	static withBuiltIns(ids?: IIdGenerator): ElementRegistry {
		const registry = new ElementRegistry(ids);

		for (const definition of BUILT_IN_ELEMENT_DEFINITIONS) {
			registry.register(definition);
		}

		return registry;
	}

	register(definition: IElementDefinition): void {
		if (this.definitions.has(definition.type)) {
			throw new DuplicateElementTypeError(definition.type);
		}

		this.definitions.set(definition.type, definition);
	}

	has(type: string): boolean {
		return this.definitions.has(type);
	}

	get(type: string): IElementDefinition {
		const definition = this.definitions.get(type);

		if (!definition) {
			throw new UnknownElementTypeError(type);
		}

		return definition;
	}

	list(): readonly IElementDefinition[] {
		return [...this.definitions.values()];
	}

	create(type: string, init: IElementInit = {}): DocumentElement {
		return this.get(type).create(init, init.id ?? this.ids.next());
	}

	fromData(data: ElementSource): DocumentElement {
		return this.get(data.type).fromData(data);
	}

	/** A copy of `element` with a new ID. */
	duplicate(element: DocumentElement): DocumentElement {
		return this.fromData({ ...element.toData(), id: this.ids.next() });
	}
}
