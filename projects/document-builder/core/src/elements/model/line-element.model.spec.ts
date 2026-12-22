import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { ElementRegistry } from './element-registry.model';
import { LineElement } from './line-element.model';

describe('LineElement', () => {
	it('is a solid 1 pt stroke the filler does not fill', () => {
		const line = ElementRegistry.withBuiltIns(new SequentialIdGenerator('el')).create('line');

		expect(line).toBeInstanceOf(LineElement);
		expect(line.props).toMatchObject({ strokeWidth: 1, strokeStyle: 'solid' });
		expect(line.isFillable()).toBe(false);
		expect(line.boundPaths()).toEqual([]);
	});
});
