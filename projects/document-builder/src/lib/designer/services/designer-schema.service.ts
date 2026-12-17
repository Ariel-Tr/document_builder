import { computed, inject, Injectable, signal } from '@angular/core';
import {
	BindingResolver,
	DataSchema,
	IFieldDefinition,
	IValueContext,
	ValueFormatter,
} from 'document-builder/core';
import { TranslationService } from '../../i18n/services/translation.service';

/**
 * The host's data schema for one designer: the fields for the field picker, and the
 * example data that bound elements show while designing.
 */
@Injectable()
export class DesignerSchemaService {
	private readonly translation = inject(TranslationService);

	readonly fields = signal<readonly IFieldDefinition[]>([]);

	/** `null` when the host's fields aren't a valid schema (see `error`). */
	readonly schema = computed(() => {
		try {
			return new DataSchema(this.fields());
		} catch {
			return null;
		}
	});

	readonly error = computed(() => {
		if (this.schema()) {
			return null;
		}

		return 'designer.error.schema';
	});

	readonly context = computed<IValueContext>(() => ({
		resolver: new BindingResolver(this.schema()?.exampleData(new Date()) ?? {}),
		formatter: new ValueFormatter(this.translation.locale()),
	}));
}
