import { TEXT_ELEMENT_DEFINITION } from '../data/text-element-definition.data';
import { WATERMARK_ELEMENT_DEFINITION } from '../data/watermark-element-definition.data';
import { TextElement } from './text-element.model';

describe('ElementDefinition', () => {
	it('creates elements from its defaults and the given starting values', () => {
		const text = TEXT_ELEMENT_DEFINITION.create({ opacity: 0.5, props: { text: 'Hi' } }, 'e-1');

		expect(text).toBeInstanceOf(TextElement);
		expect(text.id).toBe('e-1');
		expect(text.type).toBe('text');
		expect(text.common.opacity).toBe(0.5);
		expect(text.common.box).toEqual({ x: 10, y: 10, width: 40, height: 6 });
		expect(text.props.text).toBe('Hi');
		expect(text.props.fontSize).toBe(11);
	});

	it('places elements on pages unless it says otherwise', () => {
		expect(TEXT_ELEMENT_DEFINITION.placement).toBe('page');
		expect(WATERMARK_ELEMENT_DEFINITION.placement).toBe('watermark');
	});

	it('rebuilds elements from saved data, only of its own type', () => {
		const saved = TEXT_ELEMENT_DEFINITION.create({ props: { text: 'Saved' } }, 'e-1').toData();

		expect(TEXT_ELEMENT_DEFINITION.fromData(saved).props.text).toBe('Saved');
		expect(() => WATERMARK_ELEMENT_DEFINITION.fromData(saved)).toThrow('not a "watermark"');
	});
});
