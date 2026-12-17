import { BindingResolver } from '../../binding/model/binding-resolver.model';
import { ValueFormatter } from '../../binding/model/value-formatter.model';

/** What an element needs to turn data into displayed text. */
export interface IValueContext {
	readonly resolver: BindingResolver;
	readonly formatter: ValueFormatter;
}
