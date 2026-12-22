import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { ElementRegistry } from './element-registry.model';
import { SignatureElement } from './signature-element.model';

const TYPE = 'signature';
const registry = ElementRegistry.withBuiltIns(new SequentialIdGenerator('el'));

function create(props: Readonly<Record<string, unknown>> = {}): SignatureElement {
	const element = registry.create(TYPE, { props });

	if (!(element instanceof SignatureElement)) {
		throw new Error(`Expected a ${TYPE} element.`);
	}

	return element;
}

describe('SignatureElement', () => {
	it('needs device confirmation only when required', () => {
		const preferred = create();
		const required = create({ confirmation: 'required' });

		expect(preferred.props.confirmation).toBe('preferred');
		expect(preferred.inputKind()).toBe('signature');
		expect(preferred.needsDeviceConfirmation()).toBe(false);
		expect(required.needsDeviceConfirmation()).toBe(true);
	});
});
